import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import config from './config/env.js';
import { getUploadsDir } from './services/uploadService.js';
import healthRoutes from './routes/healthRoutes.js';
import metaRoutes from './routes/metaRoutes.js';
import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import userRoutes from './routes/userRoutes.js';
import activityLogRoutes from './routes/activityLogRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { requireDatabase } from './middleware/dbMiddleware.js';

const app = express();

// Security headers (allow uploaded images to render across dev origins)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Cross-origin configuration (supports comma-separated CLIENT_URL list)
const allowedOrigins = config.clientUrl
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

if (config.nodeEnv === 'development') {
  if (!allowedOrigins.includes('http://localhost:5173')) {
    allowedOrigins.push('http://localhost:5173');
  }
  if (!allowedOrigins.includes('http://127.0.0.1:5173')) {
    allowedOrigins.push('http://127.0.0.1:5173');
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || config.nodeEnv === 'test') {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// HTTP request logging (skip noisy logs during automated tests)
if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// Serve local fallback uploads safely
app.use('/uploads', express.static(getUploadsDir()));

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to CampusConnect API',
    health: '/api/health',
  });
});

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/auth', requireDatabase, authRoutes);
app.use('/api/complaints', requireDatabase, complaintRoutes);
app.use('/api/notifications', requireDatabase, notificationRoutes);
app.use('/api/feedback', requireDatabase, feedbackRoutes);
app.use('/api/users', requireDatabase, userRoutes);
app.use('/api/activity-logs', requireDatabase, activityLogRoutes);
app.use('/api/analytics', requireDatabase, analyticsRoutes);

// Error handling middleware (must come after routes)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
