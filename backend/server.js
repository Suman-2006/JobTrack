const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Load backend/.env using an absolute path before importing database config or route modules
const envPath = path.resolve(__dirname, '.env');
const dotenvResult = dotenv.config({ path: envPath });

const getSafeEnvStatus = () => {
  const rawMongo = (process.env.MONGO_URI || '').trim();
  const rawMongoLower = rawMongo.toLowerCase();
  const mongoPlaceholders = [
    'your_mongodb_atlas_connection_string',
    '<username>',
    '<password>',
    '<cluster>',
    '<dbname>',
  ];

  let mongoStatus = 'loaded (valid scheme)';
  if (!rawMongo) {
    mongoStatus = 'missing or empty';
  } else if (mongoPlaceholders.some((p) => rawMongoLower.includes(p))) {
    mongoStatus = 'placeholder (not yet replaced)';
  } else if (
    !rawMongo.startsWith('mongodb://') &&
    !rawMongo.startsWith('mongodb+srv://')
  ) {
    mongoStatus = 'invalid scheme (must start with mongodb+srv:// or mongodb://)';
  }

  const rawJwt = (process.env.JWT_SECRET || '').trim();
  let jwtStatus = 'loaded';
  if (!rawJwt) {
    jwtStatus = 'missing or empty';
  } else if (rawJwt === 'your_jwt_secret_key_here') {
    jwtStatus = 'placeholder (not yet replaced)';
  }

  return {
    envFileStatus: dotenvResult.error
      ? `error (${dotenvResult.error.message})`
      : `loaded (${Object.keys(dotenvResult.parsed || {}).length} keys)`,
    mongoStatus,
    jwtStatus,
    shadowedEmptyMongo:
      !rawMongo && Boolean((dotenvResult.parsed?.MONGO_URI || '').trim()),
  };
};

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const companyRoutes = require('./routes/companyRoutes');
const jobRoutes = require('./routes/jobRoutes');
const savedJobRoutes = require('./routes/savedJobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const recruiterRoutes = require('./routes/recruiterRoutes');
const adminRoutes = require('./routes/adminRoutes');
const {
  isCloudinaryConfigured,
  getMissingCloudinaryKeys,
} = require('./config/cloudinary');
const { getAllowedOrigins } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust reverse proxies (e.g., Render/Railway) for Secure cookies in production
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// CORS configured for credentialed HttpOnly cookie auth
const allowedOrigins = getAllowedOrigins();
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (Postman, curl, server-to-server) with no Origin header
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
        return callback(null, true);
      }
      const corsError = new Error('Origin not allowed by CORS policy');
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body & cookie parsing with sensible size limits
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());

const DB_READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

// Root endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'JobTrack API is running',
    status: 'OK',
  });
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const isDbConnected = readyState === 1;

  res.status(200).json({
    success: true,
    message: 'JobTrack API is running',
    data: {
      environment: process.env.NODE_ENV || 'development',
      database: {
        status: DB_READY_STATES[readyState] || 'unknown',
        connected: isDbConnected,
      },
      cloudinaryConfigured: isCloudinaryConfigured(),
      timestamp: new Date().toISOString(),
    },
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/saved-jobs', savedJobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/admin', adminRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    const envStatus = getSafeEnvStatus();
    console.log(`Working directory: ${process.cwd()}`);
    console.log(`Env file (${envPath}): ${envStatus.envFileStatus}`);
    console.log(`MONGO_URI status: ${envStatus.mongoStatus}`);
    console.log(`JWT_SECRET status: ${envStatus.jwtStatus}`);
    console.log(
      `Cloudinary status: ${
        isCloudinaryConfigured()
          ? 'configured'
          : `not configured (missing: ${getMissingCloudinaryKeys().join(', ')})`
      }`
    );
    const adminReady =
      Boolean((process.env.ADMIN_EMAIL || '').trim()) &&
      Boolean((process.env.ADMIN_PASSWORD || '').trim());
    console.log(
      `Admin seed env status: ${adminReady ? 'configured' : 'not set (add ADMIN_EMAIL & ADMIN_PASSWORD before running seed:admin)'}`
    );

    if (envStatus.shadowedEmptyMongo) {
      console.warn(
        'Warning: An empty MONGO_URI variable in your shell environment is shadowing backend/.env.'
      );
    }

    console.log('Connecting to MongoDB...');
    await connectDB();

    const jwtSecret = (process.env.JWT_SECRET || '').trim();
    if (!jwtSecret || jwtSecret === 'your_jwt_secret_key_here') {
      throw new Error(
        'JWT_SECRET is not configured. Open backend/.env and replace the JWT_SECRET placeholder with a strong secret.'
      );
    }

    app.listen(PORT, () => {
      console.log(
        `JobTrack server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
      );
    });
  } catch (error) {
    console.error('Failed to start JobTrack server:', error.message);
    process.exit(1);
  }
};

// Only start listening when executed directly (allows Supertest to import `app`)
if (require.main === module) {
  startServer();
}

module.exports = app;
