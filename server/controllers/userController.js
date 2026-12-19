import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity } from '../services/activityService.js';

// @desc    List users (Admin)
// @route   GET /api/users
// @access  Private (Admin)
export const getUsers = asyncHandler(async (req, res) => {
  const { role = '', search = '' } = req.query;
  const filter = {};

  if (role && ['student', 'admin'].includes(role)) {
    filter.role = role;
  }

  if (search && search.trim()) {
    const safe = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: safe }, { email: safe }, { rollNumber: safe }, { department: safe }];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

  // Attach real complaint count per user
  const counts = await Complaint.aggregate([
    { $group: { _id: '$createdBy', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const formatted = users.map((u) => ({
    ...u.toSafeObject(),
    complaintCount: countMap.get(u._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    users: formatted,
  });
});

// @desc    List assignable admin/staff users
// @route   GET /api/users/staff
// @access  Private (Admin)
export const getStaffUsers = asyncHandler(async (req, res) => {
  const staff = await User.find({ role: 'admin', isActive: true })
    .select('name email department role')
    .sort({ name: 1 });

  res.status(200).json({
    success: true,
    staff,
  });
});

// @desc    Activate / deactivate user account (Admin)
// @route   PATCH /api/users/:id/status
// @access  Private (Admin)
export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  if (req.params.id === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own administrator account.', 400);
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  user.isActive = Boolean(isActive);
  await user.save();

  await logActivity({
    actor: req.user._id,
    action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    details: `${user.isActive ? 'Activated' : 'Deactivated'} account ${user.email}`,
  });

  res.status(200).json({
    success: true,
    message: `User account ${user.isActive ? 'activated' : 'deactivated'}.`,
    user: user.toSafeObject(),
  });
});
