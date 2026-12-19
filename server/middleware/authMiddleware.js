import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  return null;
};

export const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new AppError('Authentication required. Please sign in to continue.', 401);
  }

  if (!config.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }

  const decoded = jwt.verify(token, config.jwtSecret);
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    throw new AppError('The account associated with this token no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;
  next();
});

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token && config.jwtSecret) {
      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id).select('-password');
      if (user && user.isActive) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens; treat request as unauthenticated
  }
  next();
};

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('Access denied. You do not have permission to perform this action.', 403)
    );
  }

  return next();
};
