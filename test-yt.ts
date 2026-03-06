import { google } from 'googleapis';
import * as dotenv from 'dotenv';

dotenv.config({ path: './apps/api/.env' });

async function test() {
    const youtube = google.youtube({
        version: 'v3',
        auth: process.env.YOUTUBE_API_KEY,
    });

    const handle = 'Jenil Rupapara'; // User's name from screenshot might not have an exact handle match

    // 1. Search List
    console.log('Testing search for:', handle);
    const bySearch = await youtube.search.list({
        part: ['snippet'],
        q: handle,
        type: ['channel'],
        maxResults: 1,
    });

    const channelId = bySearch.data.items?.[0]?.id?.channelId;
    console.log('Found channelId:', channelId);

    // 2. Channels List by ID
    if (channelId) {
        const byId = await youtube.channels.list({
            part: ['snippet', 'statistics'],
            id: [channelId],
        });
        console.log(JSON.stringify(byId.data.items?.[0], null, 2));
    }
}

test().catch(console.error);
