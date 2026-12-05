import mongoose from 'mongoose';

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      maxlength: 220,
    },
    excerpt: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50000,
    },
    coverImage: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      default: 'general',
      enum: ['general', 'practice', 'stories', 'insights', 'wellness'],
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    author: {
      type: String,
      default: 'Trigyaans Tapowon',
      trim: true,
      maxlength: 80,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    readTimeMinutes: {
      type: Number,
      default: 3,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

/* Auto-generate slug from title if not provided */
blogSchema.pre('validate', function (next) {
  if (!this.slug && this.title) {
    this.slug = slugify(this.title);
  }
  // Auto-set publishedAt on first publish
  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  // Auto-compute read time from content
  if (this.content && (!this.readTimeMinutes || this.isModified('content'))) {
    const wordCount = this.content.trim().split(/\s+/).length;
    this.readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
  }
  next();
});

/* Helper: URL-safe slug */
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
}

export { slugify };

export default mongoose.model('Blog', blogSchema);