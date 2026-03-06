import { Router, Response } from 'express';
import Stripe from 'stripe';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { User } from '../models/User';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2023-10-16' });

// POST /api/v1/billing/checkout  Create checkout session
router.post('/checkout', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
        const user = req.dbUser;

        let customerId = user.stripeCustomerId;
        if (!customerId) {
            const customer = await stripe.customers.create({ email: user.email, name: user.name });
            customerId = customer.id;
            await User.findByIdAndUpdate(user._id, { stripeCustomerId: customerId });
        }

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
            success_url: `${process.env.FRONTEND_URL}/dashboard?upgraded=true`,
            cancel_url: `${process.env.FRONTEND_URL}/pricing?cancelled=true`,
            metadata: { userId: user._id.toString() },
        });

        res.json({ success: true, data: { url: session.url } });
    } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// POST /api/v1/billing/portal  Customer portal
router.post('/portal', requireAuth, async (req: AuthRequest, res: Response) => {
    const user = req.dbUser;
    if (!user.stripeCustomerId) {
        return res.status(400).json({ success: false, error: 'No billing account found' });
    }
    const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${process.env.FRONTEND_URL}/dashboard`,
    });
    res.json({ success: true, data: { url: session.url } });
});

export default router;
