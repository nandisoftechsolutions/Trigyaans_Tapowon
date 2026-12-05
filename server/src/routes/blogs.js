import { Router } from 'express';
import Blog from '../models/Blog.js';

const router = Router();

/* =========================================================
   GET /api/blogs — public list (published only)
   ?page=1&limit=10&category=...&tag=...
   ========================================================= */
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { status: 'published' };

    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    if (req.query.tag) {
      filter.tags = req.query.tag;
    }

    const [items, total] = await Promise.all([
      Blog.find(filter)
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-content')
        .lean(),
      Blog.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   GET /api/blogs/:slug — single published post by slug
   ========================================================= */
router.get('/:slug', async (req, res, next) => {
  try {
    const blog = await Blog.findOne({
      slug: req.params.slug,
      status: 'published',
    });

    if (!blog) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    // Increment views (fire and forget)
    Blog.updateOne({ _id: blog._id }, { $inc: { views: 1 } }).catch(() => {});

    res.json(blog);
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   GET /api/blogs/:slug/related — 3 related published posts
   ========================================================= */
router.get('/:slug/related', async (req, res, next) => {
  try {
    const blog = await Blog.findOne({ slug: req.params.slug }).lean();
    if (!blog) return res.status(404).json({ message: 'Post not found.' });

    const related = await Blog.find({
      _id: { $ne: blog._id },
      status: 'published',
      category: blog.category,
    })
      .sort({ publishedAt: -1 })
      .limit(3)
      .select('-content')
      .lean();

    res.json({ items: related });
  } catch (err) {
    next(err);
  }
});

export default router;