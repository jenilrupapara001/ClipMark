import { execSync } from 'child_process';
import { existsSync, unlinkSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { cloudinary } from '../config/cloudinary';
import { logger } from '../utils/logger';
import { fetchYouTubeMetadata } from './youtube';

export async function extractAudioFromYouTube(youtubeUrl: string): Promise<{
    cloudinaryUrl: string;
    title: string;
    duration: number;
    thumbnailUrl: string;
}> {
    const tempId = uuidv4();
    const tempPath = `/tmp/${tempId}.mp3`;

    try {
        logger.info(`Extracting audio from: ${youtubeUrl}`);

        // 1. Get Metadata (Primary source: YouTube Data API)
        const { title, duration, thumbnailUrl } = await fetchYouTubeMetadata(youtubeUrl);

        // 2. Extract audio using yt-dlp
        // Check if yt-dlp is installed
        try {
            execSync('yt-dlp --version');
        } catch (e) {
            throw new Error('yt-dlp is not installed on the server. Please install it with: brew install yt-dlp');
        }

        logger.info(`Starting yt-dlp extraction for ${title}...`);
        execSync(
            `yt-dlp -x --audio-format mp3 --audio-quality 128K ` +
            `--max-filesize 200m --output "${tempPath}" ` +
            `--no-playlist "${youtubeUrl}"`,
            { timeout: 300000 } // 5 min timeout
        );

        if (!existsSync(tempPath)) {
            throw new Error('Audio extraction failed  file not created');
        }

        // 3. Upload to Cloudinary
        logger.info(`Uploading extracted audio to Cloudinary...`);
        const uploadResult = await cloudinary.uploader.upload(tempPath, {
            resource_type: 'video',
            folder: 'clipmark/audio',
            public_id: tempId,
        });

        // Cleanup temp file
        unlinkSync(tempPath);

        return {
            cloudinaryUrl: uploadResult.secure_url,
            title,
            duration,
            thumbnailUrl,
        };
    } catch (err: any) {
        if (existsSync(tempPath)) unlinkSync(tempPath);
        const errorMessage = err.message || 'Unknown extraction error';
        logger.error(`Audio extraction process failed: ${errorMessage}`);
        throw new Error(`Audio extraction failed: ${errorMessage}`);
    }
}

