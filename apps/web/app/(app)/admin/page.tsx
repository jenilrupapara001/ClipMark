'use client';
import { useEffect, useState, useCallback } from 'react';
import { useUser, useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';

// ── Types ──────────────────────────────────────────────
interface AdminUser {
    _id: string;
    name: string;
    email: string;
    plan: string;
    role: string;
    youtubeConnected: boolean;
    youtubeChannelName: string;
    youtubeChannelHandle: string;
    youtubeSubscribers: number;
    youtubeVideoCount: number;
    youtubeThumbnailUrl: string;
    youtubeChannelUrl: string;
    onboardingCompleted: boolean;
    onboardingSkipped: boolean;
    completedJobs: number;
    createdAt: string;
    lastActiveAt: string;
}

interface Stats {
    totalUsers: number;
    withChannel: number;
    withoutChannel: number;
    skippedOnboarding: number;
    proUsers: number;
    totalJobs: number;
    last7days: number;
    channelRate: number;
}

// ── Stat Card ──────────────────────────────────────────
function StatCard({ label, value, sub, color = 'text-white' }: {
    label: string; value: string | number; sub?: string; color?: string;
}) {
    return (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-xs font-medium uppercase tracking-wide mb-2">{label}</p>
            <p className={`text-3xl font-bold tabular-nums ${color}`}>{value}</p>
            {sub && <p className="text-zinc-500 text-xs mt-1">{sub}</p>}
        </div>
    );
}

// ── Subscriber Badge ───────────────────────────────────
function SubBadge({ n }: { n: number }) {
    const fmt = n >= 1000000 ? `${(n / 1000000).toFixed(1)}M`
        : n >= 1000 ? `${(n / 1000).toFixed(1)}K`
            : n.toString();
    const color = n >= 100000 ? 'bg-amber-900/50 text-amber-300'
        : n >= 10000 ? 'bg-indigo-900/50 text-indigo-300'
            : n >= 1000 ? 'bg-blue-900/50 text-blue-300'
                : 'bg-zinc-800 text-zinc-400';
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
            {fmt}
        </span>
    );
}

// ── Main Admin Page ────────────────────────────────────
export default function AdminPage() {
    const { user, isLoaded } = useUser();
    const { getToken } = useAuth();
    const router = useRouter();

    const [stats, setStats] = useState<Stats | null>(null);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

    // Filters
    const [search, setSearch] = useState('');
    const [filterYT, setFilterYT] = useState('');
    const [filterPlan, setFilterPlan] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterOnboarded, setFilterOnboarded] = useState('');
    const [minSubs, setMinSubs] = useState('');
    const [maxSubs, setMaxSubs] = useState('');
    const [sortBy, setSortBy] = useState('createdAt');
    const [sortOrder, setSortOrder] = useState('desc');
    const [page, setPage] = useState(1);

    const ADMIN_ID = process.env.NEXT_PUBLIC_ADMIN_CLERK_ID;

    // Auth guard
    useEffect(() => {
        if (isLoaded && user?.id !== ADMIN_ID) router.push('/dashboard');
    }, [isLoaded, user, router, ADMIN_ID]);

    // Fetch stats
    useEffect(() => {
        const api = authApi(getToken);
        api.get<{ success: boolean; data: Stats }>('/api/v1/admin/stats').then(res => setStats(res.data.data)).catch(() => { });
    }, [getToken]);

    // Fetch users
    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '20',
                sortBy,
                sortOrder,
                ...(search && { search }),
                ...(filterYT && { youtubeConnected: filterYT }),
                ...(filterPlan && { plan: filterPlan }),
                ...(filterRole && { role: filterRole }),
                ...(filterOnboarded && { onboardingCompleted: filterOnboarded }),
                ...(minSubs && { minSubscribers: minSubs }),
                ...(maxSubs && { maxSubscribers: maxSubs }),
            });
            const api = authApi(getToken);
            const res = await api.get<{ success: boolean; data: { users: AdminUser[]; total: number } }>(
                `/api/v1/admin/users?${params}`
            );
            setUsers(res.data.data.users || []);
            setTotal(res.data.data.total || 0);
        } finally {
            setLoading(false);
        }
    }, [page, search, filterYT, filterPlan, filterRole, filterOnboarded, minSubs, maxSubs, sortBy, sortOrder, getToken]);

    useEffect(() => { fetchUsers(); }, [fetchUsers]);

    const resetFilters = () => {
        setSearch(''); setFilterYT(''); setFilterPlan('');
        setFilterRole(''); setFilterOnboarded(''); setMinSubs(''); setMaxSubs('');
        setPage(1);
    };

    const exportCSV = () => {
        const headers = ['Name', 'Email', 'Plan', 'Role', 'YouTube', 'Channel', 'Subscribers', 'Videos', 'Onboarded', 'Jobs', 'Joined'];
        const rows = users.map(u => [
            u.name, u.email, u.plan, u.role || '',
            u.youtubeConnected ? 'Yes' : 'No',
            u.youtubeChannelHandle || '',
            u.youtubeSubscribers || 0,
            u.youtubeVideoCount || 0,
            u.onboardingCompleted ? 'Yes' : 'No',
            u.completedJobs,
            new Date(u.createdAt).toLocaleDateString(),
        ]);
        const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url;
        a.download = `clipmark-users-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    if (!isLoaded || user?.id !== ADMIN_ID) return null;

    return (
        <div className="min-h-screen bg-zinc-950 text-white">

            {/* Header */}
            <header className="border-b border-zinc-800 px-8 py-4 flex items-center justify-between sticky top-0 bg-zinc-950/95 backdrop-blur z-40">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                        <span className="font-bold text-sm">◆</span>
                    </div>
                    <span className="font-bold">Clipmark</span>
                    <span className="text-zinc-600">/</span>
                    <span className="text-zinc-400 text-sm">Admin Panel</span>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={exportCSV}
                        className="flex items-center gap-2 border border-zinc-700 hover:border-zinc-500 text-zinc-300 text-sm px-4 py-2 rounded-lg transition-colors"
                    >
                        ↓ Export CSV
                    </button>
                    <a href="/dashboard" className="text-zinc-400 hover:text-white text-sm transition-colors">
                        ← Dashboard
                    </a>
                </div>
            </header>

            <main className="px-8 py-8 max-w-screen-2xl mx-auto">

                {/* Stats Grid */}
                {stats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
                        <div className="col-span-2">
                            <StatCard label="Total Users" value={stats.totalUsers} sub={`+${stats.last7days} this week`} color="text-white" />
                        </div>
                        <div className="col-span-2">
                            <StatCard label="With YouTube" value={stats.withChannel} sub={`${stats.channelRate}% of users`} color="text-indigo-400" />
                        </div>
                        <div className="col-span-2">
                            <StatCard label="No Channel" value={stats.withoutChannel} sub="Potential creators" color="text-zinc-300" />
                        </div>
                        <div className="col-span-2">
                            <StatCard label="Videos Processed" value={stats.totalJobs} sub="All time" color="text-emerald-400" />
                        </div>
                    </div>
                )}

                {/* Filters */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
                    <div className="flex flex-wrap gap-3 mb-4">
                        {/* Search */}
                        <input
                            type="text"
                            value={search}
                            onChange={e => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search name, email, channel..."
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 w-72"
                        />

                        {/* YouTube filter */}
                        <select value={filterYT} onChange={e => { setFilterYT(e.target.value); setPage(1); }}
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                            <option value="">All (YouTube)</option>
                            <option value="true">✅ Has Channel</option>
                            <option value="false">❌ No Channel</option>
                        </select>

                        {/* Plan filter */}
                        <select value={filterPlan} onChange={e => { setFilterPlan(e.target.value); setPage(1); }}
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                            <option value="">All Plans</option>
                            <option value="free">Free</option>
                            <option value="pro">Pro</option>
                        </select>

                        {/* Role filter */}
                        <select value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(1); }}
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                            <option value="">All Roles</option>
                            <option value="creator">Creator</option>
                            <option value="marketer">Marketer</option>
                            <option value="agency">Agency</option>
                            <option value="other">Other</option>
                        </select>

                        {/* Onboarding filter */}
                        <select value={filterOnboarded} onChange={e => { setFilterOnboarded(e.target.value); setPage(1); }}
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                            <option value="">All (Onboarding)</option>
                            <option value="true">✅ Completed</option>
                            <option value="false">⏳ Not completed</option>
                        </select>

                        {/* Sort */}
                        <select value={`${sortBy}:${sortOrder}`}
                            onChange={e => {
                                const [by, order] = e.target.value.split(':');
                                setSortBy(by); setSortOrder(order);
                            }}
                            className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                            <option value="createdAt:desc">Newest first</option>
                            <option value="createdAt:asc">Oldest first</option>
                            <option value="youtubeSubscribers:desc">Most subscribers</option>
                            <option value="completedJobs:desc">Most active</option>
                        </select>

                        <button onClick={resetFilters}
                            className="text-zinc-400 hover:text-white text-sm px-3 py-2 transition-colors">
                            Reset
                        </button>
                    </div>

                    {/* Subscriber range */}
                    <div className="flex items-center gap-3 text-sm">
                        <span className="text-zinc-400">Subscribers:</span>
                        <input type="number" value={minSubs} onChange={e => setMinSubs(e.target.value)}
                            placeholder="Min" className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 w-24 text-white text-sm focus:outline-none focus:border-indigo-500" />
                        <span className="text-zinc-600">–</span>
                        <input type="number" value={maxSubs} onChange={e => setMaxSubs(e.target.value)}
                            placeholder="Max" className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 w-24 text-white text-sm focus:outline-none focus:border-indigo-500" />
                        <span className="text-zinc-500 ml-auto">{total} results</span>
                    </div>
                </div>

                {/* Users Table */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-zinc-800 text-zinc-400 text-xs uppercase tracking-wide">
                                    <th className="text-left px-5 py-3 font-medium">User</th>
                                    <th className="text-left px-4 py-3 font-medium">YouTube Channel</th>
                                    <th className="text-center px-4 py-3 font-medium">Subscribers</th>
                                    <th className="text-center px-4 py-3 font-medium">Videos</th>
                                    <th className="text-center px-4 py-3 font-medium">Jobs Run</th>
                                    <th className="text-center px-4 py-3 font-medium">Plan</th>
                                    <th className="text-center px-4 py-3 font-medium">Role</th>
                                    <th className="text-center px-4 py-3 font-medium">Onboarded</th>
                                    <th className="text-left px-4 py-3 font-medium">Joined</th>
                                    <th className="px-4 py-3" />
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 8 }).map((_, i) => (
                                        <tr key={i} className="border-b border-zinc-800/50">
                                            {Array.from({ length: 9 }).map((_, j) => (
                                                <td key={j} className="px-5 py-4">
                                                    <div className="h-4 bg-zinc-800 rounded animate-pulse" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan={10} className="text-center py-16 text-zinc-500">
                                            No users match your filters
                                        </td>
                                    </tr>
                                ) : (
                                    users.map(u => (
                                        <tr
                                            key={u._id}
                                            className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors cursor-pointer"
                                            onClick={() => setSelectedUser(u)}
                                        >
                                            {/* User */}
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-white">{u.name}</p>
                                                <p className="text-zinc-500 text-xs mt-0.5">{u.email}</p>
                                            </td>

                                            {/* YouTube */}
                                            <td className="px-4 py-4">
                                                {u.youtubeConnected ? (
                                                    <div className="flex items-center gap-2">
                                                        {u.youtubeThumbnailUrl && (
                                                            <img src={u.youtubeThumbnailUrl} className="w-7 h-7 rounded-full flex-shrink-0" alt="" />
                                                        )}
                                                        <div>
                                                            <p className="text-white text-xs font-medium truncate max-w-[140px]">{u.youtubeChannelName}</p>
                                                            <p className="text-zinc-500 text-xs">{u.youtubeChannelHandle}</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-zinc-600 text-xs">—</span>
                                                )}
                                            </td>

                                            {/* Subscribers */}
                                            <td className="px-4 py-4 text-center">
                                                {u.youtubeConnected
                                                    ? <SubBadge n={u.youtubeSubscribers} />
                                                    : <span className="text-zinc-600">—</span>}
                                            </td>

                                            {/* Videos */}
                                            <td className="px-4 py-4 text-center text-zinc-300">
                                                {u.youtubeConnected ? u.youtubeVideoCount : '—'}
                                            </td>

                                            {/* Jobs */}
                                            <td className="px-4 py-4 text-center">
                                                <span className={`font-medium ${u.completedJobs > 0 ? 'text-indigo-300' : 'text-zinc-600'}`}>
                                                    {u.completedJobs}
                                                </span>
                                            </td>

                                            {/* Plan */}
                                            <td className="px-4 py-4 text-center">
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.plan === 'pro' ? 'bg-amber-900/50 text-amber-300' : 'bg-zinc-800 text-zinc-400'
                                                    }`}>
                                                    {u.plan}
                                                </span>
                                            </td>

                                            {/* Role */}
                                            <td className="px-4 py-4 text-center">
                                                <span className="text-zinc-400 text-xs capitalize">{u.role || '—'}</span>
                                            </td>

                                            {/* Onboarded */}
                                            <td className="px-4 py-4 text-center">
                                                {u.onboardingCompleted
                                                    ? <span className="text-emerald-400 text-xs">✓ Done</span>
                                                    : <span className="text-zinc-600 text-xs">Pending</span>}
                                            </td>

                                            {/* Joined */}
                                            <td className="px-4 py-4 text-zinc-400 text-xs whitespace-nowrap">
                                                {new Date(u.createdAt).toLocaleDateString('en-IN', {
                                                    day: 'numeric', month: 'short', year: 'numeric'
                                                })}
                                            </td>

                                            {/* Actions */}
                                            <td className="px-4 py-4 text-right">
                                                {u.youtubeChannelUrl && (
                                                    <a
                                                        href={u.youtubeChannelUrl}
                                                        target="_blank"
                                                        onClick={e => e.stopPropagation()}
                                                        className="text-zinc-500 hover:text-indigo-400 text-xs transition-colors"
                                                    >
                                                        YT ↗
                                                    </a>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {total > 20 && (
                        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800">
                            <span className="text-zinc-400 text-sm">
                                Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-3 py-1.5 text-sm border border-zinc-700 rounded-lg text-zinc-300 disabled:opacity-40 hover:border-zinc-500 transition-colors"
                                >
                                    ← Prev
                                </button>
                                <button
                                    onClick={() => setPage(p => p + 1)}
                                    disabled={page * 20 >= total}
                                    className="px-3 py-1.5 text-sm border border-zinc-700 rounded-lg text-zinc-300 disabled:opacity-40 hover:border-zinc-500 transition-colors"
                                >
                                    Next →
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* ── User Detail Drawer ──────────────────────────── */}
            {selectedUser && (
                <div className="fixed inset-0 z-50 flex">
                    <div className="flex-1 bg-black/50" onClick={() => setSelectedUser(null)} />
                    <div className="w-[420px] bg-zinc-900 border-l border-zinc-800 overflow-y-auto">
                        <div className="sticky top-0 bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
                            <h2 className="font-bold text-lg">User Details</h2>
                            <button onClick={() => setSelectedUser(null)} className="text-zinc-400 hover:text-white text-xl">×</button>
                        </div>
                        <div className="p-6 space-y-6">

                            {/* Avatar + name */}
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-xl font-bold">
                                    {selectedUser.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="font-semibold text-white text-lg">{selectedUser.name}</p>
                                    <p className="text-zinc-400 text-sm">{selectedUser.email}</p>
                                </div>
                            </div>

                            {/* YouTube */}
                            {selectedUser.youtubeConnected && (
                                <div className="bg-zinc-800 rounded-xl p-4">
                                    <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide mb-3">YouTube Channel</p>
                                    <div className="flex items-center gap-3 mb-4">
                                        {selectedUser.youtubeThumbnailUrl && (
                                            <img src={selectedUser.youtubeThumbnailUrl} className="w-12 h-12 rounded-full" alt="" />
                                        )}
                                        <div>
                                            <p className="font-medium text-white">{selectedUser.youtubeChannelName}</p>
                                            <a href={selectedUser.youtubeChannelUrl} target="_blank"
                                                className="text-indigo-400 text-xs hover:underline">
                                                {selectedUser.youtubeChannelHandle} ↗
                                            </a>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-3 text-center">
                                        {[
                                            { label: 'Subscribers', value: selectedUser.youtubeSubscribers },
                                            { label: 'Videos', value: selectedUser.youtubeVideoCount },
                                        ].map(({ label, value }) => (
                                            <div key={label} className="bg-zinc-900 rounded-lg p-2.5">
                                                <p className="font-bold text-white">{value >= 1000 ? `${(value / 1000).toFixed(1)}K` : value}</p>
                                                <p className="text-zinc-400 text-xs">{label}</p>
                                            </div>
                                        ))}
                                        <div className="bg-zinc-900 rounded-lg p-2.5">
                                            <p className="font-bold text-indigo-300">{selectedUser.completedJobs}</p>
                                            <p className="text-zinc-400 text-xs">Jobs Run</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Profile info */}
                            <div className="space-y-3">
                                {[
                                    { label: 'Plan', value: selectedUser.plan },
                                    { label: 'Role', value: selectedUser.role || '—' },
                                    { label: 'Onboarding', value: selectedUser.onboardingCompleted ? '✅ Completed' : selectedUser.onboardingSkipped ? '⏭ Skipped' : '⏳ Pending' },
                                    { label: 'Joined', value: new Date(selectedUser.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) },
                                ].map(({ label, value }) => (
                                    <div key={label} className="flex items-center justify-between py-2 border-b border-zinc-800">
                                        <span className="text-zinc-400 text-sm">{label}</span>
                                        <span className="text-white text-sm capitalize">{value}</span>
                                    </div>
                                ))}
                            </div>

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
