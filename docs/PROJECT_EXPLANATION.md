# CampusConnect — Complete Project Explanation (English + Hinglish)

> **For:** Second-Year B.Tech CSE Data Science — College FSD Project & Viva Preparation  
> **Project:** CampusConnect — Smart Campus Service & Complaint Management System

---

## 1. What is CampusConnect? (CampusConnect kya hai?)
**CampusConnect** ek web-based **Smart Campus Service & Complaint Management Platform** hai.  
Simple shabdon mein, jaise Swiggy/Zomato mein order track hota hai, waise hi CampusConnect mein **college students apni campus problems** (broken fan, Wi-Fi issue, flickering projector, water leakage, hostel problem, cleanliness, etc.) report aur track kar sakte hain — aur **college admins** un complaints ko assign, update, resolve aur analyze kar sakte hain.

## 2. Why did we build it? What problem does it solve?
Normally colleges mein complaints emails, WhatsApp messages, ya physical registers mein kho jaati hain:
- Students ko pata hi nahi chalta ki complaint par kaam shuru hua ya nahi.
- Ek hi room ke 10 students alag-alag duplicate complaints daal dete hain.
- Admins ke paas data nahi hota ki kaunsi building ya category mein sabse zyada problems aa rahi hain.

**CampusConnect solves this** with structured reporting, **duplicate suggestions**, **community upvotes**, a **4-step tracking timeline**, **notifications**, **resolution feedback**, and **real MongoDB analytics**.

---

## 3. Core Concepts Explained Simply

| Concept | Simple English + Hinglish Explanation |
| --- | --- |
| **MERN Stack** | 4 JavaScript technologies combined: **M**ongoDB (database), **E**xpress.js (backend framework), **R**eact.js (frontend UI), **N**ode.js (JavaScript runtime for backend). Ek hi language (JavaScript) poori app mein use hoti hai! |
| **Frontend vs Backend** | **Frontend** woh part hai jo user browser mein dekhta aur click karta hai (buttons, forms, dashboards). **Backend** server par chalta hai — security check karta hai, business logic chalata hai, aur database se data laata/bhejta hai. |
| **React.js** | Facebook/Meta ki UI library jo website ko chhote reusable **components** (`Button`, `StatCard`, `Sidebar`, `Modal`) mein todti hai. Page reload kiye bina fast updates deti hai. |
| **Node.js** | Browser ke bahar JavaScript run karne ka environment. Isi ki wajah se hum backend server JavaScript mein likh paate hain. |
| **Express.js** | Node.js ke upar lightweight framework jo **URL routes** (`POST /api/auth/login`, `GET /api/complaints`) aur **middlewares** (`protect`, `authorize`, error handler) easily manage karta hai. |
| **MongoDB** | NoSQL **document database** jo data ko JSON jaise documents (BSON) ke form mein **collections** mein store karta hai (`users`, `complaints`, `notifications`, `feedbacks`, `activitylogs`). |
| **Mongoose** | Node.js library (ODM) jo MongoDB ke upar **Schemas** (rules/structure), **validation** (`required`, `unique`), **indexes**, aur **`.populate()`** (references join karna) deti hai. |
| **JWT (JSON Web Token)** | Login ke baad server ek digitally signed string (**token**) banata hai jisme user ki `id` aur `role` hoti hai. Frontend har request ke saath header `Authorization: Bearer <token>` bhejta hai — server verify karta hai ki user genuine hai. |
| **bcrypt (`bcryptjs`)** | Plain-text password database mein store karna dangerous hai. `bcrypt` salt add karke password ko irreversible **hash** mein badalta hai. Login ke waqt `bcrypt.compare()` entered password ko saved hash se match karta hai. |
| **REST API** | Frontend aur Backend ke beech baat karne ka standard tareeka using HTTP methods: `GET` (read), `POST` (create), `PUT`/`PATCH` (update), `DELETE` (remove) + JSON data + status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`, `503`). |

---

## 4. Complete Data Flow (Frontend → Backend → MongoDB)

```text
User clicks a button in React (localhost:5173)
        │
        ▼
Axios (client/src/services/api.js)
  - Adds header: Authorization: Bearer <JWT>
  - Sends HTTP request (e.g. POST /api/complaints)
        │
        ▼
Vite Dev Proxy (client/vite.config.js)
  - Forwards /api/* and /uploads/* -> http://localhost:5000
        │
        ▼
Express Backend (server/app.js)
  - Helmet (security headers) + CORS + JSON Parser
  - requireDatabase middleware (checks MongoDB is connected -> else fast 503)
  - Route matching (server/routes/*.js)
  - Validation (express-validator) + Auth (protect) + RBAC (authorize('admin'))
        │
        ▼
Controller (server/controllers/*.js)
  - Runs business logic & Mongoose queries (User.findOne, Complaint.create, aggregate)
        │
        ▼
MongoDB (Atlas or Local)
  - Saves/reads persistent documents & returns result
        │
        ▼
JSON Response sent back to React -> UI updates state + Toast notification!
```

---

## 5. Step-by-Step Feature Flows

### A. How does Create Account (Registration) work?
1. Student fills Full Name, College Email, **Roll Number**, Department, Password, Confirm Password on `RegisterPage.jsx`.
2. Frontend validates empty fields, email format, password length (`>= 6`), and password confirmation.
3. Axios sends `POST /api/auth/register`.
4. Backend (`authRoutes.js`) validates inputs with `express-validator`.
5. `authController.register()` checks if **email** OR **rollNumber** already exists in MongoDB → if yes, returns `409 Conflict`.
6. Role is **strictly hardcoded** to `'student'` (even if someone tampers with the request to send `role: "admin"`).
7. `User.pre('save')` hashes password using `bcryptjs`.
8. MongoDB saves the new user document and returns JWT + safe user object (**never password**).
9. Frontend saves token in `localStorage`, updates `AuthContext`, and redirects to `/dashboard`.

### B. How does Sign In (Login) work?
1. User enters email & password on `LoginPage.jsx`.
2. Frontend validates email format & required fields.
3. Axios sends `POST /api/auth/login`.
4. Backend queries `User.findOne({ email }).select('+password')` and verifies `isActive === true`.
5. `user.matchPassword(password)` compares hash via `bcryptjs`.
6. If valid, server signs a JWT (`generateToken`) and returns `{ token, user }`.
7. Frontend stores JWT, updates `AuthContext`, and redirects `admin → /admin` or `student → /dashboard` (safely blocking students from bouncing back into `/admin`).
8. On browser refresh, `AuthContext` automatically calls `GET /api/auth/me` with the stored token to restore the session.

### C. How does Complaint Submission work?
1. On `CreateComplaintPage.jsx`, while typing the title, React debounces (450 ms) a call to `GET /api/complaints/suggestions` to show similar open complaints (never auto-merged).
2. Student picks Category, Priority, Campus Location (Building, Block, Floor, Space Type, Room No.), Visibility, and optional up to 4 photos.
3. Frontend builds a `FormData` object and sends `POST /api/complaints`.
4. Multer validates file type (`JPG`/`PNG`/`WEBP`) and max size (`5 MB`). Images upload to Cloudinary (if configured) or safely to `server/uploads/`.
5. `generateComplaintId()` atomically increments a MongoDB `Counter` document to create a unique code like `CC-2026-0001`.
6. Complaint saves with initial `statusHistory: [{ status: 'Pending', ... }]`, creates a confirmation `Notification`, and records an `ActivityLog`.

### D. How does Admin Update Complaint Status?
1. Admin signs in and opens `/admin` (`AdminDashboard.jsx`) or `/complaints/:id` (`ComplaintDetailPage.jsx`).
2. Only users with `role === 'admin'` pass `authorize('admin')` (students receive `403 Forbidden`).
3. Admin chooses Assignee, Priority, Status (`Pending → Assigned → In Progress → Resolved`), and Resolution Note → submits `PUT /api/complaints/:id`.
4. Backend updates the document, sets `resolvedAt` (when `Resolved`), appends to `statusHistory`, logs the action in `ActivityLog`, and automatically inserts a `Notification` for the student!
5. Student sees the notification badge update, views the visual `StatusTimeline`, and submits a 1–5 star rating in `Feedback` once status is `Resolved`.

---

## 6. Important Code Explanations

### 1) Fast-Fail Database Guard (`server/middleware/dbMiddleware.js`)
```js
export const requireDatabase = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_DISCONNECTED',
      message: 'Database is not connected. Add a valid MONGO_URI and JWT_SECRET to server/.env...',
    });
  }
  return next();
};
```
**Why?** Agar MongoDB connected nahi hai, to Mongoose default mein 10 seconds tak request latka kar `500` error deta hai. Yeh middleware **< 5 ms** mein clean `503` error bhejta hai.

### 2) Loading `server/.env` safely (`server/config/env.js`)
```js
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
```
**Why?** Plain `dotenv.config()` current terminal folder mein `.env` dhoondhta hai. Absolute path use karne se `node server/server.js` chahe root se chalao ya `server/` se, hamesha `server/.env` load hoti hai.

### 3) Preventing Duplicate Upvotes (`server/controllers/complaintController.js`)
```js
// Add only if not already present (atomic in MongoDB)
{ $addToSet: { upvotes: userId } }
// Remove when clicked again
{ $pull: { upvotes: userId } }
```

---

## 7. Key Project Files Map

| Layer | Important Files |
| --- | --- |
| **Database Config** | `server/config/env.js`, `server/config/db.js`, `server/middleware/dbMiddleware.js` |
| **Mongoose Models** | `server/models/User.js`, `Complaint.js`, `Notification.js`, `Feedback.js`, `ActivityLog.js` |
| **Auth & Security** | `server/controllers/authController.js`, `server/routes/authRoutes.js`, `server/middleware/authMiddleware.js`, `server/utils/generateToken.js` |
| **Core APIs** | `server/controllers/complaintController.js`, `notificationController.js`, `feedbackController.js`, `userController.js`, `activityLogController.js`, `analyticsController.js` |
| **File Uploads & Utils** | `server/middleware/uploadMiddleware.js`, `server/services/uploadService.js`, `server/utils/generateComplaintId.js`, `server/utils/seed.js` |
| **Frontend State & API** | `client/src/context/AuthContext.jsx`, `client/src/services/api.js`, `client/src/services/endpoints.js`, `client/vite.config.js` |
| **Frontend Pages** | `LandingPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`, `StudentDashboard.jsx`, `CreateComplaintPage.jsx`, `ComplaintsListPage.jsx`, `ComplaintDetailPage.jsx`, `NotificationsPage.jsx`, `AdminDashboard.jsx`, `AdminAnalyticsPage.jsx`, `AdminUsersPage.jsx`, `AdminFeedbackPage.jsx`, `AdminActivityLogsPage.jsx` |
| **Tests** | `server/tests/api.test.js` (`npm --prefix server test`) |

---

## 8. Viva Questions & Answers

**Q1: Why can't a student become Admin by editing the frontend form?**  
> Because security is enforced on the **backend**: `authController.register()` ignores any `role` field from `req.body` and hardcodes `role: 'student'`, and all admin endpoints use `authorize('admin')` middleware returning `403 Forbidden`.

**Q2: What is the difference between `401 Unauthorized` and `403 Forbidden`?**  
> `401` means *"You are not logged in / invalid token."* `403` means *"You are logged in, but your role does not have permission to access this resource."*

**Q3: Why did Sign In and Create Account fail before configuring `server/.env`?**  
> Because `MONGO_URI` and `JWT_SECRET` live in `server/.env` (gitignored for security). Without a running MongoDB connection, Mongoose buffered queries for 10 seconds and timed out with HTTP 500. Now `requireDatabase` returns an immediate, clear `503` response and the login/register pages show a `ServerStatusBanner`.

**Q4: How do we prevent duplicate roll numbers and duplicate emails?**  
> Both at the **controller level** (`User.findOne()` returning `409 Conflict`) AND at the **MongoDB index level** (`unique: true` on `email`, and a partial unique index on non-empty `rollNumber`).

**Q5: How is Average Resolution Time calculated in Analytics?**  
> Using a MongoDB aggregation pipeline: for every complaint with `status: 'Resolved'`, `$subtract: ['$resolvedAt', '$createdAt']` computes duration in milliseconds, `$avg` averages it inside the database, and the controller converts milliseconds to hours.
