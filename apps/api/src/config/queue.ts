import { Queue } from 'bullmq';
import { redis } from './redis';

let transcriptionQueue: Queue;

export const getTranscriptionQueue = () => {
    if (!transcriptionQueue) {
        if (!redis) throw new Error('Redis not connected yet');
        transcriptionQueue = new Queue('transcription', {
            connection: redis as any,
            defaultJobOptions: {
                attempts: 3,
                backoff: { type: 'exponential', delay: 5000 },
                removeOnComplete: true,
                removeOnFail: false,
            }
        });
    }
    return transcriptionQueue;
};
