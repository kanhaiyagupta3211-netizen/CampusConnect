import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import Feedback from '../models/Feedback.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { generateComplaintId } from '../utils/generateComplaintId.js';
import { uploadComplaintImages } from '../services/uploadService.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityService.js';

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'a', 'an', 'to', 'for', 'and', 'or', 'near', 'not', 'very', 'from', 'with', 'this', 'that', 'are', 'was',
]);

const tokenize = (text = '') =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findComplaintByIdOrCode = async (idOrCode) => {
  const isObjectId = mongoose.Types.ObjectId.isValid(idOrCode);
  const query = isObjectId ? { _id: idOrCode } : { complaintId: idOrCode.toUpperCase() };
  return Complaint.findOne(query);
};

// Safely parse location whether sent as JSON string (multipart/form-data) or object
const parseLocationInput = (rawLocation, body) => {
  if (rawLocation && typeof rawLocation === 'string') {
    try {
      return JSON.parse(rawLocation);
    } catch {
      return {};
    }
  }
  if (rawLocation && typeof rawLocation === 'object') {
    return rawLocation;
  }
  return {
    building: body.building,
    block: body.block,
    floor: body.floor,
    roomType: body.roomType,
    roomNumber: body.roomNumber,
    details: body.locationDetails,
  };
};

// @desc    Create a new complaint (supports multipart images)
// @route   POST /api/complaints
// @access  Private (student/admin)
export const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category, priority } = req.body;
  const locationObj = parseLocationInput(req.body.location, req.body);

  if (!title || title.trim().length < 5) {
    throw new AppError('Complaint title must be at least 5 characters.', 400);
  }
  if (!description || description.trim().length < 10) {
    throw new AppError('Complaint description must be at least 10 characters.', 400);
  }
  if (!category) {
    throw new AppError('Please select a complaint category.', 400);
  }
  if (!locationObj?.building || !String(locationObj.building).trim()) {
    throw new AppError('Please select or enter the campus building.', 400);
  }

  const uploadedImages = await uploadComplaintImages(req.files || []);
  const complaintId = await generateComplaintId();
  const isPublic = req.body.isPublic === 'false' || req.body.isPublic === false ? false : true;

  const complaint = await Complaint.create({
    complaintId,
    title: title.trim(),
    description: description.trim(),
    category,
    priority: priority || 'Medium',
    status: 'Pending',
    location: {
      building: String(locationObj.building).trim(),
      block: String(locationObj.block || '').trim(),
      floor: String(locationObj.floor || 'Ground Floor').trim(),
      roomType: String(locationObj.roomType || 'Classroom').trim(),
      roomNumber: String(locationObj.roomNumber || '').trim(),
      details: String(locationObj.details || '').trim(),
    },
    images: uploadedImages,
    createdBy: req.user._id,
    isPublic,
    statusHistory: [
      {
        status: 'Pending',
        note: 'Complaint submitted.',
        updatedBy: req.user._id,
        updatedAt: new Date(),
      },
    ],
  });

  await Promise.all([
    logActivity({
      actor: req.user._id,
      action: 'COMPLAINT_CREATED',
      complaint: complaint._id,
      details: `Submitted ${complaintId}: ${complaint.title}`,
    }),
    createNotification({
      recipient: req.user._id,
      title: `Complaint ${complaintId} Submitted`,
      message: `Your complaint "${complaint.title}" has been received and is Pending review.`,
      type: 'complaint_created',
      relatedComplaint: complaint._id,
    }),
  ]);

  const populated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email department rollNumber role')
    .populate('assignedTo', 'name email department role')
    .populate('statusHistory.updatedBy', 'name role');

  res.status(201).json({
    success: true,
    message: `Complaint ${complaintId} submitted successfully.`,
    complaint: populated,
  });
});

// @desc    Get complaints list with search, filters, scope, sort & pagination
// @route   GET /api/complaints
// @access  Private
export const getComplaints = asyncHandler(async (req, res) => {
  const {
    scope = req.user.role === 'admin' ? 'all' : 'mine',
    search = '',
    status = '',
    category = '',
    priority = '',
    building = '',
    sort = 'newest',
    page = 1,
    limit = 10,
  } = req.query;

  const filter = {};

  if (scope === 'mine') {
    filter.createdBy = req.user._id;
  } else if (scope === 'public') {
    filter.isPublic = true;
  } else if (scope === 'all') {
    if (req.user.role !== 'admin') {
      // Non-admins can only view their own complaints or public campus complaints
      filter.$or = [{ createdBy: req.user._id }, { isPublic: true }];
    }
  } else {
    filter.createdBy = req.user._id;
  }

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (building) filter['location.building'] = new RegExp(`^${escapeRegex(building)}$`, 'i');

  if (search && search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    const searchClause = [
      { title: safeRegex },
      { description: safeRegex },
      { complaintId: safeRegex },
      { 'location.building': safeRegex },
      { 'location.roomNumber': safeRegex },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    most_upvoted: { upvoteCount: -1, createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  let complaints;
  let total;

  if (sort === 'priority') {
    // Sort by real urgency weight (Urgent -> High -> Medium -> Low)
    const [aggRows, countTotal] = await Promise.all([
      Complaint.aggregate([
        { $match: filter },
        {
          $addFields: {
            priorityWeight: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'Urgent'] }, then: 4 },
                  { case: { $eq: ['$priority', 'High'] }, then: 3 },
                  { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
                  { case: { $eq: ['$priority', 'Low'] }, then: 1 },
                ],
                default: 0,
              },
            },
          },
        },
        { $sort: { priorityWeight: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limitNum },
      ]),
      Complaint.countDocuments(filter),
    ]);
    complaints = await Complaint.populate(aggRows, [
      { path: 'createdBy', select: 'name email department rollNumber role' },
      { path: 'assignedTo', select: 'name email department role' },
    ]);
    total = countTotal;
  } else {
    [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .populate('createdBy', 'name email department rollNumber role')
        .populate('assignedTo', 'name email department role'),
      Complaint.countDocuments(filter),
    ]);
  }

  const userIdStr = req.user._id.toString();
  const formatted = complaints.map((c) => {
    const obj = typeof c.toObject === 'function' ? c.toObject() : c;
    obj.hasUpvoted = (obj.upvotes || []).some((id) => id.toString() === userIdStr);
    obj.upvoteCount = (obj.upvotes || []).length;
    return obj;
  });

  res.status(200).json({
    success: true,
    complaints: formatted,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// @desc    Get real dashboard stats for logged-in student
// @route   GET /api/complaints/stats/my
// @access  Private
export const getMyComplaintStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [statusAgg, categoryAgg, recentComplaints, unreadNotifications, upvotedCount] =
    await Promise.all([
      Complaint.aggregate([
        { $match: { createdBy: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: { createdBy: userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Complaint.find({ createdBy: userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('assignedTo', 'name'),
      Notification.countDocuments({ recipient: userId, read: false }),
      Complaint.countDocuments({ upvotes: userId }),
    ]);

  const byStatus = {
    Pending: 0,
    Assigned: 0,
    'In Progress': 0,
    Resolved: 0,
    Rejected: 0,
  };
  let total = 0;

  for (const row of statusAgg) {
    byStatus[row._id] = row.count;
    total += row.count;
  }

  res.status(200).json({
    success: true,
    stats: {
      total,
      pending: byStatus.Pending,
      assigned: byStatus.Assigned,
      inProgress: byStatus['In Progress'],
      resolved: byStatus.Resolved,
      rejected: byStatus.Rejected,
      unreadNotifications,
      upvotedByMe: upvotedCount,
      byCategory: categoryAgg.map((item) => ({ category: item._id, count: item.count })),
    },
    recentComplaints,
  });
});

// @desc    Smart duplicate complaint suggestions (never auto-merges)
// @route   GET /api/complaints/suggestions
// @access  Private
export const getDuplicateSuggestions = asyncHandler(async (req, res) => {
  const { title = '', category = '', building = '', floor = '', excludeId = '' } = req.query;

  const tokens = tokenize(title);
  if (tokens.length === 0 && !category && !building) {
    return res.status(200).json({ success: true, suggestions: [] });
  }

  const orConditions = [];
  if (category) orConditions.push({ category });
  if (building) orConditions.push({ 'location.building': new RegExp(escapeRegex(building), 'i') });
  if (tokens.length > 0) {
    const tokenRegex = new RegExp(tokens.map(escapeRegex).join('|'), 'i');
    orConditions.push({ title: tokenRegex });
  }

  const query = {
    isPublic: true,
    status: { $nin: ['Resolved', 'Rejected'] },
    $or: orConditions,
  };
  if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
    query._id = { $ne: excludeId };
  }

  const candidates = await Complaint.find(query)
    .sort({ createdAt: -1 })
    .limit(30)
    .select('complaintId title category priority status location upvotes upvoteCount createdAt createdBy')
    .populate('createdBy', 'name department');

  const userIdStr = req.user._id.toString();

  const scored = candidates
    .map((candidate) => {
      let score = 0;
      const candTokens = new Set(tokenize(candidate.title));
      let overlapCount = 0;
      for (const token of tokens) {
        if (candTokens.has(token)) overlapCount += 1;
      }

      if (tokens.length > 0) {
        score += Math.round((overlapCount / tokens.length) * 50);
      }
      if (category && candidate.category === category) score += 25;
      if (
        building &&
        candidate.location?.building?.toLowerCase() === building.trim().toLowerCase()
      ) {
        score += 20;
      }
      if (floor && candidate.location?.floor?.toLowerCase() === floor.trim().toLowerCase()) {
        score += 5;
      }

      return {
        _id: candidate._id,
        complaintId: candidate.complaintId,
        title: candidate.title,
        category: candidate.category,
        priority: candidate.priority,
        status: candidate.status,
        location: candidate.location,
        upvoteCount: (candidate.upvotes || []).length,
        hasUpvoted: (candidate.upvotes || []).some((id) => id.toString() === userIdStr),
        createdAt: candidate.createdAt,
        createdBy: candidate.createdBy,
        matchScore: Math.min(100, score),
      };
    })
    .filter((item) => item.matchScore >= 35)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);

  res.status(200).json({
    success: true,
    suggestions: scored,
  });
});

// @desc    Get single complaint by Mongo _id or CC-YYYY-XXXX code
// @route   GET /api/complaints/:id
// @access  Private
export const getComplaintById = asyncHandler(async (req, res) => {
  const doc = await findComplaintByIdOrCode(req.params.id);
  if (!doc) {
    throw new AppError('Complaint not found.', 404);
  }

  const isOwner = doc.createdBy.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!doc.isPublic && !isOwner && !isAdmin) {
    throw new AppError('You do not have permission to view this private complaint.', 403);
  }

  const populated = await Complaint.findById(doc._id)
    .populate('createdBy', 'name email department rollNumber role')
    .populate('assignedTo', 'name email department role')
    .populate('statusHistory.updatedBy', 'name role');

  const feedback = await Feedback.findOne({ complaint: doc._id }).populate(
    'student',
    'name department'
  );

  const obj = populated.toObject();
  obj.hasUpvoted = (obj.upvotes || []).some((id) => id.toString() === req.user._id.toString());
  obj.upvoteCount = (obj.upvotes || []).length;
  obj.feedback = feedback || null;

  res.status(200).json({
    success: true,
    complaint: obj,
  });
});

// @desc    Update complaint (student edits own Pending; admin manages status/priority/assignee/note)
// @route   PUT /api/complaints/:id
// @access  Private
export const updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await findComplaintByIdOrCode(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = complaint.createdBy.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    throw new AppError('You do not have permission to update this complaint.', 403);
  }

  const notificationsToSend = [];
  const logDetails = [];

  if (!isAdmin) {
    // Students can only edit their own complaint while Pending
    if (complaint.status !== 'Pending') {
      throw new AppError('Only Pending complaints can be edited by the student.', 400);
    }

    const { title, description, category, priority, isPublic } = req.body;
    const loc = parseLocationInput(req.body.location, req.body);

    if (title !== undefined) complaint.title = title.trim();
    if (description !== undefined) complaint.description = description.trim();
    if (category !== undefined) complaint.category = category;
    if (priority !== undefined) complaint.priority = priority;
    if (isPublic !== undefined) complaint.isPublic = Boolean(isPublic);

    if (loc && Object.keys(loc).length > 0) {
      if (loc.building !== undefined) complaint.location.building = String(loc.building).trim();
      if (loc.block !== undefined) complaint.location.block = String(loc.block).trim();
      if (loc.floor !== undefined) complaint.location.floor = String(loc.floor).trim();
      if (loc.roomType !== undefined) complaint.location.roomType = String(loc.roomType).trim();
      if (loc.roomNumber !== undefined) complaint.location.roomNumber = String(loc.roomNumber).trim();
      if (loc.details !== undefined) complaint.location.details = String(loc.details).trim();
    }

    logDetails.push(`Student updated complaint ${complaint.complaintId}`);
  } else {
    // Admin updates: status, priority, assignedTo, resolutionNote
    const { status, priority, assignedTo, resolutionNote, note } = req.body;
    const prevStatus = complaint.status;
    const prevPriority = complaint.priority;
    const prevAssignee = complaint.assignedTo ? complaint.assignedTo.toString() : null;

    if (priority && priority !== prevPriority) {
      complaint.priority = priority;
      logDetails.push(`Priority changed ${prevPriority} → ${priority}`);
    }

    if (assignedTo !== undefined) {
      if (!assignedTo) {
        complaint.assignedTo = null;
      } else {
        const assignee = await User.findById(assignedTo).select('name role isActive');
        if (!assignee) {
          throw new AppError('Assigned staff/admin account not found.', 404);
        }
        complaint.assignedTo = assignee._id;
        if (prevAssignee !== assignee._id.toString()) {
          logDetails.push(`Assigned to ${assignee.name}`);
          // Automatically advance Pending → Assigned if admin assigned without changing status
          if (!status && complaint.status === 'Pending') {
            complaint.status = 'Assigned';
          }
          notificationsToSend.push({
            recipient: complaint.createdBy,
            title: `${complaint.complaintId} Assigned`,
            message: `Your complaint "${complaint.title}" has been assigned to ${assignee.name}.`,
            type: 'assignment',
            relatedComplaint: complaint._id,
          });
        }
      }
    }

    if (resolutionNote !== undefined) {
      complaint.resolutionNote = resolutionNote.trim();
    }

    if (status && status !== prevStatus) {
      complaint.status = status;
      if (status === 'Resolved') {
        complaint.resolvedAt = new Date();
      } else {
        complaint.resolvedAt = null;
      }
      logDetails.push(`Status changed ${prevStatus} → ${status}`);
    }

    if (complaint.status !== prevStatus) {
      const historyNote =
        note?.trim() ||
        (complaint.status === 'Resolved'
          ? complaint.resolutionNote || 'Complaint marked as Resolved.'
          : complaint.status === 'Rejected'
            ? complaint.resolutionNote || 'Complaint was reviewed and Rejected.'
            : `Status updated to ${complaint.status}.`);

      complaint.statusHistory.push({
        status: complaint.status,
        note: historyNote,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });

      notificationsToSend.push({
        recipient: complaint.createdBy,
        title:
          complaint.status === 'Resolved'
            ? `${complaint.complaintId} Resolved`
            : complaint.status === 'Rejected'
              ? `${complaint.complaintId} Rejected`
              : `${complaint.complaintId} Status Updated`,
        message:
          complaint.status === 'Resolved'
            ? `Your complaint "${complaint.title}" has been resolved. You can now rate the resolution.`
            : complaint.status === 'Rejected'
              ? `Your complaint "${complaint.title}" was rejected.${complaint.resolutionNote ? ` Reason: ${complaint.resolutionNote}` : ''}`
              : `Your complaint "${complaint.title}" is now "${complaint.status}".`,
        type: complaint.status === 'Resolved' ? 'resolved' : 'status_update',
        relatedComplaint: complaint._id,
      });
    }
  }

  await complaint.save();

  if (logDetails.length > 0) {
    await logActivity({
      actor: req.user._id,
      action: isAdmin ? 'COMPLAINT_UPDATED_ADMIN' : 'COMPLAINT_EDITED_STUDENT',
      complaint: complaint._id,
      details: `${complaint.complaintId}: ${logDetails.join(' | ')}`,
    });
  }

  if (notificationsToSend.length > 0) {
    await Promise.all(notificationsToSend.map((n) => createNotification(n)));
  }

  const populated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email department rollNumber role')
    .populate('assignedTo', 'name email department role')
    .populate('statusHistory.updatedBy', 'name role');

  const obj = populated.toObject();
  obj.hasUpvoted = (obj.upvotes || []).some((id) => id.toString() === req.user._id.toString());
  obj.upvoteCount = (obj.upvotes || []).length;

  res.status(200).json({
    success: true,
    message: 'Complaint updated successfully.',
    complaint: obj,
  });
});

// @desc    Delete complaint (student owns Pending; admin can delete any)
// @route   DELETE /api/complaints/:id
// @access  Private
export const deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await findComplaintByIdOrCode(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = complaint.createdBy.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    throw new AppError('You do not have permission to delete this complaint.', 403);
  }

  if (!isAdmin && complaint.status !== 'Pending') {
    throw new AppError('Only Pending complaints can be deleted by the student.', 400);
  }

  const code = complaint.complaintId;
  const id = complaint._id;

  await Promise.all([
    Complaint.findByIdAndDelete(id),
    Notification.deleteMany({ relatedComplaint: id }),
    Feedback.deleteMany({ complaint: id }),
    ActivityLog.create({
      actor: req.user._id,
      action: 'COMPLAINT_DELETED',
      complaint: null,
      details: `Deleted complaint ${code}: ${complaint.title}`,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: `Complaint ${code} deleted successfully.`,
  });
});

// @desc    Toggle upvote on a complaint (duplicate-safe, allows vote removal)
// @route   POST /api/complaints/:id/upvote
// @access  Private
export const toggleUpvote = asyncHandler(async (req, res) => {
  const complaint = await findComplaintByIdOrCode(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  if (!complaint.isPublic && complaint.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You cannot upvote a private complaint.', 403);
  }

  const userId = req.user._id;
  const alreadyUpvoted = complaint.upvotes.some((id) => id.toString() === userId.toString());

  let updated;
  if (alreadyUpvoted) {
    updated = await Complaint.findOneAndUpdate(
      { _id: complaint._id },
      { $pull: { upvotes: userId } },
      { new: true }
    );
  } else {
    updated = await Complaint.findOneAndUpdate(
      { _id: complaint._id },
      { $addToSet: { upvotes: userId } },
      { new: true }
    );
  }

  // Keep upvoteCount strictly synchronized with actual unique upvotes array length
  const exactCount = updated.upvotes.length;
  if (updated.upvoteCount !== exactCount) {
    updated.upvoteCount = exactCount;
    await updated.save();
  }

  res.status(200).json({
    success: true,
    message: alreadyUpvoted ? 'Upvote removed.' : 'Complaint upvoted!',
    hasUpvoted: !alreadyUpvoted,
    upvoteCount: exactCount,
  });
});
