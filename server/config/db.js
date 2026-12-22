import mongoose from 'mongoose';
import config, { isMongoConfigured } from './env.js';

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Runtime connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection lost (disconnected).');
  });
};

const connectDB = async () => {
  attachConnectionListeners();

  if (!isMongoConfigured()) {
    console.warn(
      '[MongoDB] MONGO_URI is not configured yet. Copy server/.env.example to server/.env and add your MongoDB Atlas URI (or local MongoDB URI) to enable Sign In, Create Account, and persistent storage.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[MongoDB] Connected successfully: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    console.error(
      '[MongoDB] Check your MONGO_URI username, password, and Atlas Network Access IP whitelist.'
    );
    return false;
  }
};

export default connectDB;
