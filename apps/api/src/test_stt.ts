import * as dotenv from 'dotenv';
dotenv.config();
import { transcribeAudio } from './services/transcription';

async function main() {
    try {
        console.log('Testing AIMLAPI STT...');
        const transcript = await transcribeAudio('https://audio-samples.github.io/samples/mp3/blizzard_primed/sample-0.mp3');
        console.log('Result:', transcript);
    } catch (err: any) {
        console.error('Test failed:', err.message);
    }
}

main();
