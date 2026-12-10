import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    sourceType: {
      type: String,
      enum: ['upload', 'url'],
      default: 'url',
    },
    // For 'url' type: full URL. For 'upload' type: relative path like /uploads/videos/abc.mp4
    videoUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    thumbnailUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    duration: {
      type: String,
      default: '',
      trim: true,
      maxlength: 10,
    },
    authorName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    authorLocation: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

/* Helper — ensure local upload paths always start with /uploads */
function normalizeLocal(url) {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')) {
    return trimmed;
  }
  // Strip a leading "uploads/" if it's missing a slash, then ensure /uploads/ prefix
  const stripped = trimmed.replace(/^\/?uploads\/?/, '');
  return `/uploads/${stripped}`;
}

/* Helper — detect provider & embed URL */
videoSchema.methods.getEmbedInfo = function () {
  const rawUrl = this.videoUrl;

  // YouTube
  const ytMatch = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      provider: 'youtube',
      id: ytMatch[1],
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`,
      watchUrl: `https://www.youtube.com/watch?v=${ytMatch[1]}`,
      thumbnail:
        this.thumbnailUrl ||
        `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
      isExternal: true,
    };
  }

  // Vimeo
  const vimeoMatch = rawUrl.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return {
      provider: 'vimeo',
      id: vimeoMatch[1],
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
      watchUrl: `https://vimeo.com/${vimeoMatch[1]}`,
      thumbnail: this.thumbnailUrl,
      isExternal: true,
    };
  }

  // Local uploaded file
  if (this.sourceType === 'upload') {
    const localUrl = normalizeLocal(rawUrl);
    return {
      provider: 'file',
      id: null,
      embedUrl: localUrl,
      watchUrl: localUrl,
      thumbnail: this.thumbnailUrl ? normalizeLocal(this.thumbnailUrl) : '',
      isExternal: false,
    };
  }

  // Unknown external
  return {
    provider: 'unknown',
    id: null,
    embedUrl: rawUrl,
    watchUrl: rawUrl,
    thumbnail: this.thumbnailUrl,
    isExternal: true,
  };
};

export default mongoose.model('Video', videoSchema);