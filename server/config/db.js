import mongoose from 'mongoose';
import config from './env.js';

const connectDB = async () => {
  if (!config.mongoUri || config.mongoUri === 'your_mongodb_atlas_connection_string') {
    console.warn(
      '[MongoDB] MONGO_URI is not configured yet. Add your MongoDB Atlas URI in server/.env to enable database storage.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(config.mongoUri);
    console.log(`[MongoDB] Connected successfully: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    return false;
  }
};

export default connectDB;
