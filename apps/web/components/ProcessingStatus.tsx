'use client';
import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { authApi } from '@/lib/api';

const STEPS: Record<string, { label: string; icon: string; progress: number }> = {
    queued: { label: 'Queued  initializing', icon: '⏳', progress: 5 },
    processing: { label: 'Analyzing video metadata', icon: '📁', progress: 25 },
    transcribing: { label: 'Fetching native captions', icon: '📝', progress: 55 },
    generating: { label: 'Structuring chapters', icon: '📑', progress: 85 },
    completed: { label: 'Finishing up...', icon: '✅', progress: 100 },
    failed: { label: 'Processing failed', icon: '❌', progress: 0 },
};

interface Props {
    jobId: string;
    onComplete: (jobId: string) => void;
    onError: () => void;
}

export default function ProcessingStatus({ jobId, onComplete, onError }: Props) {
    const { getToken } = useAuth();
    const [status, setStatus] = useState('queued');
    const [errorMsg, setErrorMsg] = useState('');
    const failCount = useRef(0);

    useEffect(() => {
        const api = authApi(getToken);
        const poll = setInterval(async () => {
            try {
                const res = await api.get(`/api/v1/jobs/${jobId}/status`);
                const { status: s, errorMessage } = res.data.data;
                setStatus(s);
                failCount.current = 0; // reset on success

                if (s === 'completed') {
                    clearInterval(poll);
                    setTimeout(() => onComplete(jobId), 1000);
                } else if (s === 'failed') {
                    clearInterval(poll);
                    setErrorMsg(errorMessage || 'Processing failed');
                    setTimeout(onError, 3000);
                }
            } catch (err: any) {
                // Ignore transient errors (like temporary token issues or network blips)
                // but definitely fail if it persists (max 5 times)
                failCount.current++;
                if (failCount.current > 5) {
                    clearInterval(poll);
                    onError();
                }
            }
        }, 3000);

        return () => clearInterval(poll);
    }, [jobId, getToken]);

    const step = STEPS[status] || STEPS.queued;

    return (
        <div className="animate-fade-in py-4 flex flex-col h-full justify-center">
            <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-3xl shadow-inner">
                    <span className={status !== 'completed' && status !== 'failed' ? 'animate-pulse' : ''}>
                        {step.icon}
                    </span>
                </div>
                <div>
                    <div className="font-extrabold text-xl tracking-tight">{step.label}</div>
                    {errorMsg && <div className="text-red-400 text-xs font-bold mt-1">⚠️ {errorMsg}</div>}
                    {!errorMsg && <div className="text-slate-400 text-xs font-bold mt-1 uppercase tracking-widest">Job ID: {jobId.slice(-6)}</div>}
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    <span>Progress</span>
                    <span>{step.progress}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                    <div
                        className="bg-brand-500 h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                        style={{ width: `${step.progress}%` }}
                    />
                </div>
            </div>

            <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                    Our system is currently fetching and processing native YouTube data. This usually takes less than 10 seconds.
                    <span className="block mt-1 text-slate-500">Do not close this window.</span>
                </p>
            </div>
        </div>
    );
}


