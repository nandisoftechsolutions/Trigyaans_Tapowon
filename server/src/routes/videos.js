import { Router } from 'express';
import mongoose from 'mongoose';
import Video from '../models/Video.js';
import { UPLOAD_PATHS } from '../middleware/upload.js';

const router = Router();

/* =========================================================
   GET /api/videos/health — debug helper
   Reports which storage backend is active (Cloudinary)
   ========================================================= */
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    storage: UPLOAD_PATHS.cloudinaryEnabled ? 'cloudinary' : 'unconfigured',
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || null,
  });
});

/* =========================================================
   GET /api/videos — public list (published only)
   ========================================================= */
router.get('/', async (req, res, next) => {
  try {
    const videos = await Video.find({ isPublished: true })
      .sort({ order: 1, createdAt: -1 })
      .lean();

    const payload = videos.map((v) => {
      const doc = new Video(v);
      return { ...v, embed: doc.getEmbedInfo() };
    });

    res.json({ items: payload });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   GET /api/videos/:id — public single video
   ========================================================= */
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid video id.' });
    }

    const v = await Video.findOne({
      _id: req.params.id,
      isPublished: true,
    }).lean();

    if (!v) {
      return res.status(404).json({ message: 'Video not found.' });
    }

    const doc = new Video(v);
    res.json({ ...v, embed: doc.getEmbedInfo() });
  } catch (err) {
    next(err);
  }
});

export default router;