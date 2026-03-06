'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useAuth } from '@clerk/nextjs';
import { authApi } from '@/lib/api';
import { useJobStore } from '@/store/useJobStore';
import JobHistory from '@/components/JobHistory';
import ProcessingStatus from '@/components/ProcessingStatus';

export default function DashboardPage() {
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeJobId, setActiveJobId] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const { user } = useUser();
    const { getToken } = useAuth();
    const router = useRouter();
    const { setIsProcessing } = useJobStore();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const api = authApi(getToken);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url.trim()) return;
        setError('');
        setLoading(true);

        try {
            const res = await api.post('/api/v1/jobs', { youtubeUrl: url.trim(), source: 'youtube' });
            const jobId = res.data.data.jobId;
            setActiveJobId(jobId);
            setIsProcessing(true);
            setUrl('');
            setRefreshKey(k => k + 1);
        } catch (err: any) {
            const msg = err.response?.data?.error || 'Failed to start processing. Try again.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError('');
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);
            const uploadRes = await api.post('/api/v1/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const { cloudinaryUrl, source, filename, duration } = uploadRes.data.data;

            const jobRes = await api.post('/api/v1/jobs', {
                audioCloudinaryUrl: cloudinaryUrl,
                source,
                videoTitle: filename,
                videoDuration: duration
            });
            setActiveJobId(jobRes.data.data.jobId);
            setIsProcessing(true);
            setRefreshKey(k => k + 1);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Upload failed. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleJobComplete = (jobId: string) => {
        setRefreshKey(k => k + 1);
        router.push(`/results/${jobId}`);
    };

    return (
        <div className="min-h-screen bg-white">
            <div className="max-w-5xl mx-auto px-6 py-12">
                {/* Header */}
                <div className="flex items-center justify-between mb-12">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 mb-1">
                            Welcome back, {user?.firstName || 'Creator'}
                        </h1>
                        <p className="text-slate-500 font-medium">What are we transcribing today?</p>
                    </div>
                </div>

                {/* Input Section */}
                <div className="grid lg:grid-cols-5 gap-8 mb-16">
                    <div className="lg:col-span-3">
                        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow">
                            <form onSubmit={handleSubmit}>
                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">
                                        Paste YouTube URL
                                    </label>
                                    <div className="flex gap-3">
                                        <input
                                            type="url"
                                            value={url}
                                            onChange={(e) => setUrl(e.target.value)}
                                            placeholder="https://youtube.com/watch?v=..."
                                            className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all text-sm font-medium"
                                            disabled={loading || !!activeJobId}
                                        />
                                        <button
                                            type="submit"
                                            disabled={loading || !url.trim() || !!activeJobId}
                                            className="bg-slate-950 hover:bg-slate-800 disabled:opacity-50 disabled:scale-100 text-white font-bold px-8 py-4 rounded-2xl transition-all shadow-lg active:scale-95 whitespace-nowrap"
                                        >
                                            {loading ? '...' : 'Generate ✨'}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 my-8">
                                    <div className="flex-1 h-px bg-slate-100" />
                                    <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">or</span>
                                    <div className="flex-1 h-px bg-slate-100" />
                                </div>

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={loading || !!activeJobId}
                                    className="w-full bg-slate-50 border-2 border-dashed border-slate-200 hover:border-brand-400 hover:bg-brand-50/30 rounded-2xl py-10 transition-all group flex flex-col items-center justify-center gap-2"
                                >
                                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center text-xl group-hover:scale-110 transition-transform">📁</div>
                                    <div className="font-bold text-slate-700">Upload Media File</div>
                                    <div className="text-xs text-slate-500 font-medium">MP3, MP4, WAV, M4A up to 500MB</div>
                                </button>
                                <input ref={fileInputRef} type="file" accept="audio/*,video/*" onChange={handleFileUpload} className="hidden" />

                                {error && (
                                    <div className="mt-6 bg-red-50 border border-red-100 rounded-2xl px-5 py-4 text-red-600 text-sm font-semibold animate-fade-in">
                                        ⚠️ {error}
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>

                    <div className="lg:col-span-2">
                        {/* Status / Quick Tips */}
                        <div className="bg-slate-950 rounded-3xl p-8 text-white h-full shadow-xl shadow-slate-200">
                            {activeJobId ? (
                                <ProcessingStatus
                                    jobId={activeJobId}
                                    onComplete={handleJobComplete}
                                    onError={() => { setActiveJobId(null); setRefreshKey(k => k + 1); }}
                                />
                            ) : (
                                <div className="h-full flex flex-col justify-center">
                                    <h3 className="text-xl font-bold mb-4">How it works ✨</h3>
                                    <ul className="space-y-4">
                                        {[
                                            { t: 'YouTube Data API', d: 'Direct source-of-truth metadata' },
                                            { t: 'Native Captions', d: 'Official creator-intended subtitles' },
                                            { t: 'Smart Parsing', d: 'Automatic chapter & tag extraction' }
                                        ].map(tip => (
                                            <li key={tip.t} className="flex gap-4 items-start">
                                                <div className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-[10px] flex-shrink-0 mt-1">✓</div>
                                                <div>
                                                    <div className="font-bold text-sm">{tip.t}</div>
                                                    <div className="text-slate-400 text-xs font-medium">{tip.d}</div>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* History Section */}
                <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
                    <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-4">
                        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Recent Projects</h2>
                    </div>
                    <JobHistory refreshTrigger={refreshKey} />
                </div>
            </div>
        </div>
    );
}

