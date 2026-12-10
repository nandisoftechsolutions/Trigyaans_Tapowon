import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';

/* =========================================================
   CLOUDINARY — lazy-load so a missing package gives a clear error
   ========================================================= */

let cloudinary = null;

try {
  const mod = await import('cloudinary');
  cloudinary = mod.v2;
} catch (err) {
  console.error(
    '\n❌ FATAL: The "cloudinary" package is not installed.\n' +
      '   Run:  cd server && npm install cloudinary\n' +
      '   Then restart the server with "npm run dev".\n'
  );
  throw err;
}

/* =========================================================
   CLOUDINARY CONFIG
   ========================================================= */

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const CLOUDINARY_ENABLED = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (!CLOUDINARY_ENABLED) {
  console.warn(
    '[upload] Cloudinary is NOT configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in server/.env and restart.'
  );
} else {
  console.log(
    `[upload] Cloudinary ready → cloud="${process.env.CLOUDINARY_CLOUD_NAME}"`
  );
}

/* =========================================================
   MULTER — memory storage (buffers go straight to Cloudinary)
   ========================================================= */

const allowedVideoExts = ['.mp4', '.webm', '.ogg', '.mov'];
const allowedThumbExts = ['.jpg', '.jpeg', '.png', '.webp'];

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'video') {
    if (!allowedVideoExts.includes(ext)) {
      return cb(
        new Error(
          `Only ${allowedVideoExts.join(', ')} videos are allowed. Got: "${ext || '(none)'}".`
        ),
        false
      );
    }
  } else if (file.fieldname === 'thumbnail') {
    if (!allowedThumbExts.includes(ext)) {
      return cb(
        new Error(
          `Only ${allowedThumbExts.join(', ')} images are allowed for thumbnails. Got: "${ext || '(none)'}".`
        ),
        false
      );
    }
  } else {
    // Unknown field — reject explicitly instead of silently accepting
    return cb(new Error(`Unexpected file field: "${file.fieldname}".`), false);
  }
  cb(null, true);
}

export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB
  },
});

/* =========================================================
   UPLOAD HELPER — puts a buffer into Cloudinary, returns URL
   ========================================================= */

function uploadBufferToCloudinary(buffer, { folder, resourceType = 'auto', filename }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        public_id: filename
          ? filename.replace(/\.[^.]+$/, '') // Cloudinary adds the ext
          : undefined,
        // For videos: 'video' resource_type yields playable URLs.
        // For images: 'image' resource_type yields optimized URLs.
      },
      (error, result) => {
        if (error) {
          // Wrap with context so the global error handler gives a readable message
          const wrapped = new Error(
            `Cloudinary upload failed: ${error.message || 'unknown error'}`
          );
          wrapped.cause = error;
          wrapped.http_code = error.http_code;
          return reject(wrapped);
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export async function uploadToCloudinary(file, kind /* 'videos' | 'thumbnails' */) {
  if (!CLOUDINARY_ENABLED) {
    throw new Error(
      'Cloudinary is not configured. Check CLOUDINARY_* environment variables on the server.'
    );
  }
  if (!file || !file.buffer || !file.buffer.length) {
    throw new Error(
      `Empty file buffer for "${kind}". The upload may have been rejected by multer.`
    );
  }

  const resourceType = kind === 'videos' ? 'video' : 'image';
  const result = await uploadBufferToCloudinary(file.buffer, {
    folder: `trigyaans/${kind}`,
    resourceType,
    filename: file.originalname,
  });

  if (!result || !result.secure_url) {
    throw new Error(
      `Cloudinary returned no secure_url for "${kind}". Response: ${JSON.stringify(result)}`
    );
  }

  return result.secure_url;
}

/* =========================================================
   Backwards-compat export
   ========================================================= */

export const UPLOAD_PATHS = {
  videos: '/uploads/videos',
  thumbnails: '/uploads/thumbnails',
  cloudinaryEnabled: CLOUDINARY_ENABLED,
};