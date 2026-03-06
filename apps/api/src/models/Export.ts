import mongoose, { Schema, Document } from 'mongoose';

export interface IExport extends Document {
    jobId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    format: 'srt' | 'txt' | 'md';
    cloudinaryUrl: string;
    expiresAt: Date;
    createdAt: Date;
}

const ExportSchema = new Schema<IExport>({
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    format: { type: String, enum: ['srt', 'txt', 'md'], required: true },
    cloudinaryUrl: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

ExportSchema.index({ jobId: 1, format: 1 });

export const Export = mongoose.model<IExport>('Export', ExportSchema);
