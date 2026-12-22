# CampusConnect — MongoDB Atlas & Compass Complete Guide

> Step-by-step setup guide for a second-year B.Tech CSE Data Science student.  
> **Security Rule:** Never share your MongoDB password or commit `server/.env` to GitHub.

---

## 1. Database Architecture Overview

CampusConnect uses **MongoDB Atlas** (cloud NoSQL database) connected through **Mongoose** (Node.js ODM):

| Collection | Mongoose Model | Key Fields & Indexes |
| --- | --- | --- |
| `users` | `server/models/User.js` | `name`, `email` (**unique**), `rollNumber` (**partial unique**), `department`, `password` (**bcrypt hashed**, `select: false`), `role` (`student`/`admin`), `isActive`, `createdAt`/`updatedAt` |
| `complaints` | `server/models/Complaint.js` | `complaintId` (**unique** `CC-YYYY-XXXX`), `title`, `description`, `category`, `priority`, `status` (`Pending`, `Assigned`, `In Progress`, `Resolved`, `Rejected`), structured `location`, `images`, `createdBy` (ref `User`), `assignedTo` (ref `User`), `upvotes` (`[ObjectId]`), `upvoteCount`, `resolutionNote`, `resolvedAt`, `statusHistory`, `isPublic`, text & compound indexes |
| `notifications` | `server/models/Notification.js` | `recipient` (ref `User`), `title`, `message`, `type`, `read`, `relatedComplaint` (ref `Complaint`), compound index `{ recipient: 1, read: 1, createdAt: -1 }` |
| `feedbacks` | `server/models/Feedback.js` | `complaint` (ref `Complaint`), `student` (ref `User`), `rating` (1–5), `comment`, **unique compound index** `{ complaint: 1, student: 1 }` |
| `activitylogs` | `server/models/ActivityLog.js` | `actor` (ref `User`), `action`, `complaint` (ref `Complaint`), `details`, `createdAt` |
| `counters` | `server/utils/generateComplaintId.js` | Internal atomic sequence (`_id: "complaint_2026"`, `seq`) guaranteeing unique `CC-YYYY-XXXX` IDs even after deletions |

---

## 2. Step-by-Step: Create Free MongoDB Atlas Cluster (M0)

1. Open [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and click **Try Free** / **Sign In**.
2. Create a new project named **`CampusConnect`**.
3. Click **Build a Database** → choose **M0 FREE** → select a region closest to you (e.g., **Mumbai / ap-south-1**) → click **Create Deployment**.
4. **Create Database User** (under *Security → Database Access*):
   - Authentication Method: **Password**
   - Username: e.g. `campusconnect_user`
   - Password: click **Autogenerate Secure Password** (avoid `@`, `:`, `/`, `?`, `#` characters, or URL-encode them!)
   - Role: **Read and write to any database**
   - Click **Add User**.
5. **Allow Network Access** (under *Security → Network Access*):
   - Click **Add IP Address**.
   - For local testing click **Add Current IP Address** (or **Allow Access from Anywhere** `0.0.0.0/0` when deploying to Render later).
   - Click **Confirm**.
6. **Get Your Connection String**:
   - Click **Database** → **Connect** on your M0 cluster.
   - Choose **Drivers** → Node.js.
   - Copy the SRV string. It looks like:
     ```text
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```
   - **Important:** Replace `<password>` with your real database user password and add the database name **`campusconnect`** right before `?`:
     ```text
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/campusconnect?retryWrites=true&w=majority
     ```

---

## 3. Configure `server/.env` (Local Only — Gitignored)

1. In VS Code, copy `server/.env.example` and save it as **`server/.env`**.
2. Fill in your real values (keep quotes off):
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/campusconnect?retryWrites=true&w=majority
   JWT_SECRET=paste_a_long_random_secret_at_least_32_characters
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```
   *(Tip: To generate a strong `JWT_SECRET` in PowerShell, run: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*
3. Verify `.gitignore` excludes `server/.env` (it already does — confirm with `git status` that `server/.env` does **not** appear).

---

## 4. Start Both Servers & Verify Connection

**Terminal 1 (Backend):**
```powershell
npm --prefix server run dev
```
Expected logs:
```text
[MongoDB] Connection established (database: campusconnect).
[MongoDB] Connected successfully: cluster0.xxxxx.mongodb.net / DB: campusconnect
[Server] CampusConnect API running in development mode on http://localhost:5000
[Server] Health check: http://localhost:5000/api/health
```

**Terminal 2 (Frontend):**
```powershell
npm --prefix client run dev
```

Open **`http://localhost:5173/api/health`** in your browser. You should see:
```json
{
  "success": true,
  "service": "CampusConnect API",
  "status": "ok",
  "server": "running",
  "database": "connected",
  "databaseConnected": true,
  "databaseName": "campusconnect",
  "authConfigured": true
}
```

*(Optional — provision a dev Admin account securely once `server/.env` works):*
```powershell
$env:SEED_ADMIN_EMAIL="admin@college.edu"
$env:SEED_ADMIN_PASSWORD="YourStrongPasswordHere"
npm --prefix server run seed
```

---

## 5. Verify Data Inside MongoDB Compass

1. Open **MongoDB Compass** on your laptop.
2. Click **+ Add new connection**.
3. Paste your exact `MONGO_URI` (the same string stored in `server/.env`) and name the connection **`CampusConnect Atlas`**.
4. Click **Save & Connect**.
5. In the left sidebar, click the **`campusconnect`** database.
   *(Note: Collections appear automatically as soon as the app writes real documents — do **not** create fake records manually in Compass!)*
6. **Verify Registration:**
   - Open `http://localhost:5173/register` and register a real student account.
   - In Compass, refresh and open **`campusconnect → users`**.
   - Confirm your student document exists with:
     - `email` in lowercase
     - `rollNumber` in uppercase
     - `role: "student"`
     - `password` stored as a **`$2b$10$...` bcrypt hash** (never plain text!)
7. **Verify Complaint Submission:**
   - Sign in with that student and submit a complaint at `http://localhost:5173/complaints/new`.
   - In Compass, refresh and open **`campusconnect → complaints`**, **`notifications`**, and **`activitylogs`**.
   - Confirm the new complaint document has `complaintId` (e.g. `CC-2026-0001`), `status: "Pending"`, structured `location`, and `statusHistory`.
8. **Verify Persistence After Restart:**
   - Stop the backend (`Ctrl + C`) and start it again (`npm --prefix server run dev`).
   - Refresh the browser — your student login, complaints, and notifications are still there!

---

## 6. Common Connection Errors & Solutions

| Error Message | Cause | Fix |
| --- | --- | --- |
| `MONGO_URI is not configured yet` | `server/.env` missing or placeholder unchanged | Copy `server/.env.example` → `server/.env` and paste real URI |
| `bad auth : authentication failed` | Wrong DB user password | Reset password in Atlas → Database Access; update `server/.env` |
| `Could not connect to any servers in your MongoDB Atlas cluster` | IP not whitelisted or firewall blocking port `27017` | Atlas → Network Access → **Add Current IP Address** (or `0.0.0.0/0`) |
| `Port 5000 is already in use` | Old backend process still running | Close the old terminal or kill the process using port `5000` |
| `BACKEND_UNREACHABLE` (HTTP 503) | Backend server stopped while Vite is running | Run `npm --prefix server run dev` in Terminal 1 |
