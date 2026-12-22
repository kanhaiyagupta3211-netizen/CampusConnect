export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Internal Server Error';

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    const friendlyNames = {
      email: 'email address',
      rollNumber: 'roll number',
      complaintId: 'complaint ID',
    };
    const label = friendlyNames[duplicateField] || duplicateField;
    message = `A record with this ${label} already exists.`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(', ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please sign in again.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please sign in again.';
  }

  // Multer upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Each uploaded image must be 5 MB or smaller.';
  }

  if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'You can upload a maximum of 4 images per complaint.';
  }

  // Log the full error in the backend terminal only (never expose stack traces to users)
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[API Error] ${req.method} ${req.originalUrl} -> ${statusCode}: ${err.message}`);
    if (statusCode >= 500 && err.stack) {
      console.error(err.stack);
    }
  }

  // Hide unexpected internal details on 500 errors
  const safeMessage =
    statusCode >= 500 && !err.isOperational
      ? 'An unexpected server error occurred. Please check the backend terminal logs.'
      : message;

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
  });
};
