import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
    clerkId: string;
    email: string;
    name: string;
    avatarUrl?: string;
    plan: 'free' | 'pro';
    videosUsedThisMonth: number;
    usageResetDate: Date;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;

    // YouTube Channel Info
    youtubeConnected: boolean;
    youtubeChannelId?: string;
    youtubeChannelName?: string;
    youtubeChannelHandle?: string;
    youtubeSubscribers: number;
    youtubeVideoCount: number;
    youtubeTotalViews: number;
    youtubeThumbnailUrl?: string;
    youtubeChannelUrl?: string;
    youtubeVerifiedAt?: Date;

    // Onboarding
    onboardingCompleted: boolean;
    onboardingSkipped: boolean;
    onboardingStep: number;

    // Profile
    role?: 'creator' | 'marketer' | 'agency' | 'other';
    goal?: 'timestamps' | 'transcripts' | 'seo' | 'all';
    hearAboutUs?: string;

    // Activity
    lastActiveAt?: Date;
    totalJobsRun: number;

    createdAt: Date;
    updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
    clerkId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    name: { type: String, required: true },
    avatarUrl: { type: String },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    videosUsedThisMonth: { type: Number, default: 0 },
    usageResetDate: { type: Date, default: () => new Date() },
    stripeCustomerId: { type: String },
    stripeSubscriptionId: { type: String },

    // YouTube
    youtubeConnected: { type: Boolean, default: false },
    youtubeChannelId: { type: String, default: null },
    youtubeChannelName: { type: String, default: null },
    youtubeChannelHandle: { type: String, default: null },
    youtubeSubscribers: { type: Number, default: 0 },
    youtubeVideoCount: { type: Number, default: 0 },
    youtubeTotalViews: { type: Number, default: 0 },
    youtubeThumbnailUrl: { type: String, default: null },
    youtubeChannelUrl: { type: String, default: null },
    youtubeVerifiedAt: { type: Date, default: null },

    // Onboarding
    onboardingCompleted: { type: Boolean, default: false },
    onboardingSkipped: { type: Boolean, default: false },
    onboardingStep: { type: Number, default: 0 },

    // Profile
    role: { type: String, enum: ['creator', 'marketer', 'agency', 'other'], default: null },
    goal: { type: String, enum: ['timestamps', 'transcripts', 'seo', 'all'], default: null },
    hearAboutUs: { type: String, default: null },

    // Activity
    lastActiveAt: { type: Date, default: null },
    totalJobsRun: { type: Number, default: 0 },
}, { timestamps: true });


export const User = mongoose.model<IUser>('User', UserSchema);
