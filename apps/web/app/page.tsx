'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
    motion,
    useScroll,
    useSpring,
    useTransform,
    AnimatePresence,
    useInView as useFramerInView
} from 'framer-motion';
import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Show } from "@/components/Show";
import TextType from "@/components/TextType";

// ─── Scroll Progress Bar ───────────────────────────────────
function ScrollProgress() {
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 100,
        damping: 30,
        restDelta: 0.001
    });

    return (
        <motion.div
            className="fixed top-0 left-0 right-0 h-1 bg-red-600 origin-left z-[100]"
            style={{ scaleX }}
        />
    );
}

// ─── Starfield Background ──────────────────────────────────
function Starfield() {
    const { scrollY } = useScroll();
    const y1 = useTransform(scrollY, [0, 1000], [0, 200]);
    const y2 = useTransform(scrollY, [0, 1000], [0, -150]);

    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
            {/* Ambient Glows */}
            <motion.div
                style={{ y: y1 }}
                className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-red-500/5 rounded-full blur-[120px]"
            />
            <motion.div
                style={{ y: y2 }}
                className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-indigo-500/5 rounded-full blur-[120px]"
            />

            {/* Particles/Stars */}
            <div className="absolute inset-0 opacity-30">
                {[...Array(20)].map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0.2, scale: 1 }}
                        animate={{
                            opacity: [0.2, 0.5, 0.2],
                            scale: [1, 1.2, 1],
                        }}
                        transition={{
                            duration: 3 + Math.random() * 4,
                            repeat: Infinity,
                            delay: Math.random() * 5
                        }}
                        className="absolute bg-red-400 rounded-full"
                        style={{
                            width: Math.random() * 3 + 1 + 'px',
                            height: Math.random() * 3 + 1 + 'px',
                            top: Math.random() * 100 + '%',
                            left: Math.random() * 100 + '%',
                        }}
                    />
                ))}
            </div>
        </div>
    );
}

// ─── tiny animation hook ───────────────────────────────────
function useInView(threshold = 0.15) {
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useFramerInView(ref, { once: true, amount: threshold });
    return { ref, visible: isInView };
}

// ─── Animated counter ─────────────────────────────────────
function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
    const [n, setN] = useState(0);
    const { ref, visible } = useInView();
    useEffect(() => {
        if (!visible) return;
        let start = 0;
        const step = Math.ceil(to / 60);
        const t = setInterval(() => {
            start += step;
            if (start >= to) { setN(to); clearInterval(t); }
            else setN(start);
        }, 16);
        return () => clearInterval(t);
    }, [visible, to]);
    return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}

// ─── Terminal-style typing demo ───────────────────────────
const DEMO_LINES = [
    { delay: 0, type: 'input', text: 'youtube.com/watch?v=dQw4w9WgXcQ' },
    { delay: 800, type: 'status', text: '⚡ Fetching YouTube metadata...' },
    { delay: 1400, type: 'status', text: '📋 Parsing native captions...' },
    { delay: 2000, type: 'status', text: '🔍 Extracting chapters & tags...' },
    { delay: 2600, type: 'success', text: '✅ Done in 2.3s' },
    { delay: 3000, type: 'result', text: '0:00  Introduction' },
    { delay: 3200, type: 'result', text: '1:24  The Hook' },
    { delay: 3400, type: 'result', text: '3:47  Main Content' },
    { delay: 3600, type: 'result', text: '8:12  Key Insight' },
    { delay: 3800, type: 'result', text: '12:05  Conclusion & CTA' },
];

function TerminalDemo() {
    const [shown, setShown] = useState<number[]>([]);
    const { ref, visible } = useInView();

    useEffect(() => {
        if (!visible) return;
        DEMO_LINES.forEach((line, i) => {
            setTimeout(() => setShown((p: number[]) => [...p, i]), line.delay);
        });
    }, [visible]);

    const colorMap: Record<string, string> = {
        input: 'text-slate-900',
        status: 'text-slate-500',
        success: 'text-red-600',
        result: 'text-red-500',
    };

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="glass rounded-3xl overflow-hidden shadow-2xl shadow-red-500/10 text-left border-white/60"
        >
            {/* window chrome */}
            <div className="flex items-center gap-2 px-5 py-4 bg-white/40 border-b border-white/40">
                <span className="w-3 h-3 rounded-full bg-red-500 shadow-sm shadow-red-500/50" />
                <span className="w-3 h-3 rounded-full bg-slate-300" />
                <span className="w-3 h-3 rounded-full bg-slate-200" />
                <span className="ml-3 text-[10px] text-slate-500 font-bold uppercase tracking-widest font-mono">clipmark.exe sync</span>
            </div>
            <div className="p-6 font-mono text-sm space-y-2.5 min-h-[300px] backdrop-blur-md">
                <AnimatePresence>
                    {DEMO_LINES.map((line, i) => shown.includes(i) && (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className={`${colorMap[line.type]}`}
                        >
                            {line.type === 'input' && <span className="text-red-600 font-bold mr-2">❯</span>}
                            {line.text}
                            {i === shown[shown.length - 1] && shown.length < DEMO_LINES.length && (
                                <motion.span
                                    animate={{ opacity: [1, 0, 1] }}
                                    transition={{ duration: 0.8, repeat: Infinity }}
                                    className="ml-1 bg-red-600 w-1.5 h-4 inline-block align-middle"
                                />
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}

// ─── Feature card ─────────────────────────────────────────
function FeatureCard({ icon, title, desc, delay = 0 }: { icon: string; title: string; desc: string; delay?: number }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: delay / 1000 }}
            whileHover={{ y: -8, transition: { duration: 0.2 } }}
            className="group glass rounded-[2.5rem] p-8 hover:shadow-2xl hover:shadow-red-500/10 border-white/60"
        >
            <motion.div
                whileHover={{ rotate: 5, scale: 1.1 }}
                className="text-4xl mb-6 bg-red-50 w-16 h-16 flex items-center justify-center rounded-2xl shadow-inner"
            >
                {icon}
            </motion.div>
            <h3 className="font-black text-slate-900 mb-3 text-xl tracking-tight text-left uppercase">{title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed text-left font-medium">{desc}</p>
        </motion.div>
    );
}

// ─── How it works step ────────────────────────────────────
function Step({ num, title, desc, delay = 0 }: { num: string; title: string; desc: string; delay?: number }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: delay / 1000 }}
            className="flex gap-6"
        >
            <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center font-black text-lg shadow-xl shadow-red-600/30 transform rotate-3">
                {num}
            </div>
            <div>
                <h3 className="font-black text-slate-900 mb-1 text-left text-lg tracking-tight uppercase">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed text-left font-medium">{desc}</p>
            </div>
        </motion.div>
    );
}

// ─── Comparison row ────────────────────────────────────────
function CompareRow({ feature, them, us }: { feature: string; them: string | boolean; us: string | boolean }) {
    return (
        <tr className="border-b border-red-50 last:border-0 hover:bg-red-50/30 transition-colors">
            <td className="py-4 pr-6 text-sm text-slate-600 font-bold pl-8">{feature}</td>
            <td className="py-4 px-6 text-center text-sm font-medium">
                {typeof them === 'boolean'
                    ? (them ? <span className="text-emerald-500">✓</span> : <span className="text-rose-400 opacity-40">✗</span>)
                    : <span className="text-slate-400 italic">{them}</span>}
            </td>
            <td className="py-4 pl-6 text-center text-sm pr-8">
                {typeof us === 'boolean'
                    ? (us ? <span className="text-red-600 font-black text-xl">✓</span> : <span className="text-rose-500 font-black">✗</span>)
                    : <span className="text-red-600 font-black tracking-tighter text-lg">{us}</span>}
            </td>
        </tr>
    );
}

// ─── FAQ Item ─────────────────────────────────────────────
function FaqItem({ q, a }: { q: string; a: string }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="border-b border-white/20 last:border-0 overflow-hidden">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between py-6 text-left gap-4 group transition-all"
            >
                <span className="font-black text-slate-800 group-hover:text-red-600 transition-colors uppercase tracking-tight text-sm">{q}</span>
                <span className={`text-slate-400 text-2xl flex-shrink-0 transition-transform duration-500 ${open ? 'rotate-45 text-red-600' : ''}`}>+</span>
            </button>
            <div className={`transition-all duration-500 ease-in-out ${open ? 'max-h-64 pb-8 opacity-100' : 'max-h-0 opacity-0'}`}>
                <p className="text-slate-500 text-sm leading-relaxed font-medium bg-white/30 p-5 rounded-2xl border border-white/40">{a}</p>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════
export default function LandingPage() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const fn = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', fn);
        return () => window.removeEventListener('scroll', fn);
    }, []);

    return (
        <div className="min-h-screen bg-[#fffdfd] text-slate-900 antialiased overflow-x-hidden selection:bg-red-100 selection:text-red-700">
            <ScrollProgress />
            <Starfield />

            {/* ── subtle grid bg ────────────────────────────── */}
            <div className="absolute inset-0 pointer-events-none z-0"
                style={{
                    backgroundImage: `linear-gradient(rgba(239,68,68,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.02) 1px, transparent 1px)`,
                    backgroundSize: '100px 100px',
                }}
            />

            {/* ────────────────────────────────────────────────
                NAVBAR
            ──────────────────────────────────────────────── */}
            <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'py-3' : 'py-6'}`}>
                <div className="max-w-6xl mx-auto px-6">
                    <motion.div
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className={`flex items-center justify-between px-6 py-4 rounded-3xl transition-all duration-500 ${scrolled ? 'glass bg-white/60 shadow-xl shadow-red-500/5' : ''}`}
                    >
                        {/* Logo */}
                        <Link href="/" className="flex items-center gap-3 group cursor-pointer">
                            <motion.div
                                whileHover={{ rotate: 180 }}
                                className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center shadow-xl shadow-red-600/20 transition-transform"
                            >
                                <span className="text-white font-black text-lg">▶</span>
                            </motion.div>
                            <span className="font-black text-2xl tracking-tighter text-slate-900 uppercase">Clipmark</span>
                        </Link>

                        {/* Nav links */}
                        <nav className="hidden lg:flex items-center gap-9 text-xs font-black text-slate-500 tracking-widest uppercase">
                            {['features', 'how-it-works', 'compare', 'faq'].map(item => (
                                <Link
                                    key={item}
                                    href={`#${item}`}
                                    className="hover:text-red-600 transition-colors relative group"
                                >
                                    {item.replace(/-/g, ' ')}
                                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-red-600 transition-all group-hover:w-full" />
                                </Link>
                            ))}
                        </nav>

                        {/* CTA */}
                        <div className="flex items-center gap-4">
                            <Show when="signed-out">
                                <SignInButton mode="modal">
                                    <button className="text-xs font-black text-slate-500 hover:text-red-600 transition-colors hidden md:block uppercase tracking-widest">
                                        Log in
                                    </button>
                                </SignInButton>
                                <SignUpButton mode="modal">
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="bg-red-600 hover:bg-red-700 text-white text-xs font-black px-6 py-3.5 rounded-2xl transition-all shadow-xl shadow-red-600/20 uppercase tracking-widest"
                                    >
                                        Get Started
                                    </motion.button>
                                </SignUpButton>
                            </Show>
                            <Show when="signed-in">
                                <Link href="/dashboard" className="glass bg-white/80 hover:bg-white text-slate-900 text-xs font-black px-6 py-3.5 rounded-2xl transition-all active:scale-95 uppercase tracking-widest border-white/60">
                                    Dashboard
                                </Link>
                                <UserButton />
                            </Show>
                        </div>
                    </motion.div>
                </div>
            </header>

            {/* ────────────────────────────────────────────────
                HERO
            ──────────────────────────────────────────────── */}
            <section className="relative pt-44 pb-32 px-6 z-10">
                <div className="max-w-5xl mx-auto text-center">
                    {/* badge */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8 }}
                        className="flex justify-center mb-10"
                    >
                        <span className="inline-flex items-center gap-3 glass bg-white/60 border-white/80 rounded-full px-6 py-2 text-[10px] text-red-700 font-black shadow-lg shadow-red-500/5 uppercase tracking-[0.2em]">
                            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.8)]" />
                            100% Free · No AI delays · Native Data
                        </span>
                    </motion.div>

                    {/* headline */}
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="text-center text-6xl md:text-8xl font-black tracking-tight leading-[0.95] mb-8 text-slate-900 uppercase"
                    >
                        Every Timestamp <br />
                        <span className="relative inline-block text-red-600">
                            <TextType
                                text={["in 10 Seconds.", "with Native Speed.", "with Zero AI Lag."]}
                                typingSpeed={75}
                                pauseDuration={2000}
                                showCursor
                                cursorCharacter="|"
                                className="inline-block"
                            />
                            <motion.svg
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 0.3 }}
                                transition={{ duration: 1.5, delay: 1 }}
                                className="absolute -bottom-2 left-0 w-full"
                                height="12"
                                viewBox="0 0 400 12"
                                fill="none"
                                preserveAspectRatio="none"
                            >
                                <path d="M0 10 Q100 0 200 10 Q300 20 400 10" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" fill="none" />
                            </motion.svg>
                        </span>
                        <br />
                        <span className="text-slate-200 font-outline-2 transition-colors hover:text-slate-300">No AI Guessing.</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="text-center text-slate-500 text-xl md:text-2xl max-w-2xl mx-auto mb-14 leading-relaxed font-bold tracking-tight"
                    >
                        Paste any YouTube URL. Get perfectly formatted chapters, full transcript,
                        and SEO metadata <span className="text-red-600 underline decoration-red-200 underline-offset-4">pulled straight</span> from YouTube's native data.
                    </motion.p>

                    {/* CTA buttons */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-5 mb-12"
                    >
                        <Show when="signed-out">
                            <SignUpButton mode="modal">
                                <motion.button
                                    whileHover={{ scale: 1.05, y: -5 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="group relative flex items-center gap-3 bg-red-600 hover:bg-red-700 text-white font-black px-10 py-5 rounded-[2rem] text-xl transition-all shadow-2xl shadow-red-600/30 overflow-hidden uppercase tracking-tighter"
                                >
                                    <span className="relative z-10">Start Generating Free</span>
                                    <span className="text-2xl relative z-10 group-hover:translate-x-2 transition-transform">→</span>
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                                </motion.button>
                            </SignUpButton>
                        </Show>
                        <Show when="signed-in">
                            <Link
                                href="/dashboard"
                                className="group relative flex items-center gap-3 bg-red-600 hover:bg-red-700 text-white font-black px-10 py-5 rounded-[2rem] text-xl transition-all shadow-2xl shadow-red-600/30 hover:-translate-y-2 active:scale-95 overflow-hidden uppercase tracking-tighter"
                            >
                                <span className="relative z-10">Go to Dashboard</span>
                                <span className="text-2xl relative z-10 group-hover:translate-x-2 transition-transform">→</span>
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                            </Link>
                        </Show>
                        <motion.a
                            href="#how-it-works"
                            whileHover={{ scale: 1.05, y: -5 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-3 glass bg-white/40 border-2 border-white/60 hover:bg-white text-slate-800 font-black px-10 py-5 rounded-[2rem] text-xl transition-all active:scale-95 uppercase tracking-tighter"
                        >
                            See Workflow
                        </motion.a>
                    </motion.div>

                    {/* trust signals */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                        className="flex flex-wrap items-center justify-center gap-10 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]"
                    >
                        {['No credit card', 'Unlimited Videos', 'Free Forever'].map(text => (
                            <span key={text} className="flex items-center gap-2 drop-shadow-sm">
                                <span className="text-red-500 text-base">✓</span> {text}
                            </span>
                        ))}
                    </motion.div>
                </div>

                {/* ── Terminal Demo ─────────────────────────── */}
                <div className="max-w-4xl mx-auto mt-24 relative">
                    <div className="absolute -inset-4 bg-red-500/10 rounded-[3rem] blur-3xl opacity-50" />
                    <TerminalDemo />
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                STATS BAR
            ──────────────────────────────────────────────── */}
            <section className="relative z-10 py-16">
                <div className="max-w-6xl mx-auto px-6">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="glass bg-white/40 rounded-[3rem] border-white/60 p-12 grid grid-cols-2 lg:grid-cols-4 gap-12 text-center shadow-xl shadow-red-500/5"
                    >
                        {[
                            { label: 'Videos processed', to: 5800, suffix: '+' },
                            { label: 'Avg processing time', to: 10, suffix: 's' },
                            { label: 'Export formats', to: 3, suffix: '' },
                            { label: 'Cost per video', to: 0, prefix: '$', suffix: '  FREE' },
                        ].map(({ label, to, suffix, prefix = '' }, i) => (
                            <motion.div
                                key={label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="group"
                            >
                                <div className="text-5xl md:text-6xl font-black text-slate-900 tabular-nums mb-3 tracking-tighter group-hover:text-red-600 transition-colors">
                                    {prefix}<Counter to={to} suffix={suffix} />
                                </div>
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{label}</div>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                FEATURES
            ──────────────────────────────────────────────── */}
            <section id="features" className="py-32 px-6 relative z-10">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-20">
                        <motion.span
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            className="text-xs font-black text-red-600 tracking-[0.3em] uppercase mb-4 block"
                        >
                            Capabilities
                        </motion.span>
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            className="text-5xl md:text-7xl font-black text-slate-900 mb-6 tracking-tight uppercase leading-[0.9]"
                        >
                            Everything for <br /> modern creators
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            className="text-slate-500 font-bold max-w-xl mx-auto text-lg leading-relaxed"
                        >
                            Fast-tracking YouTube data analysis with surgical precision.
                        </motion.p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <FeatureCard delay={0} icon="⏱" title="Instant Seek" desc="Interactive timestamps for every segment. Click, seek, and watch instantly without the scrubbing grind." />
                        <FeatureCard delay={100} icon="📝" title="Native Scripts" desc="100% accurate transcripts pulled from YouTube's native captions. Zero AI transcription errors." />
                        <FeatureCard delay={200} icon="🔍" title="Deep Metadata" desc="Full video description, all tags, and SEO hashtags extracted in a single operation. Ready for copy-paste." />
                        <FeatureCard delay={300} icon="📊" title="Video Intel" desc="Live stats: Views, Likes, Comments, and Channel metrics. Real-time data from the official source." />
                        <FeatureCard delay={400} icon="📥" title="SRT / TXT / MD" desc="Export your ready-to-use content in SRT for editors, TXT for notes, or MD for Notion and blogs." />
                        <FeatureCard delay={500} icon="⚡" title="Native Speed" desc="No heavy transcription models. No compute delays. We fetch what's already there in milliseconds." />
                    </div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                HOW IT WORKS
            ──────────────────────────────────────────────── */}
            <section id="how-it-works" className="py-32 px-6 relative z-10">
                <div className="max-w-6xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="glass rounded-[4rem] border-white/60 p-12 md:p-20 shadow-2xl shadow-red-500/5 overflow-hidden relative"
                    >
                        <div className="absolute bottom-0 right-0 w-80 h-80 bg-red-100/30 rounded-full blur-3xl -mb-40 -mr-40" />

                        <div className="grid lg:grid-cols-2 gap-20 items-center relative z-10">
                            <div>
                                <span className="text-xs font-black text-red-600 tracking-[0.3em] uppercase mb-5 block">Workflow</span>
                                <h2 className="text-5xl font-black text-slate-900 mb-12 tracking-tighter uppercase leading-[0.9]">Clip to chapters <br /> in 3 steps.</h2>
                                <div className="space-y-12">
                                    <Step delay={0} num="1" title="Paste any URL" desc="Public YouTube links only. Our engine accepts standard, shortened, and mobile links instantly." />
                                    <Step delay={150} num="2" title="Source Fetching" desc="We interface with YouTube's Data API to retrieve metadata, native captions, and stats in seconds." />
                                    <Step delay={300} num="3" title="Sync & Export" desc="Seek through the video using timestamps, copy tags, or export the full transcript to your favorite tools." />
                                </div>
                            </div>

                            {/* mini result preview */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, rotateY: -10 }}
                                whileInView={{ opacity: 1, scale: 1.05, rotateY: 0 }}
                                transition={{ duration: 1 }}
                                className="glass bg-white/80 rounded-[3rem] border-white/80 overflow-hidden shadow-3xl shadow-red-500/10"
                            >
                                <div className="border-b border-white px-8 py-6 flex items-center justify-between bg-red-50/20">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                                        <span className="text-sm font-black text-slate-800 truncate max-w-[180px]">World Cup Finals 2026 🏏</span>
                                    </div>
                                    <span className="text-[10px] font-black bg-red-600 text-white px-3 py-1 rounded-full uppercase tracking-widest shadow-lg shadow-red-600/30">Sync Complete</span>
                                </div>
                                {/* fake tabs */}
                                <div className="flex border-b border-white text-[10px] font-black uppercase tracking-widest">
                                    {['Chapters', 'Transcript', 'Metadata', 'Stats'].map((t, i) => (
                                        <span key={t} className={`flex-1 text-center py-5 transition-all ${i === 0 ? 'text-red-600 bg-white/60 border-b-2 border-red-600 shadow-sm' : 'text-slate-400 hover:bg-white/40 cursor-pointer'}`}>{t}</span>
                                    ))}
                                </div>
                                {/* fake chapters */}
                                <div className="p-6 space-y-2">
                                    {[
                                        { t: '0:00', title: 'Opening Ceremony' },
                                        { t: '1:45', title: 'Coin Toss & lineups' },
                                        { t: '12:30', title: 'First Innings Highlights' },
                                        { t: '45:12', title: 'Key Highlights - Middle Overs' },
                                        { t: '1:20:05', title: 'The Winning Moment' },
                                    ].map(({ t, title }) => (
                                        <div key={t} className="flex items-center gap-4 px-4 py-3.5 rounded-[1.5rem] hover:glass hover:bg-white transition-all group">
                                            <code className="text-red-600 text-[10px] font-black bg-red-50 px-3 py-1 rounded-xl w-14 text-center flex-shrink-0 shadow-inner group-hover:scale-110 transition-transform">{t}</code>
                                            <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors uppercase tracking-tight">{title}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="px-6 pb-8">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="w-full bg-slate-900 hover:bg-black text-white text-[10px] font-black py-4 rounded-3xl transition-all shadow-xl shadow-slate-900/40 uppercase tracking-[0.2em]"
                                    >
                                        📋 Copy Metadata Bundle
                                    </motion.button>
                                </div>
                            </motion.div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                WHY NATIVE (NO AI)
            ──────────────────────────────────────────────── */}
            <section className="py-32 px-6 relative z-10">
                <div className="max-w-5xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, x: 40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        className="glass bg-slate-900/95 border-slate-700/50 rounded-[4rem] p-12 md:p-20 relative overflow-hidden shadow-3xl shadow-slate-900/60"
                    >
                        {/* red glow inside dark box */}
                        <div className="absolute top-0 left-0 w-64 h-64 bg-red-600/10 rounded-full blur-[100px] -ml-32 -mt-32" />

                        <div className="max-w-2xl relative z-10">
                            <span className="text-xs font-black text-red-500 tracking-[0.4em] uppercase mb-6 block">The Native Standard</span>
                            <h2 className="text-4xl md:text-6xl font-black text-white mb-8 tracking-tighter uppercase leading-[0.9]">
                                Stop paying for <br /> <span className="text-red-500 italic">AI guessing.</span>
                            </h2>
                            <p className="text-slate-300 text-xl leading-relaxed mb-8 font-bold">
                                Traditional tools download your audio, process it with expensive AI models, and charge you $29/mo for <span className="text-slate-100 hover:text-red-400 decoration-slate-600 cursor-default transition-colors">70% accuracy.</span>
                            </p>
                            <p className="text-slate-400 leading-relaxed mb-12 font-medium text-lg">
                                We direct-pipe into YouTube's official Data API. We retrieve the <span className="text-white font-black">actual captions</span> written by creators. No compute time, no audio processing, zero monthly cost. Just raw, native performance.
                            </p>

                            <div className="grid grid-cols-3 gap-6">
                                {[
                                    { icon: '🚫', label: 'No AI Invoices' },
                                    { icon: '🚫', label: 'No Transcription Lag' },
                                    { icon: '🚫', label: 'No Export Limits' },
                                ].map(({ icon, label }) => (
                                    <motion.div
                                        key={label}
                                        whileHover={{ y: -5, backgroundColor: "rgba(255,255,255,0.1)" }}
                                        className="bg-white/5 border border-white/10 rounded-[1.5rem] p-5 text-center backdrop-blur-md transition-colors"
                                    >
                                        <div className="text-3xl mb-2">{icon}</div>
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-tight">{label}</div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                COMPARE
            ──────────────────────────────────────────────── */}
            <section id="compare" className="py-32 px-6 relative z-10">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-16">
                        <span className="text-xs font-black text-red-600 tracking-[0.3em] uppercase mb-4 block">Benchmark</span>
                        <h2 className="text-5xl md:text-7xl font-black text-slate-900 mb-4 tracking-tighter uppercase leading-none">Clipmark vs <br /> AI Tools</h2>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        className="glass rounded-[3.5rem] border-white/80 overflow-hidden shadow-3xl shadow-red-500/5"
                    >
                        <table className="w-full">
                            <thead>
                                <tr className="bg-red-50/30 border-b border-red-100/50">
                                    <th className="py-8 pr-6 text-left text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] pl-10">Metric</th>
                                    <th className="py-8 px-6 text-center text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">AI Sorters ($29+)</th>
                                    <th className="py-8 pl-6 text-center text-[11px] font-black text-red-600 uppercase tracking-[0.3em] pr-10">
                                        Clipmark 🚀
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {[
                                    { f: 'Processing Time', them: '2 - 5 min', us: '< 10 sec' },
                                    { f: 'Data Accuracy', them: '~85% (AI)', us: '100% Native' },
                                    { f: 'Chapters Sync', them: true, us: true },
                                    { f: 'Metadata Extract', them: false, us: true },
                                    { f: 'Video Intel (Stats)', them: false, us: true },
                                    { f: 'Price per Year', them: '$348+', us: '$0 FREE' },
                                ].map(row => (
                                    <tr key={row.f} className="border-b border-red-50/50 last:border-0 hover:bg-slate-50/50 transition-colors">
                                        <td className="py-6 text-[14px] text-slate-800 font-black pl-10 uppercase tracking-tight">{row.f}</td>
                                        <td className="py-6 px-4 text-center text-sm font-bold text-slate-400">
                                            {typeof row.them === 'boolean'
                                                ? (row.them ? <span className="text-emerald-500 font-black">✓</span> : <span className="opacity-20">✗</span>)
                                                : <span>{row.them}</span>}
                                        </td>
                                        <td className="py-6 px-4 text-center pr-10">
                                            {typeof row.us === 'boolean'
                                                ? (row.us ? <span className="text-red-600 font-black text-2xl">✓</span> : <span className="text-red-500 font-black">✗</span>)
                                                : <span className="text-red-600 font-black text-lg tracking-tighter">{row.us}</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                FAQ
            ──────────────────────────────────────────────── */}
            <section id="faq" className="py-32 px-6 relative z-10">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-16">
                        <span className="text-xs font-black text-red-600 tracking-[0.3em] uppercase mb-4 block">Support</span>
                        <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase font-outline-2">Help Desk</h2>
                    </div>
                    <motion.div
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        className="glass rounded-[3rem] px-10 border-white/60 shadow-xl shadow-red-500/5"
                    >
                        <FaqItem q="Is it really free forever?" a="Yes. Because we use native YouTube data through their official API, we don't pay for heavy AI compute time. This allows us to keep the core experience 100% free with no processing limits." />
                        <FaqItem q="Why are timestamps 100% accurate?" a="We don't 'guess' chapters using AI. We retrieve the actual chapter data set by the creator in the video description. This is source-of-truth data, every single time." />
                        <FaqItem q="What if the video has no chapters?" a="We automatically fetch the full native transcript and group it into clean 10-second segments with interactive seek times, ensuring you still get full navigation control." />
                        <FaqItem q="Which formats can I export?" a="SRT (Subtitles), TXT (Clean text), and MD (Markdown for Notion/Docs). One click fetches the formatted file instantly." />
                        <FaqItem q="Does it support all videos?" a="Supports all public videos with captions enabled. Private, unlisted (without direct link), or restricted videos are not supported per YouTube's API policy." />
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                FINAL CTA
            ──────────────────────────────────────────────── */}
            <section className="py-32 px-6 relative z-10">
                <div className="max-w-5xl mx-auto text-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        className="relative"
                    >
                        <div className="relative bg-slate-900 rounded-[4rem] px-10 py-24 shadow-[0_50px_100px_-20px_rgba(220,38,38,0.2)] overflow-hidden">
                            {/* red glow corners */}
                            <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/20 rounded-full blur-[150px] -mr-48 -mt-48" />
                            <div className="absolute bottom-0 left-0 w-80 h-80 bg-red-600/10 rounded-full blur-[120px] -ml-40 -mb-40" />

                            <motion.div
                                animate={{ rotate: [0, 10, -10, 0] }}
                                transition={{ duration: 5, repeat: Infinity }}
                                className="text-6xl mb-10 inline-block"
                            >
                                ⏱
                            </motion.div>
                            <h2 className="text-5xl md:text-8xl font-black text-white mb-8 leading-[0.9] tracking-tighter uppercase font-outline-1">
                                High Speed <br /> <span className="text-red-600 uppercase">Native Sync.</span>
                            </h2>
                            <p className="text-slate-400 text-xl md:text-2xl font-bold mb-14 max-w-xl mx-auto leading-relaxed tracking-tight">
                                One link. Ten seconds. No AI guess-work. <br />
                                <span className="text-white">Start syncing your library for free.</span>
                            </p>

                            <SignUpButton mode="modal">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="group relative inline-flex items-center gap-4 bg-red-600 hover:bg-red-700 text-white font-black px-14 py-6 rounded-[2.5rem] text-2xl transition-all shadow-3xl shadow-red-600/40 uppercase tracking-tighter overflow-hidden"
                                >
                                    <span className="relative z-10">Get Access Now</span>
                                    <span className="text-4xl font-normal relative z-10 group-hover:translate-x-3 transition-transform">→</span>
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                                </motion.button>
                            </SignUpButton>

                            <div className="flex items-center justify-center gap-8 mt-12 text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">
                                <span className="text-red-500">Free Forever</span>
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                                <span>No Auth required</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ────────────────────────────────────────────────
                FOOTER
            ──────────────────────────────────────────────── */}
            <footer className="py-20 px-6 relative z-10">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12 pt-12 border-t border-red-50">
                    <Link href="/" className="flex items-center gap-4 group cursor-pointer">
                        <motion.div
                            whileHover={{ rotate: 90 }}
                            className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/10 transition-all"
                        >
                            <span className="text-white font-black text-lg">▶</span>
                        </motion.div>
                        <span className="font-black text-2xl tracking-tighter text-slate-900 uppercase">Clipmark</span>
                    </Link>

                    <div className="flex flex-col items-center gap-4">
                        <p className="text-slate-400 text-sm font-bold uppercase tracking-widest leading-none">
                            Engineered by{' '}
                            <a href="https://jenilrupapara.vercel.app" target="_blank" className="text-slate-900 hover:text-red-600 transition-colors border-b-2 border-red-100 hover:border-red-600 font-black">
                                Jenil Rupapara
                            </a>
                        </p>
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">High-Speed Native Extraction</span>
                    </div>

                    <div className="flex items-center gap-8 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <Link href="/sign-in" className="hover:text-red-600 transition-colors">Log in</Link>
                        <Link href="/sign-up" className="hover:text-red-600 transition-colors">Access</Link>
                        <a href="https://linkedin.com/in/jenilrupapara-fullstack-developer" target="_blank" className="hover:text-red-600 transition-colors">Connect</a>
                    </div>
                </div>
                <div className="max-w-6xl mx-auto mt-16 pt-10 border-t border-slate-50 text-center text-[9px] font-black text-slate-300 uppercase tracking-[0.8em]">
                    © 2026 Clipmark Systems. Zero-AI Architecture Enabled.
                </div>
            </footer>
        </div>
    );
}

