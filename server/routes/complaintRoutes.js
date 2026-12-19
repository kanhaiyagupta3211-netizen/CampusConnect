import express from 'express';
import { body } from 'express-validator';
import {
  createComplaint,
  getComplaints,
  getMyComplaintStats,
  getDuplicateSuggestions,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  toggleUpvote,
} from '../controllers/complaintController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadImagesMiddleware } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/constants.js';

const router = express.Router();

// All complaint endpoints require authentication
router.use(protect);

// Specific paths MUST come before /:id
router.get('/stats/my', getMyComplaintStats);
router.get('/suggestions', getDuplicateSuggestions);

router
  .route('/')
  .get(getComplaints)
  .post(uploadImagesMiddleware, createComplaint);

router
  .route('/:id')
  .get(getComplaintById)
  .put(
    [
      body('title')
        .optional()
        .trim()
        .isLength({ min: 5, max: 140 })
        .withMessage('Title must be 5–140 characters.'),
      body('description')
        .optional()
        .trim()
        .isLength({ min: 10, max: 2000 })
        .withMessage('Description must be 10–2000 characters.'),
      body('category')
        .optional()
        .isIn(COMPLAINT_CATEGORIES)
        .withMessage('Invalid complaint category.'),
      body('priority')
        .optional()
        .isIn(COMPLAINT_PRIORITIES)
        .withMessage('Invalid priority level.'),
      body('status')
        .optional()
        .isIn(COMPLAINT_STATUSES)
        .withMessage('Invalid status value.'),
      body('resolutionNote')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Resolution note cannot exceed 1000 characters.'),
    ],
    validateRequest,
    updateComplaint
  )
  .delete(deleteComplaint);

router.post('/:id/upvote', toggleUpvote);

export default router;
