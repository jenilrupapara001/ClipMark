import axios from 'axios';
import { logger } from '../utils/logger';

export interface YouTubeMetadata {
    title: string;
    duration: number;
    thumbnailUrl: string;
    videoId: string;
    description: string;
    publishedAt: string;
    channelTitle: string;
    channelId: string;
    tags: string[];
    categoryId: string;
    statistics: {
        viewCount: string;
        likeCount: string;
        favoriteCount: string;
        commentCount: string;
    };
}

export interface YouTubeChapter {
    time: string;
    title: string;
    start: number;
}

export function extractVideoId(url: string): string | null {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
}

export async function fetchYouTubeMetadata(youtubeUrl: string): Promise<YouTubeMetadata> {
    const videoId = extractVideoId(youtubeUrl);
    if (!videoId) throw new Error('Invalid YouTube URL');

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) throw new Error('YOUTUBE_API_KEY is missing');

    try {
        const metaRes = await axios.get(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${apiKey}`
        );
        const item = metaRes.data.items?.[0];

        if (!item) throw new Error('Video not found or is private');

        const title = item.snippet.title;
        const description = item.snippet.description || '';
        const thumbnailUrl = item.snippet.thumbnails.maxres?.url ||
            item.snippet.thumbnails.high?.url ||
            item.snippet.thumbnails.default?.url;

        // Convert ISO 8601 duration (PT1M30S) to seconds
        const durationStr = item.contentDetails.duration;
        let duration = 0;
        const durationMatch = durationStr.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (durationMatch) {
            const [, hours, minutes, seconds] = durationMatch;
            duration = (parseInt(hours || '0') * 3600) + (parseInt(minutes || '0') * 60) + parseInt(seconds || '0');
        }

        const publishedAt = item.snippet.publishedAt;
        const channelTitle = item.snippet.channelTitle;
        const channelId = item.snippet.channelId;
        const tags = item.snippet.tags || [];
        const categoryId = item.snippet.categoryId;
        const statistics = item.statistics || {
            viewCount: '0',
            likeCount: '0',
            favoriteCount: '0',
            commentCount: '0'
        };

        return {
            title,
            duration,
            thumbnailUrl,
            videoId,
            description,
            publishedAt,
            channelTitle,
            channelId,
            tags,
            categoryId,
            statistics
        };
    } catch (err: any) {
        logger.error(`YouTube Metadata Fetch Failed: ${err.message}`);
        throw err;
    }
}

export function parseChaptersFromDescription(description: string): YouTubeChapter[] {
    const chapters: YouTubeChapter[] = [];
    // Regex for timestamps like 00:00, 0:00, 1:23:45, (00:00)
    const timestampRegex = /(?:\(?(\d{1,2}:)?(\d{1,2}):(\d{2})\)?)\s+-\s+(.+)|(?:\(?(\d{1,2}:)?(\d{1,2}):(\d{2})\)?)\s+(.+)/gm;

    let match;
    while ((match = timestampRegex.exec(description)) !== null) {
        let h, m, s, title;

        if (match[1] !== undefined || match[2] !== undefined) {
            // First group match
            h = match[1] ? match[1].replace(':', '') : '0';
            m = match[2];
            s = match[3];
            title = match[4];
        } else {
            // Second group match (no dash)
            h = match[5] ? match[5].replace(':', '') : '0';
            m = match[6];
            s = match[7];
            title = match[8];
        }

        if (title) {
            const start = (parseInt(h) * 3600) + (parseInt(m) * 60) + parseInt(s);
            chapters.push({
                time: `${h !== '0' ? h + ':' : ''}${m}:${s}`,
                title: title.trim(),
                start
            });
        }
    }

    return chapters;
}
