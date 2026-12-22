import mongoose from 'mongoose';
import { isJwtConfigured } from '../config/env.js';

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getHealthStatus = (req, res) => {
  const readyState = mongoose.connection.readyState;

  res.status(200).json({
    success: true,
    service: 'CampusConnect API',
    status: 'ok',
    database: DB_STATES[readyState] || 'unknown',
    authConfigured: isJwtConfigured(),
    timestamp: new Date().toISOString(),
  });
};
