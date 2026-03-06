import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <ClerkProvider>
            <html lang="en" suppressHydrationWarning>
                <body className={inter.className} suppressHydrationWarning>
                    {children}
                </body>
            </html>
        </ClerkProvider>
    );
}
