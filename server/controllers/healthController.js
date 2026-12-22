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
    server: 'running',
    database: DB_STATES[readyState] || 'unknown',
    databaseConnected: readyState === 1,
    databaseName: readyState === 1 ? mongoose.connection.name : null,
    authConfigured: isJwtConfigured(),
    timestamp: new Date().toISOString(),
  });
};
