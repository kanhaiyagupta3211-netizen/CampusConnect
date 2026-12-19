import express from 'express';
import { body } from 'express-validator';
import { submitFeedback, getAllFeedback } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin'), getAllFeedback);

router.post(
  '/:complaintId',
  authorize('student'),
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be a whole number between 1 and 5.'),
    body('comment')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Comment cannot exceed 1000 characters.'),
  ],
  validateRequest,
  submitFeedback
);

export default router;
