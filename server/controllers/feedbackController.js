import Feedback from '../models/Feedback.js';
import Complaint from '../models/Complaint.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity } from '../services/activityService.js';

// @desc    Submit feedback for a resolved complaint (owner only, once per complaint)
// @route   POST /api/feedback/:complaintId
// @access  Private (student)
export const submitFeedback = asyncHandler(async (req, res) => {
  const { rating, comment = '' } = req.body;
  const complaint = await Complaint.findById(req.params.complaintId);

  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  if (complaint.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('Only the student who submitted this complaint can leave feedback.', 403);
  }

  if (complaint.status !== 'Resolved') {
    throw new AppError('Feedback can only be submitted after the complaint is Resolved.', 400);
  }

  const existing = await Feedback.findOne({
    complaint: complaint._id,
    student: req.user._id,
  });
  if (existing) {
    throw new AppError('You have already submitted feedback for this complaint.', 409);
  }

  const feedback = await Feedback.create({
    complaint: complaint._id,
    student: req.user._id,
    rating: Number(rating),
    comment: comment.trim(),
  });

  await logActivity({
    actor: req.user._id,
    action: 'FEEDBACK_SUBMITTED',
    complaint: complaint._id,
    details: `Rated ${complaint.complaintId} ${rating}/5`,
  });

  const populated = await Feedback.findById(feedback._id)
    .populate('student', 'name department')
    .populate('complaint', 'complaintId title category');

  res.status(201).json({
    success: true,
    message: 'Thank you for your feedback!',
    feedback: populated,
  });
});

// @desc    Get all feedback with rating summary (Admin overview)
// @route   GET /api/feedback
// @access  Private (Admin)
export const getAllFeedback = asyncHandler(async (req, res) => {
  const [feedbacks, summaryAgg, distributionAgg] = await Promise.all([
    Feedback.find()
      .sort({ createdAt: -1 })
      .populate('student', 'name email department rollNumber')
      .populate('complaint', 'complaintId title category location status'),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    Feedback.aggregate([
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: -1 } },
    ]),
  ]);

  const averageRating = summaryAgg[0]
    ? Number(summaryAgg[0].averageRating.toFixed(2))
    : 0;

  res.status(200).json({
    success: true,
    feedbacks,
    summary: {
      averageRating,
      totalReviews: summaryAgg[0]?.totalReviews || 0,
      distribution: [5, 4, 3, 2, 1].map((star) => ({
        rating: star,
        count: distributionAgg.find((d) => d._id === star)?.count || 0,
      })),
    },
  });
});
