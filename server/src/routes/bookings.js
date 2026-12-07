import { Router } from 'express';
import Booking from '../models/Booking.js';

const router = Router();

/* -------------------------------------------------------------------------- */
/*  VALIDATION HELPERS                                                        */
/* -------------------------------------------------------------------------- */
function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  // Same character set as the frontend — digits, +, -, (, ), whitespace
  if (!/^[0-9+()\-\s]{8,20}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

/* -------------------------------------------------------------------------- */
/*  POST /api/bookings                                                        */
/* -------------------------------------------------------------------------- */
router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      preferredTime = '',
      message = '',
      consent,
      callType,
      quizAnswers = {},          // 🆕 NEW
    } = req.body || {};

    /* ---------- Validation ---------- */
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      name.trim().length > 80
    ) {
      return res
        .status(400)
        .json({ message: 'Please enter a valid name.' });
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

    if (!isValidPhone(phone)) {
      return res
        .status(400)
        .json({ message: 'Please enter a valid phone number.' });
    }

    if (consent !== true) {
      return res
        .status(400)
        .json({ message: 'Please provide consent to be contacted.' });
    }

    const allowed = ['', 'Morning', 'Afternoon', 'Evening', 'Flexible'];
    if (!allowed.includes(preferredTime)) {
      return res
        .status(400)
        .json({ message: 'Please select a valid contact-time preference.' });
    }

    /* ---------- Create (with quiz answers) ---------- */
    const booking = await Booking.create({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      preferredTime,
      message: typeof message === 'string' ? message.slice(0, 1000) : '',
      consent: true,
      callType:
        typeof callType === 'string'
          ? callType
          : '45-minute discovery call',

      /* 🆕 Save quiz answers */
      quizAnswers: {
        stuckArea:
          typeof quizAnswers?.stuckArea === 'string'
            ? quizAnswers.stuckArea.slice(0, 200)
            : '',
        patternDuration:
          typeof quizAnswers?.patternDuration === 'string'
            ? quizAnswers.patternDuration.slice(0, 100)
            : '',
        investmentRange:
          typeof quizAnswers?.investmentRange === 'string'
            ? quizAnswers.investmentRange.slice(0, 100)
            : '',
      },
    });

    /* ---------- Response ---------- */
    // Return the FULL booking so the frontend can read _id
    res.status(201).json({
      message:
        'Enquiry received. This is not a paid or confirmed booking yet.',
      _id: booking._id,
      id: booking._id,          // alias for safety
      bookingId: booking._id,   // alias for backwards compatibility
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      preferredTime: booking.preferredTime,
      callType: booking.callType,
      paymentStatus: booking.paymentStatus,
      quizAnswers: booking.quizAnswers,   // 🆕 echo back
      createdAt: booking.createdAt,
    });
  } catch (err) {
    next(err);
  }
});

/* -------------------------------------------------------------------------- */
/*  GET /api/bookings/:id  (optional — handy for debugging)                   */
/* -------------------------------------------------------------------------- */
router.get('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json(booking);
  } catch (err) {
    next(err);
  }
});

export default router;