import Complaint from '../models/Complaint.js';
import Feedback from '../models/Feedback.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/AppError.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// @desc    Comprehensive analytics powered by MongoDB Aggregation Pipelines
// @route   GET /api/analytics/overview
// @access  Private (Admin)
export const getAnalyticsOverview = asyncHandler(async (req, res) => {
  const [
    statusAgg,
    categoryAgg,
    locationAgg,
    priorityAgg,
    resolutionTimeAgg,
    monthlyAgg,
    upvoteAgg,
    feedbackAgg,
    totalUsers,
    totalStudents,
    recentLogs,
  ] = await Promise.all([
    Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$location.building', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: '$resolutionMs' },
          resolvedCount: { $sum: 1 },
        },
      },
    ]),
    Complaint.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Complaint.aggregate([
      { $group: { _id: null, totalUpvotes: { $sum: { $size: '$upvotes' } } } },
    ]),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    ActivityLog.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('actor', 'name role')
      .populate('complaint', 'complaintId title status'),
  ]);

  const statusMap = {
    Pending: 0,
    Assigned: 0,
    'In Progress': 0,
    Resolved: 0,
    Rejected: 0,
  };
  let totalComplaints = 0;

  for (const row of statusAgg) {
    statusMap[row._id] = row.count;
    totalComplaints += row.count;
  }

  const avgResolutionHours = resolutionTimeAgg[0]
    ? Number((resolutionTimeAgg[0].avgResolutionMs / (1000 * 60 * 60)).toFixed(1))
    : 0;

  const monthlyTrends = monthlyAgg.map((row) => ({
    label: `${MONTH_NAMES[row._id.month - 1]} ${String(row._id.year).slice(-2)}`,
    year: row._id.year,
    month: row._id.month,
    total: row.total,
    resolved: row.resolved,
  }));

  res.status(200).json({
    success: true,
    summary: {
      totalComplaints,
      pendingComplaints: statusMap.Pending,
      assignedComplaints: statusMap.Assigned,
      inProgressComplaints: statusMap['In Progress'],
      resolvedComplaints: statusMap.Resolved,
      rejectedComplaints: statusMap.Rejected,
      resolutionRate:
        totalComplaints > 0
          ? Number(((statusMap.Resolved / totalComplaints) * 100).toFixed(1))
          : 0,
      avgResolutionHours,
      totalUpvotes: upvoteAgg[0]?.totalUpvotes || 0,
      avgRating: feedbackAgg[0] ? Number(feedbackAgg[0].avgRating.toFixed(2)) : 0,
      totalReviews: feedbackAgg[0]?.totalReviews || 0,
      totalUsers,
      totalStudents,
    },
    charts: {
      statusDistribution: Object.entries(statusMap).map(([name, value]) => ({
        name,
        value,
      })),
      byCategory: categoryAgg.map((row) => ({
        name: row._id,
        count: row.count,
      })),
      byLocation: locationAgg.map((row) => ({
        name: row._id || 'Unknown',
        count: row.count,
      })),
      byPriority: ['Urgent', 'High', 'Medium', 'Low'].map((level) => ({
        name: level,
        count: priorityAgg.find((p) => p._id === level)?.count || 0,
      })),
      monthlyTrends,
    },
    recentActivity: recentLogs,
  });
});
