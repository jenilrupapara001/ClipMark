import { Router, Response } from 'express';
import multer from 'multer';
import { cloudinary } from '../config/cloudinary';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

const router = Router();
const upload = multer({ dest: '/tmp/', limits: { fileSize: 500 * 1024 * 1024 } }); // 500MB

const ALLOWED_TYPES = [
    'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'audio/ogg', 'audio/webm',
    'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'
];

router.post('/', requireAuth, upload.single('file'), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.file) {
            logger.warn('Upload attempt with no file');
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        logger.info(`Uploading file: ${req.file.originalname} (${req.file.mimetype})`);

        if (!ALLOWED_TYPES.includes(req.file.mimetype)) {
            logger.warn(`Rejected invalid file type: ${req.file.mimetype}`);
            return res.status(400).json({ success: false, error: 'Invalid file type. Allowed: MP3, MP4, WAV, M4A, MOV, AVI' });
        }

        const isVideo = req.file.mimetype.startsWith('video/');

        const result = await cloudinary.uploader.upload(req.file.path, {
            resource_type: 'auto', // use auto for better compatibility
            folder: `clipmark/${isVideo ? 'video' : 'audio'}`,
            public_id: uuidv4(),
        });

        logger.info(`Successfully uploaded to Cloudinary: ${result.secure_url}`);

        res.json({
            success: true,
            data: {
                cloudinaryUrl: result.secure_url,
                format: result.format,
                duration: result.duration,
                size: result.bytes,
                filename: req.file.originalname,
                source: isVideo ? 'video_upload' : 'audio_upload',
            },
        });
    } catch (err: any) {
        logger.error(`Upload error: ${err.message}`);
        res.status(500).json({ success: false, error: err.message });
    }
});

export default router;
