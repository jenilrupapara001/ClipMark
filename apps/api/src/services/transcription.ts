import axios from 'axios';
import { logger } from '../utils/logger';
import { OpenAI } from 'openai';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function transcribeAudio(audioUrl: string): Promise<string> {
    const tempId = uuidv4();
    const tempPath = path.join('/tmp', `${tempId}.mp3`);

    try {
        logger.info(`Downloading audio for OpenAI transcription: ${audioUrl.split('?')[0]}`);

        // 1. Download file from Cloudinary
        const response = await axios({
            method: 'GET',
            url: audioUrl,
            responseType: 'stream',
            timeout: 60000,
        });

        const writer = fs.createWriteStream(tempPath);
        response.data.pipe(writer);

        await new Promise<void>((resolve, reject) => {
            writer.on('finish', () => resolve());
            writer.on('error', reject);
        });

        logger.info(`Audio downloaded to ${tempPath}. Starting OpenAI Whisper...`);

        // 2. Transcribe with OpenAI (with increased timeout and simple retry)
        let transcription;
        let retries = 2;
        while (retries >= 0) {
            try {
                transcription = await openai.audio.transcriptions.create(
                    {
                        file: fs.createReadStream(tempPath),
                        model: 'whisper-1',
                    },
                    { timeout: 600000 } // 10 minute timeout for large files
                );
                break;
            } catch (err: any) {
                // FALLBACK: If 429 (Quota Exceeded) and we have AIMLAPI key, try that
                if (err.status === 429 && process.env.AIMLAPI_KEY) {
                    logger.warn('OpenAI Whisper Quota exceeded (429). Falling back to AIMLAPI Whisper...');
                    const aimlClient = new OpenAI({
                        baseURL: 'https://api.aimlapi.com/v1',
                        apiKey: process.env.AIMLAPI_KEY,
                    });
                    transcription = await aimlClient.audio.transcriptions.create({
                        file: fs.createReadStream(tempPath),
                        model: 'whisper-1',
                    });
                    break;
                }

                if (retries === 0) throw err;
                logger.warn(`OpenAI Transcription attempt failed, retrying... (${err.message})`);
                retries--;
                await new Promise(r => setTimeout(r, 5000));
            }
        }

        // 3. Cleanup
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);

        logger.info(`OpenAI transcription completed.`);
        if (!transcription) throw new Error('Transcription failed: No result from OpenAI');
        return transcription.text;
    } catch (err: any) {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        const errorMessage = err.response?.data?.error?.message || err.message;
        logger.error(`Transcription failed: ${errorMessage}`);
        throw new Error(`Transcription failed: ${errorMessage}`);
    }
}
