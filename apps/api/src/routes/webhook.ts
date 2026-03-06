import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { User } from '../models/User';
import { logger } from '../utils/logger';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2023-10-16' });

router.post('/', async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
    } catch {
        return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as Stripe.Checkout.Session;
                const userId = session.metadata?.userId;
                if (userId) {
                    await User.findByIdAndUpdate(userId, {
                        plan: 'pro',
                        stripeSubscriptionId: session.subscription as string,
                    });
                    logger.info(`User ${userId} upgraded to Pro`);
                }
                break;
            }
            case 'customer.subscription.deleted': {
                const sub = event.data.object as Stripe.Subscription;
                await User.findOneAndUpdate(
                    { stripeSubscriptionId: sub.id },
                    { plan: 'free', stripeSubscriptionId: null }
                );
                break;
            }
        }
        res.json({ received: true });
    } catch (err) {
        logger.error('Webhook handler error:', err);
        res.status(500).json({ error: 'Webhook handler failed' });
    }
});

export default router;
