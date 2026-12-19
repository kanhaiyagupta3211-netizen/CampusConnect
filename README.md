# CampusConnect

**Smart Campus Service & Complaint Management Platform**

A full-stack **MERN** web application built for colleges where students can report campus infrastructure issues, avoid duplicates via smart suggestions, upvote shared concerns, track real-time resolution timelines, receive notifications, and rate completed fixes — while administrators manage assignments, monitor activity logs, and explore live analytics computed with MongoDB aggregation pipelines.

---

## Key Features

### Student Portal
- **Secure Authentication:** Registration (strictly `student` role), login, logout, profile management, and password change powered by JWT and `bcryptjs`.
- **Personalized Dashboard:** Live statistics (`Total`, `Pending`, `In Progress`, `Resolved`), status breakdown chart, recent complaints, and notification preview.
- **Structured Complaint Submission:** Category, priority, building, block, floor, space type, room number, landmark details, visibility toggle, and up to 4 image uploads (JPG/PNG/WEBP, max 5 MB each).
- **Smart Duplicate Suggestions:** Real-time debounced suggestions based on title keywords, category, building, and floor — never auto-merges complaints.
- **Community Upvotes:** Toggleable upvotes on public campus complaints with duplicate-vote prevention in MongoDB.
- **Visual Tracking Timeline:** `Pending → Assigned → In Progress → Resolved` stepper with timestamped update notes.
- **Notification Center & Resolution Feedback:** Unread alerts on every update plus 1–5 star feedback after resolution.

### Admin Command Center
- **Role-Protected Access:** All admin APIs and pages are protected by server-side JWT + `authorize('admin')` middleware.
- **Complaint Management Table:** Search, filter, assign ownership, adjust priority, change status, and add resolution notes.
- **Real Analytics Dashboard (Recharts):** Monthly submitted vs. resolved trends, status distribution pie chart, category breakdown, location hotspots, priority counts, average resolution time, and satisfaction rating — 100% live MongoDB aggregation pipelines.
- **User Management, Feedback Overview & Activity Audit Trail.**

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Recharts, React Hot Toast |
| **Backend** | Node.js, Express 4, Mongoose 8, JWT, `bcryptjs`, `express-validator`, `express-rate-limit`, Helmet, CORS, Morgan, Multer |
| **Database** | MongoDB Atlas (Mongoose schemas, indexes, references, aggregation pipelines) |
| **Image Uploads** | Cloudinary (optional) with automatic local disk fallback (`server/uploads/`) for free development |
| **Testing** | Node built-in test runner (`node:test`), Supertest, `mongodb-memory-server` (isolated test DB) |
| **Deployment** | Vercel (frontend) · Render (backend) · MongoDB Atlas (database) |

---

## Project Structure

```text
CampusConnect/
├── client/                  # React + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── components/      # Reusable UI kit (Sidebar, StatCard, Modal, StatusBadge, ...)
│   │   ├── context/         # AuthContext
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Landing, Login, Register, Dashboards, Complaints, Analytics, ...
│   │   ├── services/        # Axios instance & API endpoint wrappers
│   │   └── utils/           # Campus constants & formatters
│   └── vercel.json          # SPA routing config for Vercel
├── server/                  # Node.js + Express MVC backend
│   ├── config/              # Environment loader & MongoDB connection
│   ├── controllers/         # Route handlers (Auth, Complaints, Analytics, ...)
│   ├── middleware/          # Auth, RBAC, Validation, Multer upload, Error handler
│   ├── models/              # User, Complaint, Notification, Feedback, ActivityLog
│   ├── routes/              # REST API routers
│   ├── services/            # ActivityLog, Notification, Upload (Cloudinary/local)
│   ├── tests/               # Automated integration & security test suite
│   ├── utils/               # Constants, AppError, Token/ID generators, Dev Seed script
│   ├── app.js               # Express app configuration
│   └── server.js            # DB connect + HTTP listener
├── docs/
│   ├── PROJECT_AUDIT.md     # Complete initial repository audit
│   ├── API_DOCUMENTATION.md # Full REST API reference
│   └── LEARNING_NOTES.md    # Beginner-friendly English + Hinglish study & viva notes
├── render.yaml              # Render backend blueprint
└── .env.example             # Root environment template
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and fill in your real values (never commit `.env`):
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```
*(Optional: if Cloudinary variables are left as placeholders, complaint images automatically save locally under `server/uploads/` during development.)*

### 3. Optional: Seed Development Data
After setting `MONGO_URI` in `server/.env`:
```bash
npm --prefix server run seed
```
This creates 1 admin account (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` or `admin@campusconnect.edu` / `Admin@12345`), 2 sample students, and 6 sample complaints with notifications, feedback, and logs. **Never use default seed passwords in production.**

### 4. Run Backend & Frontend
Terminal 1 (Backend on `http://localhost:5000`):
```bash
npm --prefix server run dev
```
Terminal 2 (Frontend on `http://localhost:5173`):
```bash
npm --prefix client run dev
```

---

## Testing & Verification

Run the automated backend integration & security test suite (uses an isolated in-memory MongoDB engine so your Atlas data is never touched):
```bash
npm --prefix server test
```

Build the frontend for production:
```bash
npm --prefix client run build
```

---

## Deployment Guide

### MongoDB Atlas (Free M0 Tier)
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user and whitelist network access (`0.0.0.0/0` for Render dynamic IPs or specific IPs).
3. Copy your SRV connection string into `MONGO_URI`.

### Render (Backend)
1. Connect this GitHub repository to Render and use the included `render.yaml` (root directory: `server`).
2. Add `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), and optional Cloudinary keys in Render's Environment tab.
3. Render health check uses `/api/health`.

### Vercel (Frontend)
1. Import this repository in Vercel and set **Root Directory** to `client`.
2. Add environment variable `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
3. `client/vercel.json` handles SPA client-side routing automatically.

---

## Documentation
- [Project Audit](docs/PROJECT_AUDIT.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Learning Notes & Viva Prep (English + Hinglish)](docs/LEARNING_NOTES.md)
