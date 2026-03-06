export type JobStatus = 'queued' | 'processing' | 'transcribing' | 'generating' | 'completed' | 'failed';
export type SourceType = 'youtube' | 'audio_upload' | 'video_upload';
export type ExportFormat = 'srt' | 'txt' | 'md';
export type UserPlan = 'free' | 'pro';

export interface Timestamp {
    time: string;           // "0:05:34"
    timeSeconds: number;    // 334
    title: string;
    summary: string;
    keywords: string[];
}

export interface SeoDescription {
    full: string;
    hashtags: string[];
    keywords: string[];
}

export interface JobResult {
    timestamps: Timestamp[];
    chaptersCount: number;
    fullTranscript: string;
    seoDescription: SeoDescription;
    processingTimeMs: number;
}

export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
}
