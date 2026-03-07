export default function sitemap() {
    return [
        { url: 'https://clipmark.vercel.app', lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
        { url: 'https://clipmark.vercel.app/sign-in', lastModified: new Date(), priority: 0.5 },
        { url: 'https://clipmark.vercel.app/sign-up', lastModified: new Date(), priority: 0.8 },
    ];
}
