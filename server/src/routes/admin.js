import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Admin from '../models/Admin.js';
import Booking from '../models/Booking.js';
import {
  signToken,
  requireAdmin,
} from '../middleware/auth.js';

const router = Router();

/* ---------- Login rate limit (5 attempts / 15 min) ---------- */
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
   GET /api/admin/stats — dashboard counts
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
   GET /api/admin/bookings — paginated + filterable
   ?page=1&limit=20&status=paid&search=...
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
   GET /api/admin/bookings/:id — single booking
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
   PATCH /api/admin/bookings/:id — update fields
   ========================================================= */
router.patch('/bookings/:id', requireAdmin, async (req, res, next) => {
  try {
    const { paymentStatus, message } = req.body || {};

    const update = {};
    if (paymentStatus) {
      if (
        !['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)
      ) {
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

export default router;