# CampusConnect — Bug Fix & Root Cause Report

> **Inspection Date:** 2026-12-22  
> **Repository:** `https://github.com/kanhaiyagupta3211-netizen/CampusConnect.git`  
> **Branch:** `main` (at commit `5e3c6cf`)

---

## 1. Reproduced Failures (Live Runtime Test)

Before changing any code, I inspected the repository, checked environment files, checked local MongoDB (`127.0.0.1:27017`), started `node server/server.js`, and sent real HTTP requests to `/api/health`, `/api/auth/register`, and `/api/auth/login`.

### Observed Output
```text
Test-Path server/.env   -> False
Test-Path client/.env   -> False
Test-Path .env          -> False
Local MongoDB (27017)   -> NOT listening on 127.0.0.1:27017

GET /api/health
  200 OK (7.6 ms)
  { "status": "ok", "database": "disconnected" }

POST /api/auth/register
  500 Internal Server Error (10,026 ms timeout!)

POST /api/auth/login
  500 Internal Server Error (10,004 ms timeout!)
```

---

## 2. Root Causes Identified

### Bug 1 — Missing `server/.env` (`MONGO_URI` and `JWT_SECRET`) *(CRITICAL)*
- **Root Cause:** Neither `server/.env` nor a local MongoDB instance exists. The server still booted with `mongoose.connection.readyState === 0` (`disconnected`).
- **Symptom:** Every **Sign In** and **Create Account** request hung for **~10 seconds** while Mongoose buffered `User.findOne()`, then crashed with `500 Internal Server Error`. Even if MongoDB were connected, an empty `JWT_SECRET` would throw a `500` inside `generateToken()`.
- **Fix:**
  - Added `server/middleware/dbMiddleware.js` (`requireDatabase`) mounted on all database-backed API routes so disconnected state fails fast in **< 5 ms** with `503 Service Unavailable` and a clear setup message.
  - Updated `GET /api/health` to report `authConfigured` (boolean only — never exposing secrets).
  - Added a real-time `ServerStatusBanner` on `LoginPage` and `RegisterPage` so users see immediately if the backend is offline or MongoDB is not configured.
  - Updated `server/.env.example` and root `.env.example` with clear setup instructions.

### Bug 2 — `dotenv.config()` Resolved Relative to Working Directory *(HIGH)*
- **Root Cause:** `server/config/env.js` and `server/utils/seed.js` called `dotenv.config()` with no path argument. Running `node server/server.js` or `node server/utils/seed.js` from the project root (`D:\Project\CampusConnect`) looked for root `.env` instead of `server/.env`, silently leaving `MONGO_URI` and `JWT_SECRET` empty!
- **Fix:** Resolved `server/.env` explicitly using `path.resolve(__dirname, '..', '.env')` inside `server/config/env.js`, and reused `config/env.js` inside `server/utils/seed.js`.

### Bug 3 — Missing Duplicate Roll Number Prevention *(HIGH)*
- **Root Cause:** `User.js`, `authRoutes.js`, `authController.js`, and `RegisterPage.jsx` only enforced unique `email`, not unique `rollNumber`. Students could leave `rollNumber` blank or register multiple accounts with the same roll number.
- **Fix:**
  - Added a partial unique index on `rollNumber` in `server/models/User.js` (enforces uniqueness for all non-empty roll numbers without breaking admin/legacy records).
  - Required `rollNumber` on `POST /api/auth/register` (`express-validator` + `RegisterPage.jsx`).
  - Added explicit duplicate `rollNumber` checks in both `register()` and `updateProfile()` returning `409 Conflict` with clear messages.

### Bug 4 — Local Uploaded Images Broken in Dev (`vite.config.js`) *(MEDIUM)*
- **Root Cause:** `client/vite.config.js` proxied `/api` to `http://localhost:5000`, but did **not** proxy `/uploads`. Locally saved complaint photos (`/uploads/...`) returned 404 / HTML in the Vite dev server when Cloudinary wasn't configured.
- **Fix:** Added `/uploads` proxy rule to `http://localhost:5000` in `client/vite.config.js`.

### Bug 5 — Login Redirect Loop & Missing Client-Side Validation *(MEDIUM)*
- **Root Cause:**
  - `LoginPage.jsx` lacked explicit email regex validation before submit.
  - After login, redirecting blindly to `location.state.from.pathname` could bounce a student back to an admin-only URL if they had previously tried opening `/admin`.
- **Fix:** Added client-side email validation and role-safe post-login redirection (`student` never gets redirected to `/admin*`).

### Bug 6 — Axios Error Handling & Timeout for Offline Backend *(MEDIUM)*
- **Root Cause:** `client/src/services/api.js` had no request `timeout`, and `extractErrorMessage()` returned raw `"Network Error"` instead of telling the user to check the backend server.
- **Fix:** Added `timeout: 15000` and smart detection for network errors, proxy failures, and `503` database-offline responses.

### Bug 7 — Minor Backend & Ownership Polish *(LOW)*
- **Root Cause:**
  - `getComplaints` `sort=priority` sorted alphabetically (`High`, `Low`, `Medium`, `Urgent`) instead of urgency order.
  - `errorMiddleware.js` gave generic duplicate-key messages instead of naming `email` / `rollNumber`.
  - `ComplaintDetailPage.jsx` owner comparison can be hardened with `String(...)` normalization.
- **Fix:** Implemented proper priority weight sorting (`Urgent → High → Medium → Low`), friendly `11000` duplicate error messages, and safe ID comparison.
- **Note:** Automated tests verify that students **cannot** modify `status`, `assignedTo`, or `resolutionNote` via `PUT /api/complaints/:id`.

---

## 3. What You Must Configure Locally for Live MongoDB Persistence

Because no credentials are stored in this repository (for security), copy `server/.env.example` to `server/.env` and provide:
1. `MONGO_URI` — Your MongoDB Atlas M0 SRV string (or local `mongodb://127.0.0.1:27017/campusconnect`).
2. `JWT_SECRET` — A long random secret string (e.g., 32+ characters).

Without `server/.env`, the app honestly reports **`503 Database not connected`** instead of pretending Sign In or Create Account works.
