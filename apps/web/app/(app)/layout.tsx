import { UserButton } from '@clerk/nextjs';
import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
    const { userId } = await auth();
    if (!userId) redirect('/sign-in');

    const user = await currentUser();

    return (
        <div className="min-h-screen bg-zinc-950 text-white">
            {/* Top Navigation */}
            <header className="border-b border-zinc-800 px-6 py-3 flex items-center justify-between sticky top-0 bg-zinc-950/95 backdrop-blur z-50">
                <Link href="/dashboard" className="flex items-center gap-2">
                    <span className="text-xl font-bold text-indigo-400">◆</span>
                    <span className="font-bold">Clipmark</span>
                </Link>
                <div className="flex items-center gap-4">
                    {user?.firstName && (
                        <span className="text-zinc-400 text-sm hidden sm:block">
                            Hi, {user.firstName} 👋
                        </span>
                    )}
                    <Link href="/dashboard" className="text-zinc-400 hover:text-white text-sm transition-colors">Dashboard</Link>
                    <UserButton />
                </div>
            </header>
            <main>{children}</main>
        </div>
    );
}
