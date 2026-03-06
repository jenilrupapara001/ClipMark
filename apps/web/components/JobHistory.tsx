'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { authApi } from '@/lib/api';
import Link from 'next/link';

interface Job {
    _id: string;
    source: string;
    videoTitle?: string;
    videoDuration?: number;
    thumbnailUrl?: string;
    status: string;
    createdAt: string;
}

export default function JobHistory({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
    const { getToken } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;
        const fetchJobs = async () => {
            try {
                const api = authApi(getToken);
                const res = await api.get('/api/v1/jobs');
                if (isMounted) {
                    setJobs(res.data.data?.items ?? res.data.data ?? []);
                    setLoading(false);
                }
            } catch (err: any) {
                if (isMounted) {
                    setError('Failed to load history.');
                    setLoading(false);
                }
            }
        };

        fetchJobs();

        // Add polling if there are any active jobs
        const hasActiveJobs = jobs.some(j => !['completed', 'failed'].includes(j.status));
        let poll: NodeJS.Timeout;

        if (hasActiveJobs) {
            poll = setInterval(fetchJobs, 4000);
        }

        return () => {
            isMounted = false;
            if (poll) clearInterval(poll);
        };
    }, [getToken, refreshTrigger, jobs.some(j => !['completed', 'failed'].includes(j.status))]);

    const formatDuration = (seconds?: number) => {
        if (!seconds) return '0:00';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    if (loading && jobs.length === 0) {
        return (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                    <div key={i} className="bg-slate-50 border border-slate-100 rounded-3xl h-48 animate-pulse" />
                ))}
            </div>
        );
    }

    if (error) return <div className="text-red-500 font-medium py-10 text-center bg-red-50 rounded-3xl border border-red-100">{error}</div>;

    if (jobs.length === 0) {
        return (
            <div className="text-center py-20 bg-slate-50 border border-dashed border-slate-200 rounded-3xl">
                <div className="text-4xl mb-4">🎬</div>
                <h3 className="text-slate-900 font-bold mb-1">No projects yet</h3>
                <p className="text-slate-500 text-sm">Your generated timestamps will appear here.</p>
            </div>
        );
    }

    return (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
                <Link
                    key={job._id}
                    href={`/results/${job._id}`}
                    className="group bg-white border border-slate-200 rounded-3xl overflow-hidden hover:border-brand-400 hover:shadow-xl hover:shadow-slate-100 transition-all flex flex-col"
                >
                    <div className="aspect-video relative overflow-hidden bg-slate-100">
                        {job.thumbnailUrl ? (
                            <img
                                src={job.thumbnailUrl}
                                alt={job.videoTitle}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300 text-4xl">🎞️</div>
                        )}
                        <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-md">
                            {formatDuration(job.videoDuration)}
                        </div>
                        {job.status !== 'completed' && job.status !== 'failed' && (
                            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center">
                                <span className="text-white text-xs font-bold animate-pulse uppercase tracking-widest">{job.status}...</span>
                            </div>
                        )}
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                            <h3 className="font-bold text-slate-900 line-clamp-2 leading-tight mb-3 group-hover:text-brand-600 transition-colors">
                                {job.videoTitle || 'Untitled Video'}
                            </h3>
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                <span>{new Date(job.createdAt).toLocaleDateString()}</span>
                                <span>•</span>
                                <span className={job.status === 'completed' ? 'text-green-500' : job.status === 'failed' ? 'text-red-500' : 'text-brand-500'}>
                                    {job.status}
                                </span>
                            </div>
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}

