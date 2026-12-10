import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

import bookingRoutes from './routes/bookings.js';
import razorpayRoutes from './routes/razorpay.js';
import adminRoutes from './routes/admin.js';
import videoRoutes from './routes/videos.js';
import contactRoutes from './routes/contact.js';
import blogRoutes from './routes/blogs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';

/* =========================================================
   ENVIRONMENT VALIDATION
   ========================================================= */

if (!process.env.MONGODB_URI) {
  console.error('ERROR: MONGODB_URI is missing.');
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(
    'ERROR: JWT_SECRET is missing or too short. Use a strong secret of at least 32 characters.'
  );
  process.exit(1);
}

if (!process.env.CLIENT_ORIGIN) {
  console.error('ERROR: CLIENT_ORIGIN is missing.');
  process.exit(1);
}

if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.warn(
    'WARNING: Razorpay credentials are missing. Payment endpoints may fail.'
  );
}

/* =========================================================
   TRUST PROXY
   ========================================================= */

if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

/* =========================================================
   CORS
   ========================================================= */

const allowedOrigins = process.env.CLIENT_ORIGIN
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      console.warn(`[CORS] Blocked origin: ${origin}`);
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
    exposedHeaders: [
      'Content-Range',
      'Accept-Ranges',
      'Content-Length',
      'Content-Type',
    ],
  })
);

/* =========================================================
   SECURITY MIDDLEWARE
   ========================================================= */

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

/* =========================================================
   STATIC UPLOADS
   Single source of truth: <server>/uploads
   Must match multer's UPLOAD_ROOT in server/middleware/upload.js
   ========================================================= */

const uploadsDir = path.resolve(__dirname, 'uploads');
const videosDir = path.join(uploadsDir, 'videos');
const thumbnailsDir = path.join(uploadsDir, 'thumbnails');

for (const dir of [uploadsDir, videosDir, thumbnailsDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

console.log(`📁 Serving uploads from: ${uploadsDir}`);

app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '7d',
    fallthrough: true, // let 404 handler run if file is truly missing
    setHeaders(res) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Content-Range, Accept-Ranges, Content-Length'
      );
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);

/* =========================================================
   RAZORPAY WEBHOOK RAW BODY
   Must be registered BEFORE express.json().
   ========================================================= */

app.use(
  '/api/razorpay/webhook',
  express.raw({ type: 'application/json' })
);

/* =========================================================
   BODY PARSING
   ========================================================= */

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

/* =========================================================
   RATE LIMITING
   ========================================================= */

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});

const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many payment attempts. Please try again later.' },
});

app.use('/api/', (req, res, next) => {
  if (req.path === '/health') return next();
  return generalLimiter(req, res, next);
});

/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get('/api/health', (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    status: databaseConnected ? 'ok' : 'database_unavailable',
    service: 'trigyaans-tapowon-api',
    environment: NODE_ENV,
    database: databaseConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

/* =========================================================
   API ROUTES
   ========================================================= */

app.use('/api/bookings', bookingRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/razorpay', paymentLimiter, razorpayRoutes);
app.use('/api/admin', adminRoutes);

/* =========================================================
   ROOT ROUTE
   ========================================================= */

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Trigyaans Tapowon API is running',
    health: '/api/health',
  });
});

/* =========================================================
   404 HANDLER
   ========================================================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

/* =========================================================
   GLOBAL ERROR HANDLER
   ========================================================= */

app.use((err, _req, res, _next) => {
  console.error('[API ERROR]', err);

  if (res.headersSent) return;

  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Access denied by CORS policy.',
    });
  }

  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry',
      fields: err.keyValue,
    });
  }

  if (
    err.name === 'JsonWebTokenError' ||
    err.name === 'UnauthorizedError' ||
    err.name === 'TokenExpiredError'
  ) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. Please login again.',
    });
  }

  const statusCode = err.status || err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: IS_PRODUCTION
      ? 'Something went wrong. Please try again.'
      : err.message,
  });
});

/* =========================================================
   DATABASE + SERVER START
   ========================================================= */

let server;

const startServer = async () => {
  try {
    console.log('Connecting to MongoDB...');

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ MongoDB connected successfully.');

    server = app.listen(PORT, '0.0.0.0', () => {
      const baseUrl = IS_PRODUCTION ? '(production)' : `http://localhost:${PORT}`;
      console.log('--------------------------------------');
      console.log('🚀 TRIGYAANS TAPOWON API');
      console.log('--------------------------------------');
      console.log(`Environment : ${NODE_ENV}`);
      console.log(`Port        : ${PORT}`);
      console.log(`Base URL    : ${baseUrl}`);
      console.log('--------------------------------------');
      console.log(`Health      : /api/health`);
      console.log(`Bookings    : /api/bookings`);
      console.log(`Contact     : /api/contact`);
      console.log(`Videos      : /api/videos`);
      console.log(`Blogs       : /api/blogs`);
      console.log(`Payments    : /api/razorpay`);
      console.log(`Admin       : /api/admin`);
      console.log(`Uploads     : /uploads  →  ${uploadsDir}`);
      console.log('--------------------------------------');
    });
  } catch (error) {
    console.error('❌ SERVER STARTUP FAILED:', error.message);
    process.exit(1);
  }
};

/* =========================================================
   GRACEFUL SHUTDOWN
   ========================================================= */

let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await mongoose.connection.close();
    console.log('✅ Server shutdown completed.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Shutdown error:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[UNCAUGHT EXCEPTION]', error);
  process.exit(1);
});

/* =========================================================
   START
   ========================================================= */

startServer();