import mongoose from 'mongoose';

// Fail fast with HTTP 503 instead of hanging for 10s when MongoDB is disconnected
export const requireDatabase = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_DISCONNECTED',
      message:
        'Database is not connected. Add a valid MONGO_URI and JWT_SECRET to server/.env and restart the backend server.',
    });
  }
  return next();
};
