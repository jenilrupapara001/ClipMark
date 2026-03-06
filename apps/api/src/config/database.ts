import mongoose from 'mongoose';
import { logger } from '../utils/logger';

export async function connectDB() {
    const uri = process.env.MONGODB_URI!;
    try {
        await mongoose.connect(uri);
        logger.info('✅ MongoDB connected');
    } catch (err) {
        logger.error('MongoDB connection failed:', err);
        process.exit(1);
    }
}
