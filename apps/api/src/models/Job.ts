import mongoose, { Schema, Document } from 'mongoose';
import { JobStatus, SourceType } from '@clipmark/shared';

export interface IJob extends Document {
    userId: mongoose.Types.ObjectId;
    status: JobStatus;
    source: SourceType;
    youtubeUrl?: string;
    videoTitle?: string;
    videoDuration?: number;
    thumbnailUrl?: string;
    audioCloudinaryUrl?: string;
    transcriptRaw?: string;
    result?: {
        timestamps: Array<{
            time: string;
            timeSeconds: number;
            title: string;
            summary: string;
            keywords: string[];
        }>;
        transcriptSnippets?: Array<{
            time: string;
            text: string;
            start: number;
            duration: number;
        }>;
        chaptersCount: number;
        fullTranscript: string;
        seoDescription: {
            full: string;
            hashtags: string[];
            keywords: string[];
        };
        processingTimeMs: number;
    };
    errorMessage?: string;
    retryCount: number;
    processingStartedAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const JobSchema = new Schema<IJob>({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['queued', 'processing', 'transcribing', 'generating', 'completed', 'failed'], default: 'queued' },
    source: { type: String, enum: ['youtube', 'audio_upload', 'video_upload'], required: true },
    youtubeUrl: { type: String },
    videoTitle: { type: String },
    videoDuration: { type: Number },
    thumbnailUrl: { type: String },
    audioCloudinaryUrl: { type: String },
    transcriptRaw: { type: String },
    result: { type: Schema.Types.Mixed },
    errorMessage: { type: String },
    retryCount: { type: Number, default: 0 },
    processingStartedAt: { type: Date },
    completedAt: { type: Date },
}, { timestamps: true });

// Compound indexes for fast queries
JobSchema.index({ userId: 1, createdAt: -1 });
JobSchema.index({ status: 1, createdAt: -1 });

export const Job = mongoose.model<IJob>('Job', JobSchema);
