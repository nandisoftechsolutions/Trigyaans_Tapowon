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
    // Source type: 'upload' (local file) or 'url' (external)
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
    // Absolute path for external videos (used for embedding)
    // For uploaded files, this stays empty
    thumbnailUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    // Extracted or manually entered duration (e.g. "3:32")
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

/* Helper — detect provider & embed URL */
videoSchema.methods.getEmbedInfo = function () {
  const url = this.videoUrl;

  // YouTube
  const ytMatch = url.match(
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
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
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
    return {
      provider: 'file',
      id: null,
      embedUrl: url,
      watchUrl: url,
      thumbnail: this.thumbnailUrl,
      isExternal: false,
    };
  }

  return {
    provider: 'unknown',
    id: null,
    embedUrl: url,
    watchUrl: url,
    thumbnail: this.thumbnailUrl,
    isExternal: true,
  };
};

export default mongoose.model('Video', videoSchema);