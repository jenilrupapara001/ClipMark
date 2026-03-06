import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicRoute = createRouteMatcher([
    '/',
    '/sign-in(.*)',
    '/sign-up(.*)',
    '/pricing',
    '/api/webhook(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
    if (isPublicRoute(req)) {
        return;
    }

    const { userId } = await auth();

    // Protect non-public routes
    if (!userId) {
        await auth.protect();
        return;
    }

    // Skip onboarding checks for specific routes
    const path = req.nextUrl.pathname;
    if (path.startsWith('/onboarding') || path.startsWith('/admin') || path.startsWith('/api')) {
        return;
    }

    // Check onboarding cookie for app routes
    const onboarded = req.cookies.get('cm_onboarded')?.value;
    const isDashboard = path.startsWith('/dashboard') || path.startsWith('/results');

    if (!onboarded && isDashboard) {
        const url = new URL('/onboarding', req.url);
        return Response.redirect(url);
    }
});

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Always run for API routes
        '/(api|trpc)(.*)',
    ],
};
