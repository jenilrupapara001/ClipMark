import IORedis from 'ioredis';
import { logger } from '../utils/logger';

export let redis: IORedis;

export async function connectRedis(): Promise<IORedis> {
    if (redis) return redis;

    redis = new IORedis(process.env.REDIS_URL!, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        tls: process.env.REDIS_URL?.startsWith('rediss') ? {} : undefined,
    });

    return new Promise((resolve, reject) => {
        redis.on('connect', () => {
            logger.info('✅ Redis connected');
            resolve(redis);
        });
        redis.on('error', (err: any) => {
            logger.error('Redis error:', err);
            reject(err);
        });
    });
}
