import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Job } from '../models/Job';

const router = Router();

// Middleware — only allow admin
function requireAdmin(req: AuthRequest, res: Response, next: any) {
    if (req.userId !== process.env.ADMIN_CLERK_ID) {
        return res.status(403).json({ success: false, error: 'Forbidden' });
    }
    next();
}

// ── GET /api/v1/admin/users ──────────────────────────────
router.get('/users', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    const {
        page = '1',
        limit = '20',
        search = '',
        youtubeConnected,
        plan,
        role,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        minSubscribers,
        maxSubscribers,
        onboardingCompleted,
        dateFrom,
        dateTo,
    } = req.query as Record<string, string>;

    // Build filter
    const filter: any = {};

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
            { youtubeChannelName: { $regex: search, $options: 'i' } },
            { youtubeChannelHandle: { $regex: search, $options: 'i' } },
        ];
    }

    if (youtubeConnected !== undefined) filter.youtubeConnected = youtubeConnected === 'true';
    if (plan) filter.plan = plan;
    if (role) filter.role = role;
    if (onboardingCompleted !== undefined) filter.onboardingCompleted = onboardingCompleted === 'true';

    if (minSubscribers || maxSubscribers) {
        filter.youtubeSubscribers = {};
        if (minSubscribers) filter.youtubeSubscribers.$gte = parseInt(minSubscribers);
        if (maxSubscribers) filter.youtubeSubscribers.$lte = parseInt(maxSubscribers);
    }

    if (dateFrom || dateTo) {
        filter.createdAt = {};
        if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
        if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort: any = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [users, total] = await Promise.all([
        User.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .select('-youtubeAccessToken -youtubeRefreshToken'),
        User.countDocuments(filter),
    ]);

    // Attach job count per user
    const userIds = users.map(u => u._id);
    const jobCounts = await Job.aggregate([
        { $match: { userId: { $in: userIds }, status: 'completed' } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]);
    const jobCountMap = jobCounts.reduce((acc: any, j) => {
        acc[j._id.toString()] = j.count;
        return acc;
    }, {});

    const enrichedUsers = users.map(u => ({
        ...u.toObject(),
        completedJobs: jobCountMap[u._id.toString()] || 0,
    }));

    res.json({
        success: true,
        data: {
            users: enrichedUsers,
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            hasMore: skip + users.length < total,
        },
    });
});

// ── GET /api/v1/admin/stats ──────────────────────────────
router.get('/stats', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    const [
        totalUsers,
        withChannel,
        withoutChannel,
        skippedOnboarding,
        proUsers,
        totalJobs,
        last7days,
        subscriberBuckets,
    ] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ youtubeConnected: true }),
        User.countDocuments({ youtubeConnected: false, onboardingCompleted: true }),
        User.countDocuments({ onboardingSkipped: true }),
        User.countDocuments({ plan: 'pro' }),
        Job.countDocuments({ status: 'completed' }),
        User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
        User.aggregate([
            { $match: { youtubeConnected: true } },
            {
                $bucket: {
                    groupBy: '$youtubeSubscribers',
                    boundaries: [0, 1000, 10000, 100000, 1000000],
                    default: '1M+',
                    output: { count: { $sum: 1 } },
                },
            },
        ]),
    ]);

    res.json({
        success: true,
        data: {
            totalUsers,
            withChannel,
            withoutChannel,
            skippedOnboarding,
            proUsers,
            totalJobs,
            last7days,
            channelRate: totalUsers > 0 ? Math.round((withChannel / totalUsers) * 100) : 0,
            subscriberBuckets,
        },
    });
});

// ── GET /api/v1/admin/users/:id ──────────────────────────
router.get('/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.params.id).select('-youtubeAccessToken -youtubeRefreshToken');
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const jobs = await Job.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('status youtubeUrl videoTitle createdAt completedAt result.processingTimeMs');

    res.json({ success: true, data: { user, recentJobs: jobs } });
});

// ── DELETE /api/v1/admin/users/:id ──────────────────────
router.delete('/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
    await User.findByIdAndDelete(req.params.id);
    await Job.deleteMany({ userId: req.params.id });
    res.json({ success: true });
});

export default router;
