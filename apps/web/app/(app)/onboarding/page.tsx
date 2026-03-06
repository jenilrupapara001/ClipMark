'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { authApi } from '@/lib/api';

// ── Types ──────────────────────────────────────────────
type Step = 1 | 2 | 3;

interface ChannelData {
    youtubeConnected: boolean;
    youtubeChannelId: string;
    youtubeChannelName: string;
    youtubeChannelHandle: string;
    youtubeSubscribers: number;
    youtubeVideoCount: number;
    youtubeTotalViews: number;
    youtubeThumbnailUrl: string;
    youtubeChannelUrl: string;
}

// ── Progress Bar ────────────────────────────────────────
function ProgressBar({ step }: { step: Step }) {
    return (
        <div className="flex items-center gap-2 mb-10">
            {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center gap-2 flex-1 last:flex-none">
                    <div className={`
            w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
            transition-all duration-300
            ${s < step ? 'bg-emerald-500 text-white' :
                            s === step ? 'bg-indigo-600 text-white' :
                                'bg-zinc-800 text-zinc-500'}
          `}>
                        {s < step ? '✓' : s}
                    </div>
                    {s < 3 && <div className={`flex-1 h-0.5 transition-all duration-300 ${s < step ? 'bg-emerald-500' : 'bg-zinc-800'}`} />}
                </div>
            ))}
        </div>
    );
}

// ── Main Page ───────────────────────────────────────────
export default function OnboardingPage() {
    const [step, setStep] = useState<Step>(1);
    const [role, setRole] = useState('');
    const [goal, setGoal] = useState('');
    const [hearAboutUs, setHearAboutUs] = useState('');
    const [handle, setHandle] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [channelData, setChannelData] = useState<ChannelData | null>(null);
    const [channelError, setChannelError] = useState('');
    const [saving, setSaving] = useState(false);
    const router = useRouter();
    const { getToken } = useAuth();

    // ── Helpers ──────────────────────────────────────────
    const formatNumber = (n?: number | null) => {
        if (n === undefined || n === null || isNaN(n)) return '0';
        if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
        return n.toString();
    };

    const setOnboardedCookie = () => {
        document.cookie = 'cm_onboarded=true; path=/; max-age=31536000';
    };

    // ── Verify Channel ────────────────────────────────────
    const verifyChannel = async () => {
        if (!handle.trim()) return;
        setVerifying(true);
        setChannelError('');
        setChannelData(null);
        try {
            const api = authApi(getToken);
            const res = await api.post<{ success: boolean; data: ChannelData }>('/api/v1/onboarding/verify-channel', { handle });
            setChannelData(res.data.data); // Unwrap both the Axios envelope and our API { data: ... } envelope
        } catch (err: any) {
            setChannelError(err.response?.data?.error || err.message || 'Channel not found. Try your @handle.');
        } finally {
            setVerifying(false);
        }
    };

    // ── Complete Onboarding ───────────────────────────────
    const completeOnboarding = async (skipped = false) => {
        setSaving(true);
        try {
            const api = authApi(getToken);
            await api.post('/api/v1/onboarding/complete', {
                ...(channelData || {}),
                role,
                goal,
                hearAboutUs,
                skipped,
            });
            setOnboardedCookie();
            router.push('/dashboard');
        } catch {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-6 py-12">
            <div className="w-full max-w-lg">

                {/* Logo */}
                <div className="flex items-center justify-center gap-2.5 mb-10">
                    <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
                        <span className="text-white font-bold">◆</span>
                    </div>
                    <span className="font-bold text-xl">Clipmark</span>
                </div>

                <ProgressBar step={step} />

                {/* ── STEP 1: About You ──────────────────────── */}
                {step === 1 && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
                        <h1 className="text-2xl font-bold mb-2">Welcome! Tell us about yourself</h1>
                        <p className="text-zinc-400 text-sm mb-8">This helps us personalize your experience.</p>

                        {/* Role */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-zinc-300 mb-3">I am a...</label>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { value: 'creator', label: '🎬 YouTube Creator' },
                                    { value: 'marketer', label: '📈 Content Marketer' },
                                    { value: 'agency', label: '🏢 Agency / Team' },
                                    { value: 'other', label: '✨ Just Exploring' },
                                ].map(({ value, label }) => (
                                    <button
                                        key={value}
                                        onClick={() => setRole(value)}
                                        className={`
                      py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all
                      ${role === value
                                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                                : 'bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-zinc-500'}
                    `}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Goal */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-zinc-300 mb-3">I mainly want to...</label>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { value: 'timestamps', label: '⏱ Generate timestamps' },
                                    { value: 'transcripts', label: '📝 Get transcripts' },
                                    { value: 'seo', label: '🔍 Improve SEO' },
                                    { value: 'all', label: '🚀 All of the above' },
                                ].map(({ value, label }) => (
                                    <button
                                        key={value}
                                        onClick={() => setGoal(value)}
                                        className={`
                      py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all
                      ${goal === value
                                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                                : 'bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-zinc-500'}
                    `}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* How did you hear */}
                        <div className="mb-8">
                            <label className="block text-sm font-medium text-zinc-300 mb-3">How did you hear about us?</label>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { value: 'linkedin', label: '💼 LinkedIn' },
                                    { value: 'twitter', label: '🐦 Twitter/X' },
                                    { value: 'friend', label: '👥 Friend / Colleague' },
                                    { value: 'search', label: '🔍 Google Search' },
                                    { value: 'youtube', label: '📺 YouTube' },
                                    { value: 'other', label: '✨ Other' },
                                ].map(({ value, label }) => (
                                    <button
                                        key={value}
                                        onClick={() => setHearAboutUs(value)}
                                        className={`
                      py-3 px-4 rounded-xl border text-sm font-medium text-left transition-all
                      ${hearAboutUs === value
                                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                                : 'bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-zinc-500'}
                    `}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            onClick={() => setStep(2)}
                            disabled={!role || !goal}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-colors"
                        >
                            Continue →
                        </button>
                    </div>
                )}

                {/* ── STEP 2: YouTube Channel ─────────────────── */}
                {step === 2 && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
                        <h1 className="text-2xl font-bold mb-2">Do you have a YouTube channel?</h1>
                        <p className="text-zinc-400 text-sm mb-8">
                            Enter your channel handle and we'll fetch your stats. Completely optional.
                        </p>

                        {/* Input */}
                        {!channelData && (
                            <div className="space-y-3 mb-6">
                                <div className="flex gap-3">
                                    <div className="flex-1 flex items-center gap-2 bg-zinc-800 border border-zinc-700 focus-within:border-indigo-500 rounded-xl px-4 py-3 transition-colors">
                                        <span className="text-zinc-400 text-sm font-mono flex-shrink-0">@</span>
                                        <input
                                            type="text"
                                            value={handle}
                                            onChange={e => {
                                                setHandle(e.target.value);
                                                setChannelError('');
                                            }}
                                            onKeyDown={e => e.key === 'Enter' && verifyChannel()}
                                            placeholder="yourchannel"
                                            className="flex-1 bg-transparent text-white text-sm outline-none placeholder:text-zinc-500"
                                        />
                                    </div>
                                    <button
                                        onClick={verifyChannel}
                                        disabled={verifying || !handle.trim()}
                                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium px-5 rounded-xl transition-colors flex-shrink-0"
                                    >
                                        {verifying ? (
                                            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                            </svg>
                                        ) : 'Verify'}
                                    </button>
                                </div>
                                <p className="text-zinc-500 text-xs">
                                    e.g. @techburner · youtube.com/@techburner · We only read public data, never post.
                                </p>
                                {channelError && (
                                    <p className="text-red-400 text-sm">{channelError}</p>
                                )}
                            </div>
                        )}

                        {/* Channel Preview Card */}
                        {channelData && (
                            <div className="mb-6 space-y-4">
                                {/* Channel info */}
                                <div className="flex items-center gap-4 bg-zinc-800 border border-emerald-800/50 rounded-xl p-4">
                                    {channelData.youtubeThumbnailUrl && (
                                        <img
                                            src={channelData.youtubeThumbnailUrl}
                                            alt=""
                                            className="w-16 h-16 rounded-full border-2 border-emerald-500/30 flex-shrink-0"
                                        />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <p className="font-semibold text-white truncate">{channelData.youtubeChannelName}</p>
                                            <span className="text-emerald-400 text-xs flex-shrink-0">✓ Verified</span>
                                        </div>
                                        <p className="text-zinc-400 text-sm">{channelData.youtubeChannelHandle}</p>
                                    </div>
                                </div>

                                {/* Stats */}
                                <div className="grid grid-cols-3 gap-3">
                                    {[
                                        { label: 'Subscribers', value: formatNumber(channelData.youtubeSubscribers) },
                                        { label: 'Videos', value: formatNumber(channelData.youtubeVideoCount) },
                                        { label: 'Total Views', value: formatNumber(channelData.youtubeTotalViews) },
                                    ].map(({ label, value }) => (
                                        <div key={label} className="bg-zinc-800 rounded-xl p-3 text-center">
                                            <p className="text-xl font-bold text-white">{value}</p>
                                            <p className="text-xs text-zinc-400 mt-0.5">{label}</p>
                                        </div>
                                    ))}
                                </div>

                                {/* Wrong channel? */}
                                <button
                                    onClick={() => { setChannelData(null); setHandle(''); }}
                                    className="text-zinc-500 hover:text-zinc-300 text-xs transition-colors"
                                >
                                    ← Not your channel? Try again
                                </button>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="space-y-3">
                            <button
                                onClick={() => setStep(3)}
                                disabled={saving}
                                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-colors"
                            >
                                {channelData ? 'Looks good! Continue →' : 'Continue without YouTube →'}
                            </button>
                            {!channelData && (
                                <p className="text-center text-zinc-600 text-xs">
                                    You can always add this later from settings
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* ── STEP 3: All Set ─────────────────────────── */}
                {step === 3 && (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
                        <div className="text-6xl mb-5">🎉</div>
                        <h1 className="text-2xl font-bold mb-3">You're all set!</h1>

                        {channelData ? (
                            <p className="text-zinc-400 mb-8 leading-relaxed">
                                Welcome, <span className="text-white font-medium">{channelData.youtubeChannelName}</span>!
                                Your channel is connected. Let's start processing videos.
                            </p>
                        ) : (
                            <p className="text-zinc-400 mb-8 leading-relaxed">
                                Clipmark is ready to go. Paste any YouTube URL to get started.
                            </p>
                        )}

                        {/* Summary */}
                        <div className="bg-zinc-800 rounded-xl p-4 mb-8 text-left space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-zinc-400">Role</span>
                                <span className="text-white capitalize">{role}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-zinc-400">Main goal</span>
                                <span className="text-white capitalize">{goal}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-zinc-400">YouTube channel</span>
                                <span className={channelData ? 'text-emerald-400' : 'text-zinc-500'}>
                                    {channelData ? channelData.youtubeChannelHandle : 'Not connected'}
                                </span>
                            </div>
                        </div>

                        <button
                            onClick={() => completeOnboarding(false)}
                            disabled={saving}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-colors"
                        >
                            {saving ? 'Setting up...' : 'Go to Dashboard →'}
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
}
