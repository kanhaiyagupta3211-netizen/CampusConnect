import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/AppError.js';

// @desc    Get activity logs with pagination (Admin)
// @route   GET /api/activity-logs
// @access  Private (Admin)
export const getActivityLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
  const skip = (page - 1) * limit;
  const action = req.query.action || '';

  const filter = {};
  if (action) filter.action = action;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email role')
      .populate('complaint', 'complaintId title status'),
    ActivityLog.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});
