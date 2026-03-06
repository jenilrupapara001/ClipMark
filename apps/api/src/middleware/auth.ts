import { Request, Response, NextFunction } from 'express';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { User } from '../models/User';

export interface AuthRequest extends Request {
    userId?: string;
    dbUser?: any;
    file?: Express.Multer.File;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, error: 'Unauthorized' });
        }

        const token = authHeader.split(' ')[1];
        // Verify the Clerk session token
        const payload = await clerkClient.verifyToken(token);
        const userId = payload.sub;

        if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });

        let user = await User.findOne({ clerkId: userId });

        if (!user) {
            // Auto-create user on first request
            const clerkUser = await clerkClient.users.getUser(userId);
            user = await User.create({
                clerkId: userId,
                email: clerkUser.emailAddresses[0]?.emailAddress || '',
                name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim(),
                avatarUrl: clerkUser.imageUrl,
            });
        }

        req.userId = userId;
        req.dbUser = user;
        next();
    } catch (err) {
        res.status(401).json({ success: false, error: 'Auth failed' });
    }
}
