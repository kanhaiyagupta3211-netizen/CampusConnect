import Notification from '../models/Notification.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

// @desc    Get current user's notifications
// @route   GET /api/notifications
// @access  Private
export const getMyNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly = 'false', limit = 30 } = req.query;
  const filter = { recipient: req.user._id };

  if (unreadOnly === 'true') {
    filter.read = false;
  }

  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .populate('relatedComplaint', 'complaintId title status'),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
  ]);

  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
  });
});

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { read: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  res.status(200).json({
    success: true,
    notification,
  });
});

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Notification not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Notification deleted.',
  });
});
