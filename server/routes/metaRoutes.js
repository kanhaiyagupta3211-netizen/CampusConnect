import express from 'express';
import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  FLOORS,
  ROOM_TYPES,
} from '../utils/constants.js';

const router = express.Router();

// @desc    Return shared campus configuration constants & real public counts when DB is connected
// @route   GET /api/meta
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    let publicStats = null;

    if (mongoose.connection.readyState === 1) {
      const [totalComplaints, resolvedComplaints, totalStudents] = await Promise.all([
        Complaint.countDocuments(),
        Complaint.countDocuments({ status: 'Resolved' }),
        User.countDocuments({ role: 'student', isActive: true }),
      ]);

      publicStats = {
        totalComplaints,
        resolvedComplaints,
        totalStudents,
      };
    }

    res.status(200).json({
      success: true,
      constants: {
        categories: COMPLAINT_CATEGORIES,
        priorities: COMPLAINT_PRIORITIES,
        statuses: COMPLAINT_STATUSES,
        buildings: CAMPUS_BUILDINGS,
        roomTypes: ROOM_TYPES,
        floors: FLOORS,
      },
      publicStats,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
