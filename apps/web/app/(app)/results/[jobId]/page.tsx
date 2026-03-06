'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@clerk/nextjs';
import { authApi } from '@/lib/api';

import ProcessingStatus from '@/components/ProcessingStatus';

type Tab = 'timestamps' | 'seo' | 'transcript' | 'details';

interface Job {
    _id: string;
    videoTitle: string;
    thumbnailUrl: string;
    videoDuration: number;
    youtubeUrl?: string;
    status: string;
    errorMessage?: string;
    result?: {
        timestamps: Array<{ time: string; start: number; title: string; summary?: string; keywords?: string[] }>;
        transcriptSnippets?: Array<{ time: string; text: string; start: number; duration: number }>;
        chaptersCount: number;
        seoDescription: { full: string; hashtags: string[]; keywords: string[] };
        videoDetails?: {
            publishedAt: string;
            channelTitle: string;
            channelId: string;
            statistics: {
                viewCount: string;
                likeCount: string;
                favoriteCount: string;
                commentCount: string;
            };
            tags: string[];
            categoryId: string;
        };
        processingTimeMs: number;
    };
}

export default function ResultsPage() {
    const { jobId } = useParams();
    const router = useRouter();
    const { getToken } = useAuth();
    const [job, setJob] = useState<Job | null>(null);
    const [tab, setTab] = useState<Tab>('timestamps');
    const [copied, setCopied] = useState('');
    const [exporting, setExporting] = useState('');
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const seekTo = (seconds: number) => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
            iframeRef.current.contentWindow.postMessage(JSON.stringify({
                event: 'command',
                func: 'seekTo',
                args: [seconds, true]
            }), '*');
            iframeRef.current.contentWindow.postMessage(JSON.stringify({
                event: 'command',
                func: 'playVideo',
                args: []
            }), '*');
        }
    };

    const api = authApi(getToken);

    const fetchJob = async () => {
        try {
            const r = await api.get(`/api/v1/jobs/${jobId}`);
            setJob(r.data.data);
        } catch (err) {
            console.error('Failed to fetch job:', err);
        }
    };

    useEffect(() => {
        fetchJob();
    }, [jobId, getToken]);

    const copyToClipboard = (text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopied(key);
        setTimeout(() => setCopied(''), 2000);
    };

    const handleExport = async (format: 'srt' | 'txt' | 'md') => {
        setExporting(format);
        try {
            const res = await api.post(`/api/v1/jobs/${jobId}/export`, { format });
            window.open(res.data.data.url, '_blank');
        } catch {
            alert('Export failed. Try again.');
        } finally {
            setExporting('');
        }
    };

    const getYoutubeId = (url?: string) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    if (!job) return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-brand-100 border-t-brand-600 rounded-full animate-spin mb-4" />
            <div className="text-slate-400 font-bold animate-pulse uppercase tracking-widest text-xs">Fetching Results...</div>
        </div>
    );

    const videoId = getYoutubeId(job.youtubeUrl);

    if (job.status !== 'completed') {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-[2.5rem] shadow-2xl">
                    <ProcessingStatus
                        jobId={job._id}
                        onComplete={() => fetchJob()}
                        onError={() => router.push('/dashboard')}
                    />
                </div>
            </div>
        );
    }

    if (!job.result) return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center">
            <div className="text-red-500 font-bold mb-4">No results found for this job.</div>
            <Link href="/dashboard" className="text-brand-600 font-bold underline">Go Back</Link>
        </div>
    );

    return (
        <div className="min-h-screen bg-white text-slate-950 pb-20">
            {/* Header / Nav */}
            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => router.push('/dashboard')} className="text-slate-400 hover:text-slate-900 transition-colors">
                            <span className="text-xl">←</span>
                        </button>
                        <h1 className="text-lg font-extrabold tracking-tight truncate max-w-md">{job.videoTitle}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-full text-[10px] font-bold text-slate-500 uppercase">
                            {job.result.chaptersCount > 0 && (
                                <>
                                    <span>{job.result.chaptersCount} chapters</span>
                                    <span className="opacity-30">•</span>
                                </>
                            )}
                            <span>⚡ {(job.result.processingTimeMs / 1000).toFixed(1)}s</span>
                        </div>
                        <Link href="/dashboard" className="bg-slate-950 text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-slate-800 transition-all">
                            My Projects
                        </Link>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 mt-8">
                <div className="grid lg:grid-cols-2 gap-12 items-start">
                    {/* Left Column: Player & Export */}
                    <div className="lg:sticky lg:top-28">
                        <div className="aspect-video w-full bg-slate-100 rounded-3xl overflow-hidden shadow-2xl shadow-slate-200 border border-slate-200 mb-8 animate-fade-in">
                            {videoId ? (
                                <iframe
                                    ref={iframeRef}
                                    className="w-full h-full"
                                    src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1`}
                                    title="YouTube video player"
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                                    <span className="text-6xl mb-4">🎬</span>
                                    <span className="font-bold text-sm uppercase tracking-widest opacity-50">Local File Result</span>
                                </div>
                            )}
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Export Your Content</h3>
                            <div className="grid grid-cols-3 gap-3">
                                {(['srt', 'txt', 'md'] as const).map(fmt => (
                                    <button
                                        key={fmt}
                                        onClick={() => handleExport(fmt)}
                                        className="flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 hover:border-brand-500 hover:text-brand-600 p-4 rounded-2xl transition-all shadow-sm group"
                                    >
                                        <span className="text-2xl group-hover:scale-110 transition-transform">
                                            {exporting === fmt ? '⏳' : '📥'}
                                        </span>
                                        <span className="text-xs font-bold uppercase">.{fmt}</span>
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => copyToClipboard(job.result!.timestamps.map(t => `${t.time} ${t.title}`).join('\n'), 'all')}
                                className="w-full mt-6 bg-slate-950 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-lg active:scale-[0.98]"
                            >
                                {copied === 'all' ? 'Copied! ✅' : 'Copy All Timestamps'}
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Tabbed Content */}
                    <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
                        <div className="flex gap-1 bg-slate-100 p-1.5 rounded-2xl mb-8 w-fit overflow-x-auto">
                            <button
                                onClick={() => setTab('timestamps')}
                                className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${tab === 'timestamps' ? 'bg-white shadow-sm text-brand-600' : 'text-slate-500 hover:text-slate-900'}`}
                            >
                                AI Chapters
                            </button>
                            <button
                                onClick={() => setTab('seo')}
                                className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${tab === 'seo' ? 'bg-white shadow-sm text-brand-600' : 'text-slate-500 hover:text-slate-900'}`}
                            >
                                SEO Description
                            </button>
                            <button
                                onClick={() => setTab('details')}
                                className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${tab === 'details' ? 'bg-white shadow-sm text-brand-600' : 'text-slate-500 hover:text-slate-900'}`}
                            >
                                Video Details
                            </button>
                            {job.result.transcriptSnippets && job.result.transcriptSnippets.length > 0 && (
                                <button
                                    onClick={() => setTab('transcript')}
                                    className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${tab === 'transcript' ? 'bg-white shadow-sm text-brand-600' : 'text-slate-500 hover:text-slate-900'}`}
                                >
                                    Full Transcript
                                </button>
                            )}
                        </div>

                        {tab === 'timestamps' && (
                            <div className="space-y-4">
                                {job.result.timestamps.map((t: any, idx) => (
                                    <div key={idx} className="group glass-card hover:border-brand-300 p-5 rounded-3xl transition-all hover:shadow-lg hover:shadow-slate-100">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={() => seekTo(t.start)}
                                                    className="font-mono text-brand-600 font-bold px-3 py-1 bg-brand-50 rounded-lg text-sm hover:bg-brand-100 transition-colors"
                                                >
                                                    {t.time}
                                                </button>
                                                <h4 className="font-bold text-slate-900">{t.title}</h4>
                                            </div>
                                            <button
                                                onClick={() => copyToClipboard(`${t.time} ${t.title}`, `t-${idx}`)}
                                                className="opacity-0 group-hover:opacity-100 p-2 hover:bg-slate-100 rounded-lg transition-all"
                                            >
                                                {copied === `t-${idx}` ? '✅' : '📋'}
                                            </button>
                                        </div>
                                        {t.summary && (
                                            <p className="text-sm text-slate-500 leading-relaxed pl-[4.5rem]">
                                                {t.summary}
                                            </p>
                                        )}
                                        {t.keywords && t.keywords.length > 0 && (
                                            <div className="mt-3 flex flex-wrap gap-2 pl-[4.5rem]">
                                                {t.keywords.slice(0, 3).map((k: string) => (
                                                    <span key={k} className="text-[10px] bg-slate-50 text-slate-400 border border-slate-100 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                                        #{k}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {tab === 'seo' && (
                            <div className="space-y-8">
                                <div className="glass-card p-8 rounded-3xl">
                                    <div className="flex justify-between items-center mb-6">
                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Full Description</h3>
                                        <button
                                            onClick={() => copyToClipboard(job.result!.seoDescription.full, 'seo-full')}
                                            className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1.5 rounded-full hover:bg-brand-100"
                                        >
                                            {copied === 'seo-full' ? 'Copied!' : 'Copy Text'}
                                        </button>
                                    </div>
                                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                                        {job.result.seoDescription.full}
                                    </p>
                                </div>

                                <div className="glass-card p-8 rounded-3xl">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Keywords & Hashtags</h3>
                                    <div className="flex flex-wrap gap-2 mb-6">
                                        {job.result.seoDescription.hashtags.map(tag => (
                                            <span key={tag} className="bg-brand-50 text-brand-600 border border-brand-100 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-default">
                                                #{tag.replace('#', '')}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {job.result.seoDescription.keywords.map(kw => (
                                            <span key={kw} className="bg-slate-50 text-slate-500 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:bg-slate-100 cursor-default">
                                                {kw}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === 'details' && job.result.videoDetails && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="glass-card p-6 rounded-3xl text-center">
                                        <div className="text-2xl mb-2">👁️</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Views</div>
                                        <div className="text-lg font-extrabold text-slate-900">
                                            {parseInt(job.result.videoDetails.statistics.viewCount).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="glass-card p-6 rounded-3xl text-center">
                                        <div className="text-2xl mb-2">👍</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Likes</div>
                                        <div className="text-lg font-extrabold text-slate-900">
                                            {parseInt(job.result.videoDetails.statistics.likeCount).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="glass-card p-6 rounded-3xl text-center">
                                        <div className="text-2xl mb-2">💬</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Comments</div>
                                        <div className="text-lg font-extrabold text-slate-900">
                                            {parseInt(job.result.videoDetails.statistics.commentCount).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="glass-card p-6 rounded-3xl text-center">
                                        <div className="text-2xl mb-2">📅</div>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Published</div>
                                        <div className="text-sm font-extrabold text-slate-900">
                                            {new Date(job.result.videoDetails.publishedAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>

                                <div className="glass-card p-8 rounded-3xl">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Channel Information</h3>
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl">
                                            📺
                                        </div>
                                        <div>
                                            <div className="font-extrabold text-slate-900">{job.result.videoDetails.channelTitle}</div>
                                            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">ID: {job.result.videoDetails.channelId}</div>
                                        </div>
                                        <a
                                            href={`https://youtube.com/channel/${job.result.videoDetails.channelId}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="ml-auto bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-100 transition-colors"
                                        >
                                            Visit Channel
                                        </a>
                                    </div>
                                </div>

                                {job.result.videoDetails.tags.length > 0 && (
                                    <div className="glass-card p-8 rounded-3xl">
                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Video Tags</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {job.result.videoDetails.tags.map(tag => (
                                                <span key={tag} className="bg-slate-50 text-slate-500 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'transcript' && job.result.transcriptSnippets && (
                            <div className="space-y-2 relative">
                                <div className="absolute left-[3.25rem] top-4 bottom-4 w-px bg-slate-100 z-0 hidden sm:block"></div>
                                {job.result.transcriptSnippets.map((snippet, idx) => (
                                    <div key={idx} className="group relative z-10 flex gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                        <div className="w-16 shrink-0 flex justify-end items-start pt-1">
                                            <button
                                                onClick={() => seekTo(snippet.start)}
                                                className="font-mono text-[11px] font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded-md hover:bg-brand-100 transition-colors"
                                            >
                                                {snippet.time}
                                            </button>
                                        </div>
                                        <p className="text-sm text-slate-700 leading-relaxed pt-0.5">
                                            {snippet.text}
                                        </p>
                                        <button
                                            onClick={() => copyToClipboard(`${snippet.time} ${snippet.text}`, `ts-${idx}`)}
                                            className="opacity-0 group-hover:opacity-100 shrink-0 p-1.5 hover:bg-slate-200 rounded-lg transition-all self-start ml-auto"
                                        >
                                            {copied === `ts-${idx}` ? '✅' : '📋'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
