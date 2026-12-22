# CampusConnect — Testing Report

> **Report Updated:** 2026-12-22  
> **Honesty Note:** All automated tests run against a real MongoDB 8.3.16 engine (`mongodb-memory-server`) isolated from Atlas. Live Atlas + Compass verification requires `server/.env` to be created locally with your real credentials.

---

## 1. Automated Backend Integration & Security Suite

Command: `npm --prefix server test`  
Engine: `node:test` + `supertest` + real MongoDB 8.3.16 (`mongodb-memory-server`)

| Test Area | Verification | Status |
| --- | --- | --- |
| Health & Metadata | `GET /api/health` returns `server: "running"`, `database: "connected"`, `databaseConnected: true`, `authConfigured: true`; `GET /api/meta` returns constants + live counts | Passed |
| Student Registration | Saves real user in MongoDB, hashes password (excluded from JSON response), ignores attempted `role: "admin"` escalation | Passed |
| Duplicate Checks | Duplicate email → `409`; duplicate roll number (case-insensitive) → `409`; duplicate roll number on profile update → `409` | Passed |
| Input Validation | Missing roll number → `400`; invalid email → `400` | Passed |
| Login & JWT Security | Valid login returns JWT; wrong password → `401`; missing token → `401` | Passed |
| RBAC Authorization | Student blocked from `/api/analytics/overview`, `/api/users`, `/api/activity-logs`, `/api/feedback` → `403` | Passed |
| Complaint CRUD & IDs | Creates complaint with unique `CC-YYYY-XXXX` ID and initial `statusHistory`; invalid/unknown ID → `404`; student can delete only own `Pending` complaint | Passed |
| File Upload Validation | Multer rejects non-image `.exe` upload with `400` | Passed |
| Privacy & Student Limits | Private complaint hidden from other students (`403`), visible to admin (`200`); student cannot change `status`, `assignedTo`, or `resolutionNote` | Passed |
| Unique Features | Smart duplicate suggestions scored without auto-merging; atomic upvote toggle & removal; urgency-weight sorting (`sort=priority`) | Passed |
| Status Flow (`Pending → Assigned → In Progress → Resolved → Rejected`) | Admin transitions append `statusHistory`, set `resolvedAt`, create notifications; `Rejected` updates analytics & notifies student | Passed |
| Notifications & Feedback | Mark-all-read sets `unreadCount: 0`; feedback blocked before `Resolved` (`400`), allowed once after (`201`), duplicate blocked (`409`) | Passed |
| Analytics & Logs | MongoDB aggregation pipelines return exact live totals, `avgRating`, `byCategory`, `monthlyTrends`, `rejectedComplaints`; activity logs & users listed | Passed |

---

## 2. Frontend Build & Proxy Verification

| Check | Command / Action | Result |
| --- | --- | --- |
| Vite production build | `npm --prefix client run build` | Passed (0 errors) |
| Vite proxy when backend is stopped | `GET http://localhost:5179/api/health` | Returns clean JSON `503` (`BACKEND_UNREACHABLE`) instead of empty `500` |
| Backend disconnected guard | `POST /api/auth/register` and `/login` with no `server/.env` | Fast-fail JSON `503` in `< 1 ms` (no 10s hang) |

---

## 3. Manual Verification Pending (Requires Your `server/.env`)

- [ ] Add real `MONGO_URI` and `JWT_SECRET` in `server/.env`
- [ ] Confirm `GET http://localhost:5173/api/health` shows `"databaseConnected": true` and `"databaseName": "campusconnect"`
- [ ] Register a student through `http://localhost:5173/register` and inspect the hashed record in **MongoDB Compass → `campusconnect` → `users`**
- [ ] Log in, submit a complaint, restart the backend server, and confirm data persists
- [ ] Seed dev admin (`npm --prefix server run seed`), log in as admin, update complaint status, and verify student notification + feedback in browser and Compass
