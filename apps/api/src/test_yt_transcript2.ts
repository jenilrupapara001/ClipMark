import { YoutubeTranscript } from 'youtube-transcript';

async function test() {
    try {
        console.log('Fetching transcript...');
        const transcript = await YoutubeTranscript.fetchTranscript('dQw4w9WgXcQ'); // Rick Astley
        console.log('Success! Length:', transcript.length);
        console.log('First line:', transcript[0]);
    } catch (e) {
        console.error('Failed:', e);
    }
}
test();
