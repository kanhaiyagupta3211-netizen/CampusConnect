/**
 * DEVELOPMENT / TESTING SEED SCRIPT ONLY
 * ---------------------------------------------------------------------------
 * Usage:
 *   cd server
 *   node utils/seed.js
 *
 * Reads MONGO_URI from server/.env and creates sample development records:
 *   - 1 Admin account  (env: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
 *   - 2 Student accounts
 *   - 6 realistic campus complaints across statuses, categories, & buildings
 *   - Sample notifications, feedback on resolved complaints, & activity logs
 *
 * This script is NEVER imported or executed by server.js in production.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import Feedback from '../models/Feedback.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateComplaintId } from './generateComplaintId.js';

dotenv.config();

const runSeed = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri === 'your_mongodb_atlas_connection_string') {
    console.error('[Seed] MONGO_URI is missing in server/.env. Aborting seed.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log('[Seed] Connected to MongoDB.');

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@campusconnect.edu').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Campus Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      department: 'Administration',
      rollNumber: 'ADMIN-01',
    });
    console.log(`[Seed] Created admin account: ${adminEmail}`);
  } else {
    console.log(`[Seed] Admin account already exists: ${adminEmail}`);
  }

  const studentSeeds = [
    {
      name: 'Aarav Sharma',
      email: 'aarav.student@campusconnect.edu',
      password: 'Password@123',
      department: 'CSE Data Science',
      rollNumber: 'DS2025014',
    },
    {
      name: 'Priya Verma',
      email: 'priya.student@campusconnect.edu',
      password: 'Password@123',
      department: 'Information Technology',
      rollNumber: 'IT2025029',
    },
  ];

  const students = [];
  for (const data of studentSeeds) {
    let student = await User.findOne({ email: data.email });
    if (!student) {
      student = await User.create({ ...data, role: 'student' });
      console.log(`[Seed] Created student account: ${data.email}`);
    }
    students.push(student);
  }

  const existingCount = await Complaint.countDocuments();
  if (existingCount > 0) {
    console.log(`[Seed] ${existingCount} complaints already exist. Skipping sample complaints.`);
    await mongoose.disconnect();
    return;
  }

  const now = Date.now();
  const daysAgo = (days) => new Date(now - days * 24 * 60 * 60 * 1000);

  const sampleComplaints = [
    {
      title: 'Projector flickering in CS Lab 302',
      description:
        'The ceiling-mounted projector keeps blinking every few minutes during Data Science lectures, making code unreadable.',
      category: 'Lab Equipment',
      priority: 'High',
      status: 'In Progress',
      location: {
        building: 'Computer Science Block',
        block: 'Block B',
        floor: '3rd Floor',
        roomType: 'Laboratory',
        roomNumber: 'CS-302',
        details: 'Front ceiling mount near faculty desk',
      },
      createdBy: students[0]._id,
      assignedTo: admin._id,
      upvotes: [students[0]._id, students[1]._id],
      createdAt: daysAgo(12),
    },
    {
      title: 'Wi-Fi drops frequently on 2nd floor reading hall',
      description:
        'Students lose internet connection every 10–15 minutes while accessing LMS resources and research journals.',
      category: 'Internet / Wi-Fi',
      priority: 'High',
      status: 'Assigned',
      location: {
        building: 'Central Library',
        block: 'Main',
        floor: '2nd Floor',
        roomType: 'Reading Hall',
        roomNumber: 'RH-201',
        details: 'East wing study desks',
      },
      createdBy: students[1]._id,
      assignedTo: admin._id,
      upvotes: [students[0]._id, students[1]._id],
      createdAt: daysAgo(9),
    },
    {
      title: 'Broken ceiling fan in Classroom A-104',
      description:
        'The middle ceiling fan makes loud rattling sounds and stops rotating intermittently during afternoon classes.',
      category: 'Electrical',
      priority: 'Medium',
      status: 'Resolved',
      location: {
        building: 'Academic Block A',
        block: 'Block A',
        floor: '1st Floor',
        roomType: 'Classroom',
        roomNumber: 'A-104',
        details: 'Center row',
      },
      createdBy: students[0]._id,
      assignedTo: admin._id,
      upvotes: [students[1]._id],
      resolutionNote: 'Replaced faulty capacitor and tightened mounting bracket.',
      resolvedAt: daysAgo(20),
      createdAt: daysAgo(22),
    },
    {
      title: 'Water leakage near washroom corridor',
      description:
        'Continuous dripping from the overhead pipe is making the corridor floor slippery near the staircase.',
      category: 'Plumbing',
      priority: 'Urgent',
      status: 'Pending',
      location: {
        building: 'Academic Block B',
        block: 'Block B',
        floor: 'Ground Floor',
        roomType: 'Washroom',
        roomNumber: 'W-02',
        details: 'Adjacent to main staircase',
      },
      createdBy: students[1]._id,
      assignedTo: null,
      upvotes: [students[0]._id],
      createdAt: daysAgo(2),
    },
    {
      title: 'Damaged study chairs in Innovation Lab',
      description:
        'Three rolling chairs near the robotics bench have broken armrests and unstable hydraulic cylinders.',
      category: 'Furniture',
      priority: 'Low',
      status: 'Resolved',
      location: {
        building: 'Innovation Lab Complex',
        block: 'West Wing',
        floor: '1st Floor',
        roomType: 'Laboratory',
        roomNumber: 'IL-105',
        details: 'Robotics workbench area',
      },
      createdBy: students[0]._id,
      assignedTo: admin._id,
      upvotes: [],
      resolutionNote: 'Replaced all three chairs with newly inspected seating units.',
      resolvedAt: daysAgo(35),
      createdAt: daysAgo(38),
    },
    {
      title: 'Overflowing waste bins behind cafeteria seating',
      description:
        'The outdoor dustbins remain full by late afternoon and need more frequent evening clearance.',
      category: 'Cleanliness',
      priority: 'Medium',
      status: 'Pending',
      location: {
        building: 'Cafeteria',
        block: 'Outdoor',
        floor: 'Outdoor',
        roomType: 'Common Area',
        roomNumber: 'EXT-01',
        details: 'Rear courtyard seating',
      },
      createdBy: students[1]._id,
      assignedTo: null,
      upvotes: [students[1]._id],
      createdAt: daysAgo(1),
    },
  ];

  for (const item of sampleComplaints) {
    const complaintId = await generateComplaintId();
    const history = [
      {
        status: 'Pending',
        note: 'Complaint submitted by student.',
        updatedBy: item.createdBy,
        updatedAt: item.createdAt,
      },
    ];
    if (['Assigned', 'In Progress', 'Resolved'].includes(item.status)) {
      history.push({
        status: 'Assigned',
        note: 'Assigned to Campus Administrator for review.',
        updatedBy: admin._id,
        updatedAt: new Date(item.createdAt.getTime() + 6 * 60 * 60 * 1000),
      });
    }
    if (['In Progress', 'Resolved'].includes(item.status)) {
      history.push({
        status: 'In Progress',
        note: 'Maintenance team started inspection.',
        updatedBy: admin._id,
        updatedAt: new Date(item.createdAt.getTime() + 18 * 60 * 60 * 1000),
      });
    }
    if (item.status === 'Resolved') {
      history.push({
        status: 'Resolved',
        note: item.resolutionNote,
        updatedBy: admin._id,
        updatedAt: item.resolvedAt,
      });
    }

    const complaint = await Complaint.create({
      complaintId,
      title: item.title,
      description: item.description,
      category: item.category,
      priority: item.priority,
      status: item.status,
      location: item.location,
      createdBy: item.createdBy,
      assignedTo: item.assignedTo,
      upvotes: item.upvotes,
      upvoteCount: item.upvotes.length,
      resolutionNote: item.resolutionNote || '',
      resolvedAt: item.resolvedAt || null,
      statusHistory: history,
      createdAt: item.createdAt,
      updatedAt: item.resolvedAt || item.createdAt,
    });

    await ActivityLog.create({
      actor: item.createdBy,
      action: 'COMPLAINT_CREATED',
      complaint: complaint._id,
      details: `Submitted complaint ${complaintId}: ${item.title}`,
    });

    if (item.status === 'Resolved') {
      await Notification.create({
        recipient: item.createdBy,
        title: `Complaint ${complaintId} Resolved`,
        message: `${item.title} has been resolved. Share your feedback!`,
        type: 'resolved',
        relatedComplaint: complaint._id,
      });

      await Feedback.create({
        complaint: complaint._id,
        student: item.createdBy,
        rating: 5,
        comment: 'Quick and effective fix. Thank you campus maintenance team!',
      });
    } else if (item.status === 'In Progress') {
      await Notification.create({
        recipient: item.createdBy,
        title: `Work Started on ${complaintId}`,
        message: `Your complaint "${item.title}" is now In Progress.`,
        type: 'status_update',
        relatedComplaint: complaint._id,
      });
    }
  }

  console.log('[Seed] Sample complaints, notifications, feedback, and activity logs created.');
  console.log('[Seed] Note: Change default passwords before deploying anywhere public.');
  await mongoose.disconnect();
};

runSeed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
