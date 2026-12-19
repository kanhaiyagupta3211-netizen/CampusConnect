import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  ROOM_TYPES,
} from '../utils/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'History note cannot exceed 500 characters'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    originalName: { type: String, default: '' },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: 'Invalid complaint category',
      },
    },
    priority: {
      type: String,
      enum: {
        values: COMPLAINT_PRIORITIES,
        message: 'Invalid priority level',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: COMPLAINT_STATUSES,
        message: 'Invalid complaint status',
      },
      default: 'Pending',
    },
    location: {
      building: {
        type: String,
        required: [true, 'Building name is required'],
        trim: true,
        maxlength: [100, 'Building name cannot exceed 100 characters'],
      },
      block: {
        type: String,
        trim: true,
        default: '',
        maxlength: [50, 'Block cannot exceed 50 characters'],
      },
      floor: {
        type: String,
        trim: true,
        default: 'Ground Floor',
        maxlength: [40, 'Floor cannot exceed 40 characters'],
      },
      roomType: {
        type: String,
        enum: ROOM_TYPES,
        default: 'Classroom',
      },
      roomNumber: {
        type: String,
        trim: true,
        default: '',
        maxlength: [40, 'Room number cannot exceed 40 characters'],
      },
      details: {
        type: String,
        trim: true,
        default: '',
        maxlength: [200, 'Location details cannot exceed 200 characters'],
      },
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: 'Maximum 4 images allowed per complaint',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    upvotes: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      default: [],
    },
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    resolutionNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Resolution note cannot exceed 1000 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Helpful indexes for filtering, sorting, and duplicate discovery
complaintSchema.index({ createdBy: 1, createdAt: -1 });
complaintSchema.index({ status: 1, category: 1, priority: 1 });
complaintSchema.index({ 'location.building': 1, category: 1 });
complaintSchema.index({ upvoteCount: -1, createdAt: -1 });
complaintSchema.index({ title: 'text', description: 'text', 'location.building': 'text' });

const Complaint = mongoose.model('Complaint', complaintSchema);
export default Complaint;
