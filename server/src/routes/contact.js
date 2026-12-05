import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import ContactMessage from '../models/ContactMessage.js';

const router = Router();

/* Rate limit — 3 messages per 15 min per IP */
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many messages. Please wait 15 minutes before trying again.',
  },
});

/* =========================================================
   POST /api/contact — submit message (public)
   ========================================================= */
router.post('/', contactLimiter, async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone = '',
      subject = 'general',
      message,
    } = req.body || {};

    /* Validation */
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      name.trim().length > 80
    ) {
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

    if (
      phone &&
      (typeof phone !== 'string' || !/^[0-9+()\-\s]{8,20}$/.test(phone.trim()))
    ) {
      return res
        .status(400)
        .json({ message: 'Please enter a valid phone number.' });
    }

    const allowedSubjects = ['general', 'programme', 'payment', 'support', 'other'];
    if (!allowedSubjects.includes(subject)) {
      return res.status(400).json({ message: 'Invalid subject.' });
    }

    if (
      typeof message !== 'string' ||
      message.trim().length < 10 ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({
        message: 'Message must be between 10 and 2000 characters.',
      });
    }

    /* Create */
    const doc = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      subject,
      message: message.trim(),
      ipAddress: req.ip || '',
      userAgent: req.headers['user-agent']?.slice(0, 500) || '',
    });

    res.status(201).json({
      message: 'Thank you! We will get back to you soon.',
      id: doc._id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;