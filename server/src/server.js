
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';

/* =========================================================
   REQUIRED ENVIRONMENT VARIABLES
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

if (
  !process.env.RAZORPAY_KEY_ID ||
  !process.env.RAZORPAY_KEY_SECRET
) {
  console.warn(
    'WARNING: Razorpay credentials are missing. Payment endpoints may fail.'
  );
}

/* =========================================================
   TRUST PROXY
   Required for Render and other reverse-proxy hosting.
   ========================================================= */

if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

/* =========================================================
   CORS CONFIGURATION
   Supports local development and Netlify production.
   ========================================================= */

const allowedOrigins = process.env.CLIENT_ORIGIN
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests and local tools without Origin.
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, '');

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      console.warn(`Blocked CORS origin: ${origin}`);

      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

/* =========================================================
   SECURITY MIDDLEWARE
   ========================================================= */

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
    crossOriginEmbedderPolicy: false,
  })
);

/* =========================================================
   STATIC VIDEO UPLOADS
   NOTE: Render local disk is temporary unless using a
   Persistent Disk or external media storage.
   ========================================================= */

const uploadsDir = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log(`Uploads directory created: ${uploadsDir}`);
}

app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '7d',
    fallthrough: true,
    setHeaders(res) {
      res.setHeader(
        'Cross-Origin-Resource-Policy',
        'cross-origin'
      );

      res.setHeader(
        'Access-Control-Allow-Origin',
        '*'
      );
    },
  })
);

/* =========================================================
   RAZORPAY WEBHOOK RAW BODY
   Must be registered BEFORE express.json().
   ========================================================= */

app.use(
  '/api/razorpay/webhook',
  express.raw({
    type: 'application/json',
  })
);

/* =========================================================
   BODY PARSING
   ========================================================= */

app.use(
  express.json({
    limit: '1mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  })
);

/* =========================================================
   RATE LIMITING
   ========================================================= */

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many requests. Please try again later.',
  },
});

const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many payment attempts. Please try again later.',
  },
});

// Do not rate-limit health checks.
app.use('/api/', (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }

  return generalLimiter(req, res, next);
});

/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get('/api/health', (_req, res) => {
  const databaseConnected =
    mongoose.connection.readyState === 1;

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

app.use(
  '/api/razorpay',
  paymentLimiter,
  razorpayRoutes
);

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

  if (res.headersSent) {
    return;
  }

  // CORS errors
  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Access denied by CORS policy.',
    });
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values(err.errors).map(
        (error) => error.message
      ),
    });
  }

  // Duplicate MongoDB entries
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry',
      fields: err.keyValue,
    });
  }

  // Authentication errors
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

  // File upload validation
  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: err.message,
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

    await mongoose.connect(process.env.MONGODB_URI);

    console.log('MongoDB connected successfully.');

    server = app.listen(PORT, '0.0.0.0', () => {
      console.log('--------------------------------------');
      console.log('TRIGYAANS TAPOWON API');
      console.log('--------------------------------------');
      console.log(`Environment : ${NODE_ENV}`);
      console.log(`Port        : ${PORT}`);
      console.log(`Health      : /api/health`);
      console.log(`Bookings    : /api/bookings`);
      console.log(`Contact     : /api/contact`);
      console.log(`Videos      : /api/videos`);
      console.log(`Payments    : /api/razorpay`);
      console.log(`Admin       : /api/admin`);
      console.log('--------------------------------------');
    });
  } catch (error) {
    console.error('SERVER STARTUP FAILED:', error.message);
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

  console.log(`${signal} received. Shutting down...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await mongoose.connection.close();

    console.log('Server shutdown completed.');
    process.exit(0);
  } catch (error) {
    console.error('Shutdown error:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

/* =========================================================
   START APPLICATION
   ========================================================= */

startServer();
