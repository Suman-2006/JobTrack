const mongoose = require('mongoose');

const PLACEHOLDER_PATTERNS = [
  'your_mongodb_atlas_connection_string',
  '<username>',
  '<password>',
  '<cluster>',
  '<dbname>',
];

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected successfully.');
  });
};

const formatConnectionError = (error) => {
  const message = error?.message || 'Unknown MongoDB connection error';
  const lower = message.toLowerCase();

  if (lower.includes('authentication failed') || error?.code === 8000) {
    return `MongoDB authentication failed: ${message}. Verify your Atlas database username and password in backend/.env (URL-encode special characters in the password).`;
  }

  if (lower.includes('querysrv') || lower.includes('enotfound')) {
    return `MongoDB host lookup failed: ${message}. Verify your cluster address and internet/DNS access.`;
  }

  if (
    lower.includes('server selection timed out') ||
    lower.includes('whitelist') ||
    error?.name === 'MongooseServerSelectionError'
  ) {
    return `MongoDB connection failed (server selection timed out): ${message}. Ensure your current IP address is allowed in MongoDB Atlas Network Access and your MONGO_URI is correct.`;
  }

  return `MongoDB connection failed: ${message}`;
};

const hasPlaceholder = (value) => {
  const lower = value.toLowerCase();
  return PLACEHOLDER_PATTERNS.some((pattern) => lower.includes(pattern));
};

/**
 * Connect to MongoDB using the MONGO_URI environment variable.
 * Throws on invalid config or connection failure so the server fails fast.
 */
const connectDB = async () => {
  const mongoUri = (process.env.MONGO_URI || '').trim();

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is missing or empty in backend/.env. Set MONGO_URI to your MongoDB Atlas connection string.'
    );
  }

  if (hasPlaceholder(mongoUri)) {
    throw new Error(
      'MONGO_URI is still set to a placeholder value in backend/.env. Replace it with your actual MongoDB Atlas connection string (starting with mongodb+srv:// or mongodb://).'
    );
  }

  if (
    !mongoUri.startsWith('mongodb://') &&
    !mongoUri.startsWith('mongodb+srv://')
  ) {
    throw new Error(
      'MONGO_URI has an invalid format. It must start with "mongodb+srv://" or "mongodb://". Check backend/.env.'
    );
  }

  registerConnectionListeners();

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `MongoDB connected successfully! Host: ${conn.connection.host}, Database: ${conn.connection.name}`
    );
    return conn;
  } catch (error) {
    throw new Error(formatConnectionError(error));
  }
};

module.exports = connectDB;
