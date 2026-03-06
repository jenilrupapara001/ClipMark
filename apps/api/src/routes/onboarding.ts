import { Router, Response } from 'express';
import { google } from 'googleapis';
import { z } from 'zod';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { logger } from '../utils/logger';

const router = Router();

// ── POST /api/v1/onboarding/verify-channel ──────────────
// Verify YouTube channel handle via YouTube Data API (no OAuth)
router.post('/verify-channel', requireAuth, async (req: AuthRequest, res: Response) => {
    const schema = z.object({
        handle: z.string().min(1),
    });

    const { handle } = schema.parse(req.body);

    // Clean handle — remove @ and any URL parts
    const cleanHandle = handle
        .replace('@', '')
        .replace('https://youtube.com/@', '')
        .replace('https://www.youtube.com/@', '')
        .trim();

    try {
        const youtube = google.youtube({
            version: 'v3',
            auth: process.env.YOUTUBE_API_KEY,
        });

        // Try by handle first
        let channel = null;

        try {
            const byHandle = await youtube.channels.list({
                part: ['snippet', 'statistics', 'brandingSettings'],
                forHandle: cleanHandle,
            });
            channel = byHandle.data.items?.[0] || null;
        } catch { }

        // Fallback: try by custom URL search
        if (!channel) {
            const bySearch = await youtube.search.list({
                part: ['snippet'],
                q: cleanHandle,
                type: ['channel'],
                maxResults: 1,
            });
            const channelId = bySearch.data.items?.[0]?.id?.channelId;
            if (channelId) {
                const byId = await youtube.channels.list({
                    part: ['snippet', 'statistics'],
                    id: [channelId],
                });
                channel = byId.data.items?.[0] || null;
            }
        }

        if (!channel) {
            return res.status(404).json({
                success: false,
                error: 'Channel not found. Please check the handle and try again.',
            });
        }

        const channelData = {
            youtubeConnected: true,
            youtubeChannelId: channel.id,
            youtubeChannelName: channel.snippet?.title || '',
            youtubeChannelHandle: channel.snippet?.customUrl || `@${cleanHandle}`,
            youtubeSubscribers: parseInt(channel.statistics?.subscriberCount || '0', 10),
            youtubeVideoCount: parseInt(channel.statistics?.videoCount || '0', 10),
            youtubeTotalViews: parseInt(channel.statistics?.viewCount || '0', 10),
            youtubeThumbnailUrl: channel.snippet?.thumbnails?.high?.url || channel.snippet?.thumbnails?.default?.url || '',
            youtubeChannelUrl: `https://youtube.com/@${cleanHandle}`,
        };

        // Don't save yet — return to frontend for confirmation
        res.json({
            success: true,
            data: channelData,
        });
    } catch (err: any) {
        logger.error('YouTube channel verify error:', err.message);
        res.status(500).json({ success: false, error: 'Failed to fetch channel data.' });
    }
});

// ── POST /api/v1/onboarding/complete ────────────────────
router.post('/complete', requireAuth, async (req: AuthRequest, res: Response) => {
    const schema = z.object({
        // YouTube (optional)
        youtubeConnected: z.boolean().optional(),
        youtubeChannelId: z.string().optional(),
        youtubeChannelName: z.string().optional(),
        youtubeChannelHandle: z.string().optional(),
        youtubeSubscribers: z.number().optional(),
        youtubeVideoCount: z.number().optional(),
        youtubeTotalViews: z.number().optional(),
        youtubeThumbnailUrl: z.string().optional(),
        youtubeChannelUrl: z.string().optional(),
        youtubeVerifiedAt: z.string().optional().or(z.date()),
        // Profile
        role: z.enum(['creator', 'marketer', 'agency', 'other']).optional(),
        goal: z.enum(['timestamps', 'transcripts', 'seo', 'all']).optional(),
        hearAboutUs: z.string().optional(),
        // Flags
        skipped: z.boolean().optional(),
    });

    const body = schema.parse(req.body);

    await User.findByIdAndUpdate(req.dbUser._id, {
        ...body,
        onboardingCompleted: true,
        onboardingSkipped: body.skipped || false,
    });

    res.json({ success: true });
});

// ── GET /api/v1/onboarding/status ───────────────────────
router.get('/status', requireAuth, async (req: AuthRequest, res: Response) => {
    const user = req.dbUser;
    res.json({
        success: true,
        data: {
            onboardingCompleted: user.onboardingCompleted,
            onboardingSkipped: user.onboardingSkipped,
            youtubeConnected: user.youtubeConnected,
        },
    });
});

export default router;
