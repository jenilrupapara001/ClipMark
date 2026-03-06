import { create } from 'zustand';

export interface Job {
    _id: string;
    status: 'queued' | 'processing' | 'transcribing' | 'generating' | 'completed' | 'failed';
    youtubeUrl?: string;
    videoTitle?: string;
    thumbnailUrl?: string;
    videoDuration?: number;
    result?: {
        timestamps: Array<{ time: string; timeSeconds: number; title: string; summary: string; keywords: string[] }>;
        chaptersCount: number;
        seoDescription: { full: string; hashtags: string[]; keywords: string[] };
        processingTimeMs: number;
    };
    errorMessage?: string;
    createdAt: string;
}

interface JobStore {
    jobs: Job[];
    currentJob: Job | null;
    isProcessing: boolean;
    setJobs: (jobs: Job[]) => void;
    setCurrentJob: (job: Job | null) => void;
    updateJobStatus: (jobId: string, updates: Partial<Job>) => void;
    setIsProcessing: (v: boolean) => void;
}

export const useJobStore = create<JobStore>((set) => ({
    jobs: [],
    currentJob: null,
    isProcessing: false,
    setJobs: (jobs) => set({ jobs }),
    setCurrentJob: (currentJob) => set({ currentJob }),
    updateJobStatus: (jobId, updates) =>
        set((state) => ({
            jobs: state.jobs.map((j) => (j._id === jobId ? { ...j, ...updates } : j)),
            currentJob: state.currentJob?._id === jobId ? { ...state.currentJob, ...updates } : state.currentJob,
        })),
    setIsProcessing: (isProcessing) => set({ isProcessing }),
}));
