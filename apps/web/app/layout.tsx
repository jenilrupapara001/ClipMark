import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { ClerkProvider } from '@clerk/nextjs';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'Clipmark — Free YouTube Timestamp & Chapter Generator',
    description: 'Generate YouTube timestamps, chapters, transcripts & SEO metadata in 10 seconds. 100% free, no AI guessing — pulled straight from YouTube native data. No credit card required. Seamlessly create searchable chapters for any video instantly.',
    keywords: 'youtube timestamp generator, youtube chapter generator, free youtube transcript, youtube timestamps free, youtube to chapters',
    openGraph: {
        title: 'Clipmark — Free YouTube Timestamp Generator',
        description: 'Get chapters, transcripts & SEO metadata from any YouTube video in 10 seconds. 100% free, forever.',
        url: 'https://clipmark.vercel.app',
        siteName: 'Clipmark',
        images: [{ url: 'https://clipmark.vercel.app/og-image.png', width: 1200, height: 630 }],
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Clipmark — Free YouTube Timestamp Generator',
        description: 'Timestamps in 10 seconds. No AI. No cost. Forever free.',
        images: ['https://clipmark.vercel.app/og-image.png'],
    },
    verification: {
        google: 'VvSXRnC8iZ9S3kTt_vC91Hn4KDpbZTkhXoj74yTq6cQ',
    },
    robots: { index: true, follow: true },
    alternates: { canonical: 'https://clipmark.vercel.app' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <ClerkProvider>
            <html lang="en" suppressHydrationWarning>
                <head>
                    <Script
                        strategy="afterInteractive"
                        src={`https://www.googletagmanager.com/gtag/js?id=G-5VK8F58L9N`}
                    />
                    <Script
                        id="google-analytics"
                        strategy="afterInteractive"
                        dangerouslySetInnerHTML={{
                            __html: `
                                window.dataLayer = window.dataLayer || [];
                                function gtag(){dataLayer.push(arguments);}
                                gtag('js', new Date());
                                gtag('config', 'G-5VK8F58L9N');
                            `,
                        }}
                    />
                </head>
                <body className={inter.className} suppressHydrationWarning>
                    {children}
                    <Analytics />
                </body>
            </html>
        </ClerkProvider>
    );
}
