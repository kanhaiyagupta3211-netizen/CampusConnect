import express from 'express';
import { getAnalyticsOverview } from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/overview', getAnalyticsOverview);

export default router;
