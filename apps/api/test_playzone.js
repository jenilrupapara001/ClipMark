const { YouTubeTranscriptApi } = require('@playzone/youtube-transcript/dist/api');

async function test() {
    try {
        console.log('Fetching transcript with @playzone/youtube-transcript...');
        const api = new YouTubeTranscriptApi();

        // Pass the array of languages to fallback on, e.g., 'en', then 'hi'
        const transcript = await api.fetch('N6TBNpZLn3c', ['en', 'hi']);

        console.log('Success! Length:', transcript.length);
        if (transcript.length > 0) {
            console.log('First 3 snippets:');
            console.dir(transcript.snippets.slice(0, 3));
        } else {
            console.log("No transcript data.");
        }
    } catch (e) {
        console.error('Failed:', e);
    }
}
test();
