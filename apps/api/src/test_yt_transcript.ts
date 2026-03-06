import { YoutubeTranscript } from 'youtube-transcript';

async function test() {
    try {
        console.log('Fetching transcript...');
        const transcript = await YoutubeTranscript.fetchTranscript('N6TBNpZLn3c'); // User's recent video from logs
        console.log('Success! First 3 lines:', transcript.slice(0, 3));
    } catch (e) {
        console.error('Failed:', e);
    }
}
test();
