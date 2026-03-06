import { Worker, Job as BullJob } from 'bullmq';
import { redis } from '../config/redis';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { extractAudioFromYouTube } from '../services/audioExtractor';
import { transcribeAudio } from '../services/transcription';
import { generateTimestampsAndSEO } from '../services/timestampGenerator';
import { fetchYouTubeMetadata, parseChaptersFromDescription } from '../services/youtube';
import { logger } from '../utils/logger';

import { getTranscriptionQueue } from '../config/queue';

async function recoverStuckJobs() {
    try {
        const queue = getTranscriptionQueue();

        // Find jobs stuck in 'queued' or 'processing' (stale > 1 hour)
        const ONE_HOUR_AGO = new Date(Date.now() - 60 * 60 * 1000);

        const stuckJobs = await Job.find({
            $or: [
                { status: 'queued' },
                {
                    status: { $in: ['processing', 'transcribing', 'generating'] },
                    updatedAt: { $lt: ONE_HOUR_AGO }
                }
            ]
        });

        if (stuckJobs.length === 0) return;

        logger.info(`🔍 Found ${stuckJobs.length} stuck jobs. Re-queuing...`);

        for (const job of stuckJobs) {
            // Reset status to queued if it was stuck in a processing state
            if (job.status !== 'queued') {
                job.status = 'queued';
                await job.save();
            }

            await queue.add('process', { jobId: job._id.toString() });
        }

        logger.info(`✅ Successfully re-queued ${stuckJobs.length} jobs`);
    } catch (err: any) {
        logger.error(`Failed to recover stuck jobs: ${err.message}`);
    }
}

export function startTranscriptionWorker() {
    // Run recovery after a short delay to ensure Redis/DB are fully ready
    setTimeout(recoverStuckJobs, 5000);

    const worker = new Worker(
        'transcription',
        async (bullJob: BullJob) => {
            const { jobId } = bullJob.data;
            const dbJob = await Job.findById(jobId);
            if (!dbJob) throw new Error(`Job ${jobId} not found`);

            const startTime = Date.now();

            try {
                // Step 1: Initialize metadata from dbJob (in case it was partially set by upload)
                let audioUrl = dbJob.audioCloudinaryUrl;
                let title = dbJob.videoTitle || 'Untitled Project';
                let duration = dbJob.videoDuration || 0;
                let thumbnailUrl = dbJob.thumbnailUrl || '';

                await Job.findByIdAndUpdate(jobId, { status: 'processing', processingStartedAt: new Date() });

                let transcript = dbJob.transcriptRaw || '';
                let transcriptSnippets: Array<{ time: string; text: string; start: number; duration: number }> =
                    (dbJob.result?.transcriptSnippets as any) || [];
                let chapters: Array<{ time: string; title: string; start: number }> = [];
                let metadata: any = null;

                // Step 2: Try fetching native transcript first (FAST PATH)
                if (dbJob.source === 'youtube' && dbJob.youtubeUrl) {
                    try {
                        logger.info(`Fetching native YouTube data for job ${jobId}`);
                        metadata = await fetchYouTubeMetadata(dbJob.youtubeUrl);
                        title = metadata.title;
                        duration = metadata.duration;
                        thumbnailUrl = metadata.thumbnailUrl;

                        // Parse chapters from description
                        chapters = parseChaptersFromDescription(metadata.description);

                        const { YouTubeTranscriptApi } = require('@playzone/youtube-transcript/dist/api');
                        const api = new YouTubeTranscriptApi();
                        const nativeTranscript = await api.fetch(metadata.videoId, ['en', 'hi', 'es', 'fr', 'de', 'ja', 'ko']);

                        if (nativeTranscript && nativeTranscript.snippets.length > 0) {
                            transcript = nativeTranscript.snippets.map((s: any) => s.text).join(' ');

                            // Group snippets into 10-second intervals
                            const groupedSnippets: Array<{ time: string; text: string; start: number; duration: number }> = [];
                            let currentGroup: { text: string[]; start: number; duration: number } | null = null;
                            const INTERVAL = 10; // 10 second gap

                            for (const snippet of nativeTranscript.snippets) {
                                if (!currentGroup) {
                                    currentGroup = { text: [snippet.text], start: snippet.start, duration: snippet.duration };
                                } else if (snippet.start < currentGroup.start + INTERVAL) {
                                    currentGroup.text.push(snippet.text);
                                    currentGroup.duration = (snippet.start + snippet.duration) - currentGroup.start;
                                } else {
                                    // Close current group and start new one
                                    const totalSeconds = Math.floor(currentGroup.start);
                                    const hours = Math.floor(totalSeconds / 3600);
                                    const minutes = Math.floor((totalSeconds % 3600) / 60);
                                    const seconds = totalSeconds % 60;
                                    let timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                                    if (hours > 0) timeStr = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

                                    groupedSnippets.push({
                                        time: timeStr,
                                        text: currentGroup.text.join(' '),
                                        start: currentGroup.start,
                                        duration: currentGroup.duration
                                    });

                                    currentGroup = { text: [snippet.text], start: snippet.start, duration: snippet.duration };
                                }
                            }

                            // Add last group
                            if (currentGroup) {
                                const totalSeconds = Math.floor(currentGroup.start);
                                const hours = Math.floor(totalSeconds / 3600);
                                const minutes = Math.floor((totalSeconds % 3600) / 60);
                                const seconds = totalSeconds % 60;
                                let timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
                                if (hours > 0) timeStr = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

                                groupedSnippets.push({
                                    time: timeStr,
                                    text: currentGroup.text.join(' '),
                                    start: currentGroup.start,
                                    duration: currentGroup.duration
                                });
                            }

                            transcriptSnippets = groupedSnippets;
                            logger.info(`✅ Successfully fetched and grouped native transcript (10s segments) for job ${jobId}.`);
                        }
                    } catch (err: any) {
                        logger.error(`Failed to fetch native YouTube data: ${err.message}`);
                    }
                }

                if (!transcript) {
                    throw new Error('Native YouTube transcript is not available for this video. (AI disabled by request)');
                }

                // Step 3: Save results using ONLY native data (No AI generation)
                await Job.findByIdAndUpdate(jobId, {
                    status: 'completed',
                    completedAt: new Date(),
                    videoTitle: title,
                    videoDuration: duration,
                    thumbnailUrl,
                    transcriptRaw: transcript,
                    result: {
                        timestamps: chapters, // Native chapters from description
                        transcriptSnippets,
                        fullTranscript: transcript,
                        chaptersCount: chapters.length,
                        seoDescription: {
                            full: metadata?.description || `Native transcript for: ${title}`,
                            hashtags: [],
                            keywords: metadata?.tags || []
                        },
                        videoDetails: metadata ? {
                            publishedAt: metadata.publishedAt,
                            channelTitle: metadata.channelTitle,
                            channelId: metadata.channelId,
                            statistics: metadata.statistics,
                            tags: metadata.tags,
                            categoryId: metadata.categoryId
                        } : undefined,
                        processingTimeMs: Date.now() - startTime,
                    },
                });

                // Update user usage counter
                await User.findByIdAndUpdate(dbJob.userId, { $inc: { videosUsedThisMonth: 1 } });
                logger.info(`Job ${jobId} (Native Only) completed in ${Date.now() - startTime}ms`);
            } catch (err: any) {
                await Job.findByIdAndUpdate(jobId, {
                    status: 'failed',
                    errorMessage: err.message,
                    $inc: { retryCount: 1 },
                });
                logger.error(`Job ${jobId} failed: ${err.message}`);
                throw err;
            }
        },
        {
            connection: redis as any,
            concurrency: 3,
        }
    );

    worker.on('completed', (job: any) => logger.info(`Worker: job ${job.id} done`));
    worker.on('failed', (job: any, err: any) => logger.error(`Worker: job ${job?.id} failed`, err.message));

    logger.info('🔧 Transcription worker started');
    return worker;
}
