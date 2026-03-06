import OpenAI from 'openai';
import { logger } from '../utils/logger';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export interface GeneratedResult {
    timestamps: Array<{
        time: string;
        timeSeconds: number;
        title: string;
        summary: string;
        keywords: string[];
    }>;
    seoDescription: {
        full: string;
        hashtags: string[];
        keywords: string[];
    };
}

export async function generateTimestampsAndSEO(
    transcript: string,
    videoTitle: string,
    videoDuration: number
): Promise<GeneratedResult> {
    logger.info('Generating timestamps with GPT-4o...');

    const prompt = `You are an expert YouTube content analyzer. Analyze this video transcript and generate structured chapters and SEO content.

VIDEO TITLE: "${videoTitle}"
VIDEO DURATION: ${Math.floor(videoDuration / 60)} minutes
TRANSCRIPT:
${transcript.slice(0, 12000)}

Generate a JSON response with this EXACT structure (no markdown, pure JSON):
{
  "timestamps": [
    {
      "time": "0:00",
      "timeSeconds": 0,
      "title": "Introduction",
      "summary": "Brief 1-2 sentence summary of this chapter",
      "keywords": ["keyword1", "keyword2", "keyword3"]
    }
  ],
  "seoDescription": {
    "full": "Full YouTube description (400-600 words, SEO optimized, includes chapters list, call to action)",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
    "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
  }
}

RULES:
- Generate 6-15 timestamps depending on video length
- First timestamp must always be 0:00
- Timestamps must be evenly distributed across the video duration
- Each chapter title must be clear, concise (3-7 words), engaging
- SEO description must naturally include the main keywords
- Hashtags must be relevant and commonly searched`;

    const generateWithProvider = async (client: OpenAI) => {
        return await client.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
            max_tokens: 3000,
            response_format: { type: 'json_object' },
        });
    };

    let response;
    try {
        response = await generateWithProvider(openai);
    } catch (err: any) {
        if (err.status === 429 && process.env.AIMLAPI_KEY) {
            logger.warn('OpenAI Quota exceeded (429). Falling back to AIMLAPI...');
            const aimlClient = new OpenAI({
                baseURL: 'https://api.aimlapi.com/v1',
                apiKey: process.env.AIMLAPI_KEY,
            });
            response = await generateWithProvider(aimlClient);
        } else {
            throw err;
        }
    }

    const raw = response.choices[0].message.content || '{}';
    const parsed = JSON.parse(raw);

    // Validate structure
    if (!parsed.timestamps || !Array.isArray(parsed.timestamps)) {
        throw new Error('Invalid GPT-4o response structure');
    }

    return parsed as GeneratedResult;
}
