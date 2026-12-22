/**
 * Comprehensive Automated Integration & Security Tests for CampusConnect API
 * ---------------------------------------------------------------------------
 * Runs against an isolated in-memory MongoDB engine (mongodb-memory-server)
 * so tests are 100% reproducible, exercise real Mongoose schemas, indexes,
 * bcrypt hashing, JWT auth, RBAC, Multer upload validation, atomic upvotes,
 * duplicate suggestions, notifications, feedback, activity logs, and
 * MongoDB aggregation analytics — WITHOUT polluting any live Atlas database.
 *
 * Usage:
 *   npm --prefix server test
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_only_jwt_secret_for_automated_verification_2026';
process.env.JWT_EXPIRES_IN = '1h';

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: Complaint } = await import('../models/Complaint.js');
const { default: Feedback } = await import('../models/Feedback.js');

let mongoServer;
let studentToken;
let student2Token;
let adminToken;
let studentId;
let adminId;
let createdComplaintId;
let createdComplaintCode;
let privateComplaintId;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    User.init(),
    Complaint.init(),
    Feedback.init(),
  ]);

  // Provision an admin account directly in the test DB (never via public register!)
  const admin = await User.create({
    name: 'Test Admin',
    email: 'admin@test.edu',
    password: 'AdminPassword123',
    role: 'admin',
    department: 'Administration',
  });
  adminId = admin._id.toString();

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.edu',
    password: 'AdminPassword123',
  });
  adminToken = adminLogin.body.token;
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('CampusConnect Health & Meta', () => {
  it('GET /api/health returns connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('GET /api/meta returns constants and real public counts', async () => {
    const res = await request(app).get('/api/meta');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.constants.categories));
    assert.ok(Array.isArray(res.body.constants.buildings));
    assert.equal(res.body.publicStats.totalComplaints, 0);
  });
});

describe('Authentication, Profile & RBAC Security', () => {
  it('registers student and ignores attempted admin role escalation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Riya Patel',
      email: 'riya@test.edu',
      password: 'Password123',
      role: 'admin', // attacker tries to escalate privilege!
      department: 'CSE Data Science',
      rollNumber: 'DS2025001',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'student');
    assert.equal(res.body.user.password, undefined);
    assert.ok(res.body.token);
    studentToken = res.body.token;
    studentId = res.body.user.id;
  });

  it('registers a second student for cross-user tests', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Kabir Verma',
      email: 'kabir@test.edu',
      password: 'Password123',
      department: 'IT',
      rollNumber: 'IT2025008',
    });
    assert.equal(res.status, 201);
    student2Token = res.body.token;
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate Riya',
      email: 'riya@test.edu',
      rollNumber: 'DS2025998',
      password: 'Password123',
    });
    assert.equal(res.status, 409);
  });

  it('rejects duplicate roll number registration with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Another Student',
      email: 'another@test.edu',
      rollNumber: 'ds2025001', // case-insensitive duplicate of Riya's rollNumber
      password: 'Password123',
    });
    assert.equal(res.status, 409);
  });

  it('rejects missing roll number or invalid email with 400', async () => {
    const missingRoll = await request(app).post('/api/auth/register').send({
      name: 'No Roll',
      email: 'noroll@test.edu',
      password: 'Password123',
    });
    assert.equal(missingRoll.status, 400);

    const badEmail = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      rollNumber: 'DS2025777',
      password: 'Password123',
    });
    assert.equal(badEmail.status, 400);
  });

  it('rejects wrong password with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'riya@test.edu',
      password: 'WrongPassword',
    });
    assert.equal(res.status, 401);
  });

  it('rejects unauthenticated access to protected route with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('returns current profile without exposing password', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'riya@test.edu');
    assert.equal(res.body.user.password, undefined);
  });

  it('updates profile safely without allowing role escalation or duplicate roll number', async () => {
    const res = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Riya P.', role: 'admin' });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.name, 'Riya P.');
    assert.equal(res.body.user.role, 'student');

    const dupRoll = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rollNumber: 'IT2025008' });
    assert.equal(dupRoll.status, 409);
  });

  it('blocks student from admin analytics/users/activity/feedback endpoints with 403', async () => {
    const endpoints = ['/api/analytics/overview', '/api/users', '/api/activity-logs', '/api/feedback'];
    for (const url of endpoints) {
      const res = await request(app).get(url).set('Authorization', `Bearer ${studentToken}`);
      assert.equal(res.status, 403, `Expected 403 for student accessing ${url}`);
    }
  });
});

describe('Complaints CRUD, Duplicates, Upvotes & Timeline', () => {
  it('creates a public complaint with unique CC-YYYY-XXXX ID and initial statusHistory', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('title', 'Projector flickering in CS Lab 302')
      .field('description', 'The overhead projector blinks every two minutes during lectures.')
      .field('category', 'Lab Equipment')
      .field('priority', 'High')
      .field(
        'location',
        JSON.stringify({
          building: 'Computer Science Block',
          block: 'Block B',
          floor: '3rd Floor',
          roomType: 'Laboratory',
          roomNumber: 'CS-302',
        })
      );

    assert.equal(res.status, 201);
    assert.match(res.body.complaint.complaintId, /^CC-\d{4}-\d{4}$/);
    assert.equal(res.body.complaint.status, 'Pending');
    assert.equal(res.body.complaint.statusHistory.length, 1);
    createdComplaintId = res.body.complaint._id;
    createdComplaintCode = res.body.complaint.complaintId;
  });

  it('rejects non-image uploads via Multer fileFilter', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('title', 'Test invalid file')
      .field('description', 'Testing that non-image uploads are rejected cleanly.')
      .field('category', 'Other')
      .field('location', JSON.stringify({ building: 'Central Library' }))
      .attach('images', Buffer.from('not an image'), {
        filename: 'malware.exe',
        contentType: 'application/octet-stream',
      });
    assert.equal(res.status, 400);
  });

  it('creates a private complaint and prevents another student from viewing it', async () => {
    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Private hostel locker issue',
        description: 'My personal hostel locker key broke inside the lock cylinder.',
        category: 'Hostel',
        priority: 'Medium',
        isPublic: false,
        location: { building: 'Girls Hostel', floor: '2nd Floor', roomType: 'Hostel Room', roomNumber: 'G-204' },
      });
    assert.equal(createRes.status, 201);
    privateComplaintId = createRes.body.complaint._id;

    const otherView = await request(app)
      .get(`/api/complaints/${privateComplaintId}`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(otherView.status, 403);

    const adminView = await request(app)
      .get(`/api/complaints/${privateComplaintId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminView.status, 200);
  });

  it('suggests similar complaints without auto-merging', async () => {
    const res = await request(app)
      .get('/api/complaints/suggestions')
      .set('Authorization', `Bearer ${student2Token}`)
      .query({
        title: 'Projector not working in Lab 302',
        category: 'Lab Equipment',
        building: 'Computer Science Block',
        floor: '3rd Floor',
      });
    assert.equal(res.status, 200);
    assert.ok(res.body.suggestions.length >= 1);
    assert.equal(res.body.suggestions[0].complaintId, createdComplaintCode);
    assert.ok(res.body.suggestions[0].matchScore >= 35);
  });

  it('toggles upvote safely, prevents duplicate votes, and supports vote removal', async () => {
    const firstVote = await request(app)
      .post(`/api/complaints/${createdComplaintId}/upvote`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(firstVote.status, 200);
    assert.equal(firstVote.body.hasUpvoted, true);
    assert.equal(firstVote.body.upvoteCount, 1);

    // Second toggle removes vote cleanly
    const removeVote = await request(app)
      .post(`/api/complaints/${createdComplaintId}/upvote`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(removeVote.status, 200);
    assert.equal(removeVote.body.hasUpvoted, false);
    assert.equal(removeVote.body.upvoteCount, 0);

    // Re-upvote once for analytics assertions
    await request(app)
      .post(`/api/complaints/${createdComplaintId}/upvote`)
      .set('Authorization', `Bearer ${student2Token}`);
  });

  it('blocks feedback before complaint is Resolved', async () => {
    const res = await request(app)
      .post(`/api/feedback/${createdComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 5, comment: 'Too early' });
    assert.equal(res.status, 400);
  });

  it('allows admin to assign, move to Resolved, record statusHistory, and notify student', async () => {
    const assignRes = await request(app)
      .put(`/api/complaints/${createdComplaintId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: adminId, priority: 'Urgent', note: 'Assigned to AV team' });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.complaint.status, 'Assigned');
    assert.equal(assignRes.body.complaint.priority, 'Urgent');

    const progressRes = await request(app)
      .put(`/api/complaints/${createdComplaintId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'In Progress', note: 'Technician inspecting cable' });
    assert.equal(progressRes.status, 200);

    const resolveRes = await request(app)
      .put(`/api/complaints/${createdComplaintId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved', resolutionNote: 'Replaced HDMI splitter and recalibrated projector.' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.complaint.status, 'Resolved');
    assert.ok(resolveRes.body.complaint.resolvedAt);
    assert.equal(resolveRes.body.complaint.statusHistory.length, 4);
  });

  it('prevents student from deleting a Resolved complaint', async () => {
    const res = await request(app)
      .delete(`/api/complaints/${createdComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(res.status, 400);
  });

  it('allows student owner to submit feedback once after resolution and rejects duplicate feedback', async () => {
    const res = await request(app)
      .post(`/api/feedback/${createdComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 5, comment: 'Resolved very quickly!' });
    assert.equal(res.status, 201);

    const dup = await request(app)
      .post(`/api/feedback/${createdComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 4, comment: 'Duplicate review' });
    assert.equal(dup.status, 409);
  });

  it('delivers notifications and marks them read', async () => {
    const listRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.notifications.length >= 3);
    assert.ok(listRes.body.unreadCount >= 3);

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(markAll.status, 200);

    const afterRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(afterRes.body.unreadCount, 0);
  });

  it('computes real MongoDB aggregation analytics for admin', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.summary.totalComplaints, 2);
    assert.equal(res.body.summary.resolvedComplaints, 1);
    assert.equal(res.body.summary.pendingComplaints, 1);
    assert.equal(res.body.summary.totalUpvotes, 1);
    assert.equal(res.body.summary.avgRating, 5);
    assert.ok(res.body.charts.byCategory.length >= 1);
    assert.ok(res.body.charts.monthlyTrends.length >= 1);
  });

  it('lists activity logs and users for admin', async () => {
    const [logsRes, usersRes] = await Promise.all([
      request(app).get('/api/activity-logs').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`),
    ]);
    assert.equal(logsRes.status, 200);
    assert.ok(logsRes.body.logs.length >= 4);
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.body.users.length, 3);
  });

  it('returns 404 for unknown or invalid complaint IDs', async () => {
    const res = await request(app)
      .get('/api/complaints/invalid-id-xyz')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(res.status, 404);
  });

  it('prevents student from changing administrative status or resolutionNote', async () => {
    const res = await request(app)
      .put(`/api/complaints/${privateComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        status: 'Resolved',
        resolutionNote: 'Fake self-resolved note',
        assignedTo: adminId,
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.complaint.status, 'Pending');
    assert.equal(res.body.complaint.resolutionNote, '');
    assert.equal(res.body.complaint.assignedTo, null);
  });

  it('sorts complaints by urgency weight when sort=priority', async () => {
    const res = await request(app)
      .get('/api/complaints?scope=all&sort=priority')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.complaints.length >= 2);
    assert.equal(res.body.complaints[0].priority, 'Urgent');
  });

  it('allows admin to mark a complaint as Rejected and notifies the student', async () => {
    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({
        title: 'Duplicate cafeteria feedback test',
        description: 'Testing administrator rejection flow with clear reason note.',
        category: 'Other',
        priority: 'Low',
        location: { building: 'Cafeteria', floor: 'Ground Floor', roomType: 'Common Area' },
      });
    assert.equal(createRes.status, 201);
    const rejId = createRes.body.complaint._id;

    const rejectRes = await request(app)
      .put(`/api/complaints/${rejId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Rejected', resolutionNote: 'Outside campus maintenance scope.' });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.complaint.status, 'Rejected');

    const analyticsRes = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.body.summary.rejectedComplaints, 1);

    // Clean up test record
    await request(app).delete(`/api/complaints/${rejId}`).set('Authorization', `Bearer ${adminToken}`);
  });

  it('allows student to delete their own Pending complaint', async () => {
    const delRes = await request(app)
      .delete(`/api/complaints/${privateComplaintId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(delRes.status, 200);
  });

  it('verifies student stats endpoint returns accurate personal counts', async () => {
    const statsRes = await request(app)
      .get('/api/complaints/stats/my')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.stats.total, 1);
    assert.equal(statsRes.body.stats.resolved, 1);
  });
});
