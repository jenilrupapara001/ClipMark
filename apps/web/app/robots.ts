export default function robots() {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/dashboard', '/results', '/admin']
        },
        sitemap: 'https://clipmark.vercel.app/sitemap.xml',
    };
}
