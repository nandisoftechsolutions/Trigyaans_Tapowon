import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Admin from '../models/Admin.js';
import Booking from '../models/Booking.js';
import Video from '../models/Video.js';
import Blog, { slugify } from '../models/Blog.js';
import { upload, UPLOAD_PATHS } from '../middleware/upload.js';
import {
  extractVideoDuration,
  extractVideoThumbnail,
} from '../utils/videoMeta.js';
import { signToken, requireAdmin, requireRole } from '../middleware/auth.js';

const router = Router();

/* =========================================================
   LOGIN RATE LIMIT
   ========================================================= */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again in 15 minutes.' },
});

/* =========================================================
   POST /api/admin/login
   ========================================================= */
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res
        .status(400)
        .json({ message: 'Email and password are required.' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const ok = await admin.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signToken(admin);

    res.json({
      message: 'Login successful.',
      token,
      admin: admin.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   GET /api/admin/me
   ========================================================= */
router.get('/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin.toSafeJSON() });
});

/* =========================================================
   GET /api/admin/stats
   ========================================================= */
router.get('/stats', requireAdmin, async (req, res, next) => {
  try {
    const [
      totalBookings,
      pendingBookings,
      paidBookings,
      failedBookings,
      revenueAgg,
      last7Days,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ paymentStatus: 'pending' }),
      Booking.countDocuments({ paymentStatus: 'paid' }),
      Booking.countDocuments({ paymentStatus: 'failed' }),
      Booking.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amountPaid' } } },
      ]),
      Booking.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      totalBookings,
      pendingBookings,
      paidBookings,
      failedBookings,
      totalRevenuePaise: revenueAgg[0]?.total || 0,
      totalRevenueRupees: Math.round((revenueAgg[0]?.total || 0) / 100),
      last7Days,
    });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   GET /api/admin/bookings
   ========================================================= */
router.get('/bookings', requireAdmin, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.status && req.query.status !== 'all') {
      filter.paymentStatus = req.query.status;
    }

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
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
   GET /api/admin/bookings/:id
   ========================================================= */
router.get('/bookings/:id', requireAdmin, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).lean();
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    res.json(booking);
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   PATCH /api/admin/bookings/:id
   ========================================================= */
router.patch('/bookings/:id', requireAdmin, async (req, res, next) => {
  try {
    const { paymentStatus, message } = req.body || {};

    const update = {};
    if (paymentStatus) {
      if (!['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)) {
        return res.status(400).json({ message: 'Invalid status.' });
      }
      update.paymentStatus = paymentStatus;
    }
    if (typeof message === 'string') {
      update.message = message.slice(0, 1000);
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true }
    );
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    res.json({ message: 'Booking updated.', booking });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   DELETE /api/admin/bookings/:id
   ========================================================= */
router.delete('/bookings/:id', requireAdmin, async (req, res, next) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    res.json({ message: 'Booking deleted.' });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   VIDEOS — ADMIN CRUD (WITH MULTER SUPPORT)
   ========================================================= */

/* GET /api/admin/videos — list all (including drafts) */
router.get('/videos', requireAdmin, async (req, res, next) => {
  try {
    const videos = await Video.find()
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

/* GET /api/admin/videos/:id — single video */
router.get('/videos/:id', requireAdmin, async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id).lean();
    if (!video) return res.status(404).json({ message: 'Video not found.' });

    const doc = new Video(video);
    res.json({ ...video, embed: doc.getEmbedInfo() });
  } catch (err) {
    next(err);
  }
});

/* POST /api/admin/videos — create (multipart OR JSON) */
router.post(
  '/videos',
  requireAdmin,
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const {
        title,
        description = '',
        videoUrl = '',
        thumbnailUrl = '',
        duration = '',
        authorName = '',
        authorLocation = '',
        order = 0,
        isPublished = 'true',
      } = req.body || {};

      if (!title || typeof title !== 'string' || title.trim().length < 2) {
        return res.status(400).json({ message: 'Title is required.' });
      }

      const uploadedVideo = req.files?.video?.[0];
      const uploadedThumbnail = req.files?.thumbnail?.[0];

      let finalSourceType;
      let finalVideoUrl;
      let finalThumbnailUrl = (thumbnailUrl || '').trim();
      let finalDuration = (duration || '').trim();

      if (uploadedVideo) {
        finalSourceType = 'upload';
        finalVideoUrl = `${UPLOAD_PATHS.videos}/${uploadedVideo.filename}`;

        if (!finalDuration) {
          const meta = await extractVideoDuration(uploadedVideo.path);
          finalDuration = meta.duration;
        }

        if (!finalThumbnailUrl) {
          const generated = await extractVideoThumbnail(
            uploadedVideo.path,
            UPLOAD_PATHS.thumbDir
          );
          finalThumbnailUrl = generated || '';
        }

        if (uploadedThumbnail) {
          finalThumbnailUrl = `${UPLOAD_PATHS.thumbnails}/${uploadedThumbnail.filename}`;
        }
      } else {
        if (!videoUrl || typeof videoUrl !== 'string' || !videoUrl.trim()) {
          return res.status(400).json({
            message: 'Either upload a file or provide a video URL.',
          });
        }

        try {
          new URL(videoUrl.trim());
        } catch {
          return res.status(400).json({ message: 'Invalid video URL.' });
        }

        finalSourceType = 'url';
        finalVideoUrl = videoUrl.trim();

        if (uploadedThumbnail) {
          finalThumbnailUrl = `${UPLOAD_PATHS.thumbnails}/${uploadedThumbnail.filename}`;
        }
      }

      const video = await Video.create({
        title: title.trim(),
        description: description.trim(),
        sourceType: finalSourceType,
        videoUrl: finalVideoUrl,
        thumbnailUrl: finalThumbnailUrl,
        duration: finalDuration,
        authorName: authorName.trim(),
        authorLocation: authorLocation.trim(),
        order: Number(order) || 0,
        isPublished:
          isPublished === 'true' || isPublished === true || isPublished === '1',
      });

      const doc = new Video(video.toObject());
      res.status(201).json({
        message: 'Video created.',
        video: { ...video.toObject(), embed: doc.getEmbedInfo() },
      });
    } catch (err) {
      next(err);
    }
  }
);

/* PATCH /api/admin/videos/:id — update (multipart OR JSON) */
router.patch(
  '/videos/:id',
  requireAdmin,
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const existing = await Video.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: 'Video not found.' });
      }

      const updates = {};
      const {
        title,
        description,
        videoUrl,
        thumbnailUrl,
        duration,
        authorName,
        authorLocation,
        order,
        isPublished,
      } = req.body || {};

      if (typeof title === 'string' && title.trim().length >= 2) {
        updates.title = title.trim();
      }
      if (typeof description === 'string') {
        updates.description = description.trim();
      }
      if (typeof duration === 'string') {
        updates.duration = duration.trim();
      }
      if (typeof authorName === 'string') {
        updates.authorName = authorName.trim();
      }
      if (typeof authorLocation === 'string') {
        updates.authorLocation = authorLocation.trim();
      }
      if (typeof order === 'number' || typeof order === 'string') {
        updates.order = Number(order) || 0;
      }
      if (typeof isPublished === 'boolean') {
        updates.isPublished = isPublished;
      } else if (typeof isPublished === 'string') {
        updates.isPublished = isPublished === 'true' || isPublished === '1';
      }

      const uploadedVideo = req.files?.video?.[0];
      const uploadedThumbnail = req.files?.thumbnail?.[0];

      if (uploadedVideo) {
        updates.sourceType = 'upload';
        updates.videoUrl = `${UPLOAD_PATHS.videos}/${uploadedVideo.filename}`;

        if (!updates.duration) {
          const meta = await extractVideoDuration(uploadedVideo.path);
          if (meta.duration) updates.duration = meta.duration;
        }
      } else if (typeof videoUrl === 'string' && videoUrl.trim()) {
        try {
          new URL(videoUrl.trim());
          updates.videoUrl = videoUrl.trim();
          updates.sourceType = 'url';
        } catch {
          return res.status(400).json({ message: 'Invalid video URL.' });
        }
      }

      if (uploadedThumbnail) {
        updates.thumbnailUrl = `${UPLOAD_PATHS.thumbnails}/${uploadedThumbnail.filename}`;
      } else if (typeof thumbnailUrl === 'string') {
        updates.thumbnailUrl = thumbnailUrl.trim();
      }

      const video = await Video.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { new: true, runValidators: true }
      );

      const doc = new Video(video.toObject());
      res.json({
        message: 'Video updated.',
        video: { ...video.toObject(), embed: doc.getEmbedInfo() },
      });
    } catch (err) {
      next(err);
    }
  }
);

/* DELETE /api/admin/videos/:id */
router.delete('/videos/:id', requireAdmin, async (req, res, next) => {
  try {
    const video = await Video.findByIdAndDelete(req.params.id);
    if (!video) return res.status(404).json({ message: 'Video not found.' });
    res.json({ message: 'Video deleted.' });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   BLOGS — ADMIN CRUD
   ========================================================= */

/* GET /api/admin/blogs — list all */
router.get('/blogs', requireAdmin, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { excerpt: { $regex: q, $options: 'i' } },
      ];
    }

    const blogs = await Blog.find(filter)
      .sort({ createdAt: -1 })
      .select('-content')
      .lean();

    res.json({ items: blogs });
  } catch (err) {
    next(err);
  }
});

/* GET /api/admin/blogs/:id */
router.get('/blogs/:id', requireAdmin, async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id).lean();
    if (!blog) return res.status(404).json({ message: 'Blog not found.' });
    res.json(blog);
  } catch (err) {
    next(err);
  }
});

/* POST /api/admin/blogs */
router.post('/blogs', requireAdmin, async (req, res, next) => {
  try {
    const {
      title,
      slug,
      excerpt = '',
      content,
      coverImage = '',
      category = 'general',
      tags = [],
      author = 'Trigyaans Tapowon',
      status = 'draft',
    } = req.body || {};

    if (!title || title.trim().length < 3) {
      return res
        .status(400)
        .json({ message: 'Title is required (min 3 characters).' });
    }
    if (!content || content.trim().length < 20) {
      return res
        .status(400)
        .json({ message: 'Content is required (min 20 characters).' });
    }

    let finalSlug = (slug || slugify(title)).trim().toLowerCase();
    if (!finalSlug) {
      return res.status(400).json({ message: 'Invalid slug.' });
    }

    let suffix = 1;
    let existing = await Blog.findOne({ slug: finalSlug });
    while (existing) {
      finalSlug = `${slugify(title)}-${suffix++}`;
      existing = await Blog.findOne({ slug: finalSlug });
    }

    const blog = await Blog.create({
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim(),
      content: content.trim(),
      coverImage: coverImage.trim(),
      category,
      tags: Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 20)
        : [],
      author: author.trim() || 'Trigyaans Tapowon',
      status: status === 'published' ? 'published' : 'draft',
      publishedAt: status === 'published' ? new Date() : null,
    });

    res.status(201).json({ message: 'Blog created.', blog });
  } catch (err) {
    next(err);
  }
});

/* PATCH /api/admin/blogs/:id */
router.patch('/blogs/:id', requireAdmin, async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog not found.' });

    const {
      title,
      slug,
      excerpt,
      content,
      coverImage,
      category,
      tags,
      author,
      status,
    } = req.body || {};

    if (typeof title === 'string' && title.trim().length >= 3) {
      blog.title = title.trim();
    }
    if (typeof slug === 'string' && slug.trim()) {
      const newSlug = slug.trim().toLowerCase();
      if (newSlug !== blog.slug) {
        const exists = await Blog.findOne({
          slug: newSlug,
          _id: { $ne: blog._id },
        });
        if (exists) {
          return res.status(409).json({ message: 'Slug already in use.' });
        }
        blog.slug = newSlug;
      }
    }
    if (typeof excerpt === 'string') blog.excerpt = excerpt.trim();
    if (typeof content === 'string' && content.trim().length >= 20) {
      blog.content = content.trim();
    }
    if (typeof coverImage === 'string') blog.coverImage = coverImage.trim();
    if (typeof category === 'string') blog.category = category;
    if (Array.isArray(tags)) {
      blog.tags = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 20);
    }
    if (typeof author === 'string') blog.author = author.trim();
    if (typeof status === 'string' && ['draft', 'published'].includes(status)) {
      if (status === 'published' && !blog.publishedAt) {
        blog.publishedAt = new Date();
      }
      blog.status = status;
    }

    await blog.save();
    res.json({ message: 'Blog updated.', blog });
  } catch (err) {
    next(err);
  }
});

/* DELETE /api/admin/blogs/:id */
router.delete('/blogs/:id', requireAdmin, async (req, res, next) => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog not found.' });
    res.json({ message: 'Blog deleted.' });
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   ADMIN USERS — SUPERADMIN ONLY
   ========================================================= */

/* GET /api/admin/users — list all admins */
router.get(
  '/users',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      const admins = await Admin.find()
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .lean();

      res.json({ items: admins });
    } catch (err) {
      next(err);
    }
  }
);

/* GET /api/admin/users/:id — single admin */
router.get(
  '/users/:id',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      const admin = await Admin.findById(req.params.id)
        .select('-passwordHash')
        .lean();
      if (!admin) {
        return res.status(404).json({ message: 'Admin not found.' });
      }
      res.json(admin);
    } catch (err) {
      next(err);
    }
  }
);

/* POST /api/admin/users — create new admin */
router.post(
  '/users',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      const { name, email, password, role = 'admin' } = req.body || {};

      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({ message: 'Please enter a valid name.' });
      }
      const emailOk =
        typeof email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
        email.length <= 120;
      if (!emailOk) {
        return res
          .status(400)
          .json({ message: 'Please enter a valid email address.' });
      }
      if (!password || typeof password !== 'string' || password.length < 8) {
        return res
          .status(400)
          .json({ message: 'Password must be at least 8 characters.' });
      }
      if (!['admin', 'superadmin'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role.' });
      }

      const exists = await Admin.findOne({ email: email.toLowerCase().trim() });
      if (exists) {
        return res
          .status(409)
          .json({ message: 'An admin with this email already exists.' });
      }

      const newAdmin = await Admin.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash: password, // hashed by pre-save hook
        role,
        isActive: true,
        createdBy: req.admin._id,
      });

      res.status(201).json({
        message: 'Admin created successfully.',
        admin: newAdmin.toSafeJSON(),
      });
    } catch (err) {
      next(err);
    }
  }
);

/* PATCH /api/admin/users/:id — update admin */
router.patch(
  '/users/:id',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      const admin = await Admin.findById(req.params.id);
      if (!admin) {
        return res.status(404).json({ message: 'Admin not found.' });
      }

      const isSelf = req.params.id === String(req.admin._id);

      /* Prevent self-demotion */
      if (isSelf && req.body.role === 'admin') {
        return res.status(400).json({
          message: 'You cannot change your own role. Ask another superadmin.',
        });
      }

      /* Prevent self-deactivation */
      if (isSelf && req.body.isActive === false) {
        return res.status(400).json({
          message: 'You cannot deactivate your own account.',
        });
      }

      const { name, email, password, role, isActive } = req.body || {};

      if (typeof name === 'string' && name.trim().length >= 2) {
        admin.name = name.trim();
      }

      if (
        typeof email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
        email.toLowerCase().trim() !== admin.email
      ) {
        const exists = await Admin.findOne({
          email: email.toLowerCase().trim(),
          _id: { $ne: admin._id },
        });
        if (exists) {
          return res
            .status(409)
            .json({ message: 'An admin with this email already exists.' });
        }
        admin.email = email.toLowerCase().trim();
      }

      if (typeof password === 'string' && password.length >= 8) {
        admin.passwordHash = password; // re-hashed by pre-save hook
      } else if (password && password.length > 0) {
        return res
          .status(400)
          .json({ message: 'Password must be at least 8 characters.' });
      }

      if (typeof role === 'string' && ['admin', 'superadmin'].includes(role)) {
        admin.role = role;
      }

      if (typeof isActive === 'boolean') {
        admin.isActive = isActive;
      }

      await admin.save();

      res.json({
        message: 'Admin updated successfully.',
        admin: admin.toSafeJSON(),
      });
    } catch (err) {
      next(err);
    }
  }
);

/* DELETE /api/admin/users/:id — delete admin */
router.delete(
  '/users/:id',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      if (req.params.id === String(req.admin._id)) {
        return res.status(400).json({
          message: 'You cannot delete your own account.',
        });
      }

      const admin = await Admin.findByIdAndDelete(req.params.id);
      if (!admin) {
        return res.status(404).json({ message: 'Admin not found.' });
      }

      res.json({ message: 'Admin deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

/* POST /api/admin/users/:id/reset-password */
router.post(
  '/users/:id/reset-password',
  requireAdmin,
  requireRole('superadmin'),
  async (req, res, next) => {
    try {
      const admin = await Admin.findById(req.params.id);
      if (!admin) {
        return res.status(404).json({ message: 'Admin not found.' });
      }

      const { newPassword } = req.body || {};
      if (
        !newPassword ||
        typeof newPassword !== 'string' ||
        newPassword.length < 8
      ) {
        return res
          .status(400)
          .json({ message: 'Password must be at least 8 characters.' });
      }

      admin.passwordHash = newPassword;
      await admin.save();

      res.json({ message: 'Password reset successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;