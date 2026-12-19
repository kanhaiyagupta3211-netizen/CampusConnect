import Notification from '../models/Notification.js';

export const createNotification = async ({
  recipient,
  title,
  message,
  type = 'status_update',
  relatedComplaint = null,
}) => {
  try {
    if (!recipient || !title || !message) return null;
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      relatedComplaint,
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
};
