import ffmpeg from 'fluent-ffmpeg';
import path from 'node:path';
import fs from 'node:fs';

/**
 * Extract duration from a video file.
 * @param {string} filePath — absolute path to video
 * @returns {Promise<{ duration: string, seconds: number }>}
 */
export function extractVideoDuration(filePath) {
  return new Promise((resolve) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err || !metadata?.format?.duration) {
        resolve({ duration: '', seconds: 0 });
        return;
      }
      const totalSeconds = Math.floor(Number(metadata.format.duration));
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      resolve({
        duration: `${mins}:${String(secs).padStart(2, '0')}`,
        seconds: totalSeconds,
      });
    });
  });
}

/**
 * Extract a thumbnail frame from a video file.
 * @param {string} videoPath — absolute path to video
 * @param {string} outDir    — absolute folder to save thumbnail
 * @returns {Promise<string>} — relative web path or '' on failure
 */
export function extractVideoThumbnail(videoPath, outDir) {
  return new Promise((resolve) => {
    try {
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

      const baseName = path.basename(videoPath, path.extname(videoPath));
      const thumbName = `${baseName}.jpg`;
      const thumbPath = path.join(outDir, thumbName);

      ffmpeg(videoPath)
        .on('end', () => {
          resolve(`/uploads/thumbnails/${thumbName}`);
        })
        .on('error', (err) => {
          console.warn('[ffmpeg thumbnail] error:', err.message);
          resolve('');
        })
        .screenshots({
          timestamps: ['00:00:01.000'],
          filename: thumbName,
          folder: outDir,
          size: '640x?',
        });
    } catch (err) {
      console.warn('[ffmpeg thumbnail] exception:', err);
      resolve('');
    }
  });
}