import { Router, Request, Response } from 'express';
import { Webhook } from 'svix';
import { User } from '../models/User';
import { logger } from '../utils/logger';

const router = Router();

// Endpoint to handle Clerk webhooks
router.post('/', async (req: Request, res: Response) => {
    const SIGNING_SECRET = process.env.CLERK_WEBHOOK_SECRET;

    if (!SIGNING_SECRET) {
        logger.error('CLERK_WEBHOOK_SECRET is not set in environment variables');
        return res.status(500).json({ error: 'Webhook secret is not set' });
    }

    // Get headers
    const svix_id = req.headers['svix-id'] as string;
    const svix_timestamp = req.headers['svix-timestamp'] as string;
    const svix_signature = req.headers['svix-signature'] as string;

    // If there are missing Svix headers, error out
    if (!svix_id || !svix_timestamp || !svix_signature) {
        return res.status(400).json({ error: 'Error: Missing svix headers' });
    }

    // `req.body` should come as a Buffer because this route should be configured
    // with express.raw({ type: 'application/json' }) in index.ts
    let payloadStr: string;
    if (Buffer.isBuffer(req.body)) {
        payloadStr = req.body.toString('utf8');
    } else if (typeof req.body === 'string') {
        payloadStr = req.body;
    } else {
        // Fallback if express.json parsed it (not recommended for svix)
        payloadStr = JSON.stringify(req.body);
    }

    // Create new Svix instance with secret
    const wh = new Webhook(SIGNING_SECRET);

    let evt: any;

    try {
        // Verify payload with headers
        evt = wh.verify(payloadStr, {
            'svix-id': svix_id,
            'svix-timestamp': svix_timestamp,
            'svix-signature': svix_signature,
        });
    } catch (err: any) {
        logger.error(`Error verifying webhook: ${err.message}`);
        return res.status(400).json({ error: 'Error: Verification failed' });
    }

    const { id } = evt.data;
    const eventType = evt.type;

    try {
        if (eventType === 'user.created') {
            const email = evt.data.email_addresses?.[0]?.email_address || '';
            const firstName = evt.data.first_name || '';
            const lastName = evt.data.last_name || '';
            const name = `${firstName} ${lastName}`.trim() || 'Anonymous';
            const avatarUrl = evt.data.image_url || '';

            await User.findOneAndUpdate(
                { clerkId: id },
                {
                    clerkId: id,
                    email,
                    name,
                    avatarUrl,
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );

            logger.info(`User created/upserted in DB for clerkId: ${id}`);
        }

        if (eventType === 'user.updated') {
            const email = evt.data.email_addresses?.[0]?.email_address || '';
            const firstName = evt.data.first_name || '';
            const lastName = evt.data.last_name || '';
            const name = `${firstName} ${lastName}`.trim() || 'Anonymous';
            const avatarUrl = evt.data.image_url || '';

            await User.findOneAndUpdate(
                { clerkId: id },
                {
                    email,
                    name,
                    avatarUrl,
                },
                { new: true }
            );

            logger.info(`User updated in DB for clerkId: ${id}`);
        }

        if (eventType === 'user.deleted') {
            await User.findOneAndDelete({ clerkId: id });
            logger.info(`User deleted from DB for clerkId: ${id}`);
        }

        res.status(200).json({ success: true, message: 'Webhook received' });
    } catch (error: any) {
        logger.error(`Database operation failed for event ${eventType}: ${error.message}`);
        res.status(500).json({ error: 'Internal server error while processing webhook' });
    }
});

export default router;
