import { Router } from 'express';
import mongoose from 'mongoose';
import fs from 'node:fs';
import path from 'node:path';
import Video from '../models/Video.js';
import { UPLOAD_PATHS } from '../middleware/upload.js';

const router = Router();

/* =========================================================
   GET /api/videos/health — debug helper
   Returns the folder being served + how many files exist
   ========================================================= */
router.get('/health', (_req, res) => {
  const { videoDir, thumbDir, uploadRoot } = UPLOAD_PATHS;
  const listFiles = (dir) => {
    try {
      return fs.readdirSync(dir);
    } catch {
      return [];
    }
  };
  res.json({
    success: true,
    uploadRoot,
    videoDir,
    thumbDir,
    videoCount: listFiles(videoDir).length,
    thumbnailCount: listFiles(thumbDir).length,
    sampleVideos: listFiles(videoDir).slice(0, 5),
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