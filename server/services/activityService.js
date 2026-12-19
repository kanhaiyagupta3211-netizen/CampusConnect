import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async ({ actor, action, complaint = null, details = '' }) => {
  try {
    if (!actor || !action) return null;
    return await ActivityLog.create({
      actor,
      action,
      complaint,
      details,
    });
  } catch (err) {
    // Activity logging should never break the primary user action
    console.error('[ActivityLog] Failed to record activity:', err.message);
    return null;
  }
};
