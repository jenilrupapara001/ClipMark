import axios from 'axios';

/**
 * Base axios instance  no auth interceptor here.
 * Use `makeAuthRequest` or `withToken` for authenticated calls.
 */
const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
});

/**
 * Create an authenticated axios instance using a Clerk token getter.
 * Improved to handle race conditions where getToken might initially return null.
 */
export function authApi(getToken: (() => Promise<string | null>) | null | undefined) {
    const instance = axios.create({
        baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
    });

    instance.interceptors.request.use(async (config) => {
        if (!getToken) return config;

        try {
            let token = await getToken();

            // If token is missing, wait a tiny bit and try once more before sending
            // This catches some edge cases where the session is still revalidating
            if (!token) {
                await new Promise(r => setTimeout(r, 500));
                token = await getToken();
            }

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (err) {
            console.error('Auth Interceptor Error:', err);
        }
        return config;
    });

    return instance;
}

export default api;

