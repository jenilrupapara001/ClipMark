import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'Clipmark  AI YouTube Timestamp Generator',
    description: 'Turn any YouTube video into AI-generated timestamps, chapters, and SEO descriptions in 60 seconds.',
    openGraph: {
        title: 'Clipmark  AI YouTube Timestamp Generator',
        description: 'Turn any YouTube video into navigable chapters in 60 seconds.',
        type: 'website',
    },
    verification: {
        google: 'VvSXRnC8iZ9S3kTt_vC91Hn4KDpbZTkhXoj74yTq6cQ',
    },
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
                </body>
            </html>
        </ClerkProvider>
    );
}
