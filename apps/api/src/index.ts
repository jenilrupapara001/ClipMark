import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDB } from './config/database';
import { connectRedis } from './config/redis';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

// Routes
import jobRoutes from './routes/jobs';
import uploadRoutes from './routes/upload';
import billingRoutes from './routes/billing';
import userRoutes from './routes/user';
import webhookRoutes from './routes/webhook';
import clerkWebhookRoutes from './routes/clerk-webhook';
import onboardingRoutes from './routes/onboarding';
import adminRoutes from './routes/admin';
import { startTranscriptionWorker } from './workers/transcriptionWorker';

const app = express();
const PORT = process.env.PORT || 8080;

// CORS  allow any localhost port in dev, specific URL in prod
const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        // Allow all localhost origins in development
        if (process.env.NODE_ENV !== 'production') {
            if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
                return callback(null, true);
            }
        }
        // In production, only allow the configured frontend URL
        if (origin === process.env.FRONTEND_URL) return callback(null, true);
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
};

// Stripe webhook needs raw body  BEFORE json middleware
app.use('/api/v1/webhook', express.raw({ type: 'application/json' }), webhookRoutes);

// Clerk webhook needs raw body for Svix signature verification
app.use('/api/v1/webhooks/clerk', express.raw({ type: 'application/json' }), clerkWebhookRoutes);

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);

// Routes
app.use('/api/v1/jobs', jobRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/onboarding', onboardingRoutes);
app.use('/api/v1/admin', adminRoutes);

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Error handler  must be last
app.use(errorHandler);

// Startup  start listening first, then connect services
app.listen(PORT, () => {
    logger.info(`🚀 API running on port ${PORT}`);
    logger.info("Environment variables loaded: " + Object.keys(process.env).join(", "));
});

connectDB().catch((err: any) => {
    logger.error('MongoDB connection failed:', err.message);
    console.error("FULL MONGO ERROR:", err);
});
connectRedis().then(() => {
    logger.info('✅ Redis connected');
    startTranscriptionWorker();
}).catch((err: any) => logger.error('Redis connection failed:', err.message));

