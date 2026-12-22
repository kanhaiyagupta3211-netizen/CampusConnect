import mongoose from 'mongoose';
import config, { isMongoConfigured } from './env.js';

let listenersAttached = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    console.log(
      `[MongoDB] Connection established (database: ${mongoose.connection.name || 'default'}).`
    );
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Runtime connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection lost (disconnected).');
  });
};

const connectDB = async ({ retries = 3, retryDelayMs = 2000 } = {}) => {
  attachConnectionListeners();

  if (!isMongoConfigured()) {
    console.warn(
      '[MongoDB] MONGO_URI is not configured yet. Copy server/.env.example to server/.env and add your MongoDB Atlas URI to enable Sign In, Create Account, and persistent storage.'
    );
    return false;
  }

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const conn = await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log(
        `[MongoDB] Connected successfully: ${conn.connection.host} / DB: ${conn.connection.name}`
      );
      return true;
    } catch (error) {
      console.error(`[MongoDB] Attempt ${attempt}/${retries} failed: ${error.message}`);
      if (attempt < retries) {
        console.log(`[MongoDB] Retrying connection in ${retryDelayMs / 1000}s...`);
        await sleep(retryDelayMs);
      } else {
        console.error(
          '[MongoDB] All connection attempts failed. Verify MONGO_URI credentials and Atlas Network Access IP whitelist.'
        );
      }
    }
  }

  return false;
};

export default connectDB;
