import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Job } from '../models/Job';

const router = Router();

// GET /api/v1/user/me
router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
    const user = req.dbUser;
    const stats = await Job.aggregate([
        { $match: { userId: user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const statMap = stats.reduce((acc: any, s: any) => ({ ...acc, [s._id]: s.count }), {});

    res.json({
        success: true,
        data: {
            id: user._id,
            email: user.email,
            name: user.name,
            avatarUrl: user.avatarUrl,
            plan: user.plan,
            videosUsedThisMonth: user.videosUsedThisMonth,
            freeLimit: 5,
            onboardingCompleted: user.onboardingCompleted,
            stats: {
                total: (statMap.completed || 0) + (statMap.failed || 0),
                completed: statMap.completed || 0,
                failed: statMap.failed || 0,
            },
        },
    });
});

// PATCH /api/v1/user/onboarding
router.patch('/onboarding', requireAuth, async (req: AuthRequest, res: Response) => {
    await User.findByIdAndUpdate(req.dbUser._id, { onboardingCompleted: true });
    res.json({ success: true });
});

export default router;
