import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* -----------------------------------------------------------
   Upload root: <server>/uploads  (same folder index.js serves)
   This file lives at <server>/middleware/upload.js,
   so ../ = <server>/
   ----------------------------------------------------------- */
const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');
const videoDir = path.join(UPLOAD_ROOT, 'videos');
const thumbDir = path.join(UPLOAD_ROOT, 'thumbnails');

for (const dir of [videoDir, thumbDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

console.log(`📁 Multer upload root: ${UPLOAD_ROOT}`);

/* Storage config */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'video') cb(null, videoDir);
    else if (file.fieldname === 'thumbnail') cb(null, thumbDir);
    else cb(new Error('Unknown field'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

/* File filter */
function fileFilter(req, file, cb) {
  if (file.fieldname === 'video') {
    const allowed = ['.mp4', '.webm', '.ogg', '.mov'];
    if (!allowed.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(
        new Error('Only mp4, webm, ogg, mov videos are allowed.'),
        false
      );
    }
  } else if (file.fieldname === 'thumbnail') {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!allowed.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(
        new Error('Only jpg, png, webp images are allowed for thumbnails.'),
        false
      );
    }
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB
  },
});

export const UPLOAD_PATHS = {
  videos: '/uploads/videos',
  thumbnails: '/uploads/thumbnails',
  videoDir,
  thumbDir,
  uploadRoot: UPLOAD_ROOT,
};