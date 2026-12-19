import mongoose from 'mongoose';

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
    timestamp: new Date().toISOString(),
  });
};
