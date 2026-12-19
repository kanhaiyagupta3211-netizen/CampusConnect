import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { AppError } from './AppError.js';

export const generateToken = (userId, role) => {
  if (!config.jwtSecret) {
    throw new AppError(
      'JWT_SECRET is not configured on the server. Add it to server/.env.',
      500
    );
  }

  return jwt.sign({ id: userId, role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn || '7d',
  });
};
