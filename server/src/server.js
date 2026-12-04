import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bookingRoutes from './routes/bookings.js';
import razorpayRoutes from './routes/razorpay.js';
import adminRoutes from './routes/admin.js';

const app = express();

/* =========================================================
   SECURITY & MIDDLEWARE
   ========================================================= */
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173',
    credentials: true,
  })
);

// Razorpay webhook needs raw body — mount BEFORE express.json()
app.use(
  '/api/razorpay/webhook',
  express.raw({ type: 'application/json' })
);

app.use(express.json({ limit: '20kb' }));

/* =========================================================
   RATE LIMITING
   ========================================================= */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,                 // increased from 100 — admin polls more
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many payment attempts. Please try again later.' },
});

app.use('/api/', generalLimiter);

/* =========================================================
   HEALTH CHECK
   ========================================================= */
app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    service: 'trigyaans-tapowon-api',
    timestamp: new Date().toISOString(),
  })
);

/* =========================================================
   ROUTES
   ========================================================= */
app.use('/api/bookings', bookingRoutes);
app.use('/api/razorpay', paymentLimiter, razorpayRoutes);
app.use('/api/admin', adminRoutes);          // ← NEW: admin routes

/* =========================================================
   404 HANDLER
   ========================================================= */
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

/* =========================================================
   GLOBAL ERROR HANDLER
   ========================================================= */
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: 'Duplicate entry',
      fields: err.keyValue,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'UnauthorizedError') {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  res.status(err.status || 500).json({
    message:
      process.env.NODE_ENV === 'production'
        ? 'Something went wrong. Please try again.'
        : err.message,
  });
});

/* =========================================================
   STARTUP VALIDATION
   ========================================================= */
const port = process.env.PORT || 5000;

if (!process.env.MONGODB_URI) {
  console.error(
    '❌ MONGODB_URI is missing. Copy .env.example to .env and configure it.'
  );
  process.exit(1);
}

if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.warn(
    '⚠️  Razorpay keys missing. Payment endpoints will fail until configured.'
  );
}

if (!process.env.JWT_SECRET) {
  console.warn(
    '⚠️  JWT_SECRET is missing. Admin login will use an insecure default.\n' +
    '    Generate one with:\n' +
    '    node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
}

/* =========================================================
   DATABASE + SERVER START
   ========================================================= */
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(port, () => {
      console.log(`🚀 API listening on port ${port}`);
      console.log(`   Health  → http://localhost:${port}/api/health`);
      console.log(`   Admin   → http://localhost:${port}/api/admin/login`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

/* =========================================================
   GRACEFUL SHUTDOWN
   ========================================================= */
const shutdown = async (signal) => {
  console.log(`\n${signal} received — shutting down gracefully…`);
  await mongoose.connection.close();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));