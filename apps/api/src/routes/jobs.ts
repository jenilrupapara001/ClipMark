import { Router, Response } from 'express';
import { Queue } from 'bullmq';
import { z } from 'zod';
import { redis } from '../config/redis';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { generateSRT, generateTXT, generateMD, uploadExportToCloudinary } from '../services/exportGenerator';
import { Export } from '../models/Export';
import { logger } from '../utils/logger';
import { fetchYouTubeMetadata } from '../services/youtube';

import { getTranscriptionQueue } from '../config/queue';

const router = Router();

// POST /api/v1/jobs  Create new job
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
        const schema = z.object({
            youtubeUrl: z.string().url().optional(),
            source: z.enum(['youtube', 'audio_upload', 'video_upload']),
            audioCloudinaryUrl: z.string().optional(),
            videoTitle: z.string().optional(),
            videoDuration: z.number().optional(),
            thumbnailUrl: z.string().optional(),
        });

        const body = schema.parse(req.body);
        const user = req.dbUser;

        let { videoTitle, videoDuration, thumbnailUrl } = body;

        // Pre-fetch YouTube metadata if URL is provided
        if (body.source === 'youtube' && body.youtubeUrl) {
            try {
                const meta = await fetchYouTubeMetadata(body.youtubeUrl);
                videoTitle = meta.title;
                videoDuration = meta.duration;
                thumbnailUrl = meta.thumbnailUrl;
            } catch (err: any) {
                return res.status(400).json({ success: false, error: `Could not fetch YouTube meta: ${err.message}` });
            }
        }

        // Create job document
        const job = await Job.create({
            userId: user._id,
            status: 'queued',
            source: body.source,
            youtubeUrl: body.youtubeUrl,
            audioCloudinaryUrl: body.audioCloudinaryUrl,
            videoTitle,
            videoDuration,
            thumbnailUrl,
        });

        // Enqueue BullMQ job
        await getTranscriptionQueue().add('process', { jobId: job._id.toString() }, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
        });

        logger.info(`Job created and queued: ${job._id} for user ${user._id}`);
        res.status(201).json({ success: true, data: { jobId: job._id } });
    } catch (err: any) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// GET /api/v1/jobs  Get user's job history
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const [jobs, total] = await Promise.all([
        Job.find({ userId: req.dbUser._id })
            .select('-transcriptRaw -result.fullTranscript')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Job.countDocuments({ userId: req.dbUser._id }),
    ]);

    res.json({
        success: true,
        data: { items: jobs, total, page, limit, hasMore: skip + jobs.length < total },
    });
});

// GET /api/v1/jobs/:id  Get single job with full result
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    const job = await Job.findOne({ _id: req.params.id, userId: req.dbUser._id });
    if (!job) return res.status(404).json({ success: false, error: 'Job not found' });
    res.json({ success: true, data: job });
});

// GET /api/v1/jobs/:id/status  Polling endpoint
router.get('/:id/status', requireAuth, async (req: AuthRequest, res: Response) => {
    const job = await Job.findOne({ _id: req.params.id, userId: req.dbUser._id })
        .select('status errorMessage completedAt processingStartedAt');
    if (!job) return res.status(404).json({ success: false, error: 'Job not found' });
    res.json({ success: true, data: job });
});

// POST /api/v1/jobs/:id/export  Generate export file
router.post('/:id/export', requireAuth, async (req: AuthRequest, res: Response) => {
    const { format } = z.object({ format: z.enum(['srt', 'txt', 'md']) }).parse(req.body);

    const job = await Job.findOne({ _id: req.params.id, userId: req.dbUser._id });
    if (!job || job.status !== 'completed' || !job.result) {
        return res.status(400).json({ success: false, error: 'Job not completed yet' });
    }

    // Check if export already exists
    const existing = await Export.findOne({ jobId: job._id, format });
    if (existing) return res.json({ success: true, data: { url: existing.cloudinaryUrl } });

    // Generate content
    let content: string;
    let exportTimestamps = job.result.timestamps || [];

    // If AI generation was skipped, we export the exact word-for-word native transcript
    if (exportTimestamps.length === 0 && job.result.transcriptSnippets) {
        exportTimestamps = job.result.transcriptSnippets.map((s: any) => ({
            time: s.time,
            timeSeconds: s.start,
            title: s.text,
            summary: s.text,
            keywords: [],
        }));
    }

    const { seoDescription } = job.result;
    if (format === 'srt') content = generateSRT(exportTimestamps, job.videoDuration || 3600);
    else if (format === 'txt') content = generateTXT(exportTimestamps, job.videoTitle || '', seoDescription?.full || '');
    else content = generateMD(exportTimestamps, job.videoTitle || '', seoDescription?.full || '');

    // Upload to Cloudinary
    const cloudinaryUrl = await uploadExportToCloudinary(content, format, job._id.toString());

    // Save export record (expires in 72 hours)
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
    await Export.create({ jobId: job._id, userId: req.dbUser._id, format, cloudinaryUrl, expiresAt });

    res.json({ success: true, data: { url: cloudinaryUrl } });
});

// DELETE /api/v1/jobs/:id
router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    await Job.findOneAndDelete({ _id: req.params.id, userId: req.dbUser._id });
    res.json({ success: true, message: 'Job deleted' });
});

export default router;
