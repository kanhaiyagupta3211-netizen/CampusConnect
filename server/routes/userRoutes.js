import express from 'express';
import { body } from 'express-validator';
import { getUsers, getStaffUsers, toggleUserStatus } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getUsers);
router.get('/staff', getStaffUsers);
router.patch(
  '/:id/status',
  [body('isActive').isBoolean().withMessage('isActive must be a boolean value.')],
  validateRequest,
  toggleUserStatus
);

export default router;
