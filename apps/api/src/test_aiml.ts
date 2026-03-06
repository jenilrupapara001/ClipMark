import OpenAI from 'openai';
import * as dotenv from 'dotenv';
dotenv.config();

const openai = new OpenAI({
    baseURL: 'https://api.aimlapi.com/v1',
    apiKey: process.env.AIMLAPI_KEY || process.env.OPENAI_API_KEY,
});

async function main() {
    console.log('Testing whisper-1 model...');
    try {
        const response = await openai.audio.transcriptions.create({
            file: require('fs').createReadStream('./package.json'), // Just sending a dummy file for the 404 test
            model: 'whisper-1',
            response_format: 'text',
        });
        console.log('Success!', response);
    } catch (e: any) {
        console.log('Error testing whisper-1:', e.status, e.message);
    }

    console.log('Testing openai/gpt-4o-mini-transcribe model...');
    try {
        const response2 = await openai.audio.transcriptions.create({
            file: require('fs').createReadStream('./package.json'),
            model: 'openai/gpt-4o-mini-transcribe',
            response_format: 'text',
        });
        console.log('Success!', response2);
    } catch (e: any) {
        console.log('Error testing openai/gpt-4o-mini-transcribe:', e.status, e.message);
    }
}

main();
