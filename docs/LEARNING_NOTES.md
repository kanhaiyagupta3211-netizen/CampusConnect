# CampusConnect — Learning Notes

> A phase-by-phase engineering and viva preparation guide for **CampusConnect (Smart Campus Service & Complaint Management Platform)**.

---

## Phase 1: Project Setup & MERN Structure

### 1. What Was Implemented?
We set up the complete **MERN (MongoDB, Express, React, Node.js)** monorepo structure inside the existing `CampusConnect` Git repository:
- Configured `.gitignore` so secrets (`.env`) and `node_modules/` are never committed.
- Created `.env.example` templates at the root, `server/`, and `client/`.
- Built a clean **MVC (Model-View-Controller)** backend skeleton with Express, Mongoose connection configuration, centralized error handling, security headers (`helmet`), CORS, request logging (`morgan`), and a `/api/health` endpoint.
- Built a React + Vite + Tailwind CSS v4 frontend skeleton with Axios preconfigured to talk to the backend API via a Vite dev proxy (`/api` → `http://localhost:5000`).
- Connected the Phase 1 frontend screen directly to `/api/health` to prove real frontend-backend communication.

### 2. Which Files Were Created?
**Root:**
- `.gitignore` — Excludes sensitive and generated files from Git.
- `.env.example` — Placeholder environment variables for documentation.
- `docs/LEARNING_NOTES.md` — This teaching guide.

**Backend (`server/`):**
- `server/package.json` — Backend dependencies and scripts (`start`, `dev`).
- `server/.env.example` — Backend environment variable template.
- `server/config/env.js` — Loads and centralizes `process.env` variables.
- `server/config/db.js` — Connects to MongoDB Atlas using Mongoose.
- `server/controllers/healthController.js` — Returns API and database connection status.
- `server/middleware/errorMiddleware.js` — Centralized 404 and error handler.
- `server/routes/healthRoutes.js` — Defines `GET /api/health`.
- `server/app.js` — Configures Express middlewares and routes.
- `server/server.js` — Connects to MongoDB and starts the HTTP server.
- Placeholder folders: `models/`, `services/`, `utils/`.

**Frontend (`client/`):**
- `client/package.json` — Frontend dependencies and Vite scripts.
- `client/.env.example` — Frontend environment template (`VITE_API_URL`).
- `client/vite.config.js` — Vite configuration with React, Tailwind v4, and `/api` proxy.
- `client/index.html` — Entry HTML with Google Font (`Inter`).
- `client/src/index.css` — Tailwind v4 import and CampusConnect Navy/Electric Blue theme tokens.
- `client/src/services/api.js` — Reusable Axios instance with JWT request interceptor.
- `client/src/main.jsx` — React entry point with `react-hot-toast` toaster.
- `client/src/App.jsx` — Initial health-check screen verifying frontend-backend communication.
- Placeholder folders: `assets/`, `components/`, `pages/`, `layouts/`, `context/`, `hooks/`, `utils/`.

### 3. Which Technologies Were Used & Why?
| Technology | Role | Why We Chose It |
| --- | --- | --- |
| **React + Vite** | Frontend UI | Fast hot-reload dev server and component-based UI architecture. |
| **Tailwind CSS v4** | Styling | Utility-first styling makes responsive, consistent SaaS dashboards fast to build. |
| **Axios** | HTTP Client | Cleaner syntax than `fetch`, automatic JSON parsing, and request interceptors for JWT tokens. |
| **Node.js + Express** | Backend Server | JavaScript end-to-end; lightweight and ideal for REST APIs with MVC structure. |
| **Mongoose** | MongoDB ODM | Gives us schemas, validation, references, and indexes on top of MongoDB. |
| **Helmet + CORS** | Security | `helmet` sets secure HTTP headers; `cors` restricts which frontend origin can call our API. |
| **Morgan** | Logging | Logs incoming HTTP requests during development for easy debugging. |
| **dotenv** | Config | Keeps secrets like `MONGO_URI` and `JWT_SECRET` out of source code. |

### 4. How Does the Feature Work?
1. The Express server (`server.js`) loads environment variables, attempts to connect to MongoDB Atlas, and starts listening on port `5000`.
2. Separating `app.js` from `server.js` lets us import `app` later for automated testing without starting a live port.
3. The React frontend loads on port `5173` and calls `api.get('/health')` when mounted.
4. During local development, Vite proxies `/api/*` requests to `http://localhost:5000/api/*`, avoiding CORS issues.
5. The backend responds with JSON containing service status and MongoDB's `mongoose.connection.readyState`.

### 5. How Does Frontend Connect to Backend?
```
React Component (App.jsx)
   → Axios instance (src/services/api.js)
   → GET /api/health
   → Vite proxy forwards to http://localhost:5000/api/health
   → Express Router (healthRoutes.js)
   → Controller (healthController.js)
   → JSON response back to React state (setHealth)
```

### 6. How Does MongoDB Store and Retrieve Data?
MongoDB is a **NoSQL document database** that stores records as **BSON (Binary JSON)** documents inside **collections** (similar to tables in SQL). Mongoose connects to MongoDB Atlas using `MONGO_URI` and tracks the connection using `readyState`:
- `0` = disconnected
- `1` = connected
- `2` = connecting
- `3` = disconnecting

In upcoming phases, we will create Mongoose schemas (`User`, `Complaint`, `Notification`, `Feedback`, `ActivityLog`) to enforce structure and relationships.

### 7. Important Code Explanations
- **Axios Request Interceptor (`client/src/services/api.js`)**: Automatically attaches `Authorization: Bearer <token>` from `localStorage` to every outgoing API request once authentication is added in Phase 3.
- **Centralized Error Middleware (`server/middleware/errorMiddleware.js`)**: In Express, an error-handling middleware must have **4 parameters** `(err, req, res, next)`. Any error passed to `next(err)` lands here and returns consistent JSON instead of crashing or leaking raw HTML.

### 8. Viva Questions & Answers
**Q1: Why do we separate `app.js` and `server.js`?**
> `app.js` defines the Express app (middlewares and routes), while `server.js` connects to the database and calls `app.listen()`. This keeps startup logic separate and makes `app.js` easy to import in automated tests.

**Q2: What is CORS and why do we need it?**
> Cross-Origin Resource Sharing is a browser security rule that blocks a frontend (e.g., `localhost:5173`) from reading responses from a different origin (e.g., `localhost:5000`) unless the server explicitly permits it via CORS headers.

**Q3: Why should `.env` never be committed to GitHub?**
> `.env` contains secrets such as database passwords (`MONGO_URI`), JWT signing keys (`JWT_SECRET`), and API keys. Committing them exposes the project and database to attackers. Instead, we commit `.env.example` with placeholder values.

**Q4: What is the difference between MVC and putting everything in `server.js`?**
> MVC (Model-View-Controller) separates data structure (`models/`), business logic (`controllers/` & `services/`), and URL routing (`routes/`). This makes code readable, reusable, and easier to debug or scale.


---

## Phase 2: Frontend Design & Landing Page

### 1. What Was Implemented?
We designed and built a modern, responsive, SaaS-style landing page for **CampusConnect** using the Navy Blue + Electric Blue design system:
- Reusable UI components (`Logo`, `Button`, `Navbar`, `Footer`).
- Sticky responsive navigation bar with mobile menu drawer.
- Hero section with a live API connection indicator (calling real `GET /api/health` — no fake metrics) and an interactive 4-stage Complaint Lifecycle Preview.
- Core Capabilities grid, How It Works workflow section, Student vs. Administrator role comparison, interactive FAQ accordion, and CTA banner.
- Client-side routing via **React Router DOM** (`/`, `/login`, `/register`, plus wildcard fallback redirect).

### 2. Which Files Were Created / Updated?
- `client/src/components/Logo.jsx` — Brand mark combining a Lucide icon and styled typography.
- `client/src/components/Button.jsx` — Reusable button/link component with style variants (`primary`, `navy`, `outline`, `outlineLight`, `ghost`) and sizes.
- `client/src/components/Navbar.jsx` — Sticky translucent header with anchor links and mobile toggle menu.
- `client/src/components/Footer.jsx` — Multi-column dark Navy footer.
- `client/src/pages/LandingPage.jsx` — Main public landing page.
- `client/src/pages/AuthPlaceholderPage.jsx` — Temporary route target for `/login` and `/register` (replaced in Phase 3).
- `client/src/App.jsx` — Configured `BrowserRouter` and application routes.
- `client/src/index.css` — Added smooth scrolling and `.hero-grid` background utility.

### 3. Which Technologies Were Used & Why?
| Technology | Role | Why We Chose It |
| --- | --- | --- |
| **React Router DOM v7** | Client-side routing | Lets users navigate between `/`, `/login`, and `/register` without full page reloads. |
| **Tailwind CSS v4** | Design system | Rapid responsive layouts using custom theme tokens (`navy-900`, `electric-500`). |
| **Lucide React** | Icons | Lightweight, consistent SVG icons that scale cleanly on high-DPI screens. |
| **Axios** | Health status check | Reuses our centralized `api` instance to display real backend reachability. |

### 4. How Does the Feature Work?
- Clicking any stage button in the hero's **Complaint Lifecycle** card updates React state (`activeStage`), dynamically showing that stage's icon, summary, and detail text.
- Clicking an FAQ question toggles `openFaq`, smoothly expanding or collapsing the answer.
- On mount, `useEffect` calls `GET /api/health` with a `mounted` cleanup flag to avoid updating state if the component unmounts early.

### 5. How Does Frontend Connect to Backend?
The landing page reuses `client/src/services/api.js` (`api.get('/health')`) to display whether the Express API is currently online or offline — proving real end-to-end connectivity without showing fake dashboard statistics.

### 6. How Does MongoDB Store and Retrieve Data?
Phase 2 is focused on the public UI and routing layer. No new database collections were added yet; MongoDB persistence begins in **Phase 3** with the `User` model.

### 7. Important Code Explanations
- **Polymorphic `Button` component**: If you pass a `to` prop, it renders a React Router `<Link>`; if you pass `href`, it renders an `<a>`; otherwise it renders a `<button>`. This keeps styling uniform everywhere while maintaining proper HTML semantics and accessibility.
- **Cleanup flag in `useEffect`**: Setting `let mounted = true` and returning `() => { mounted = false; }` prevents stale state updates when a user navigates away before an API request finishes.

### 8. Viva Questions & Answers
**Q1: What is the difference between `<a href="/login">` and React Router's `<Link to="/login">`?**
> `<a href>` triggers a full browser page reload and re-downloads JavaScript. `<Link to>` updates the URL using the History API and swaps only the changed React component, making navigation instant.

**Q2: Why do we use reusable components like `Button` and `Logo`?**
> Reusability keeps code DRY (Don't Repeat Yourself). If the brand color or button padding changes, we edit one file instead of hunting across dozens of pages.

**Q3: Why didn't we display fake analytics numbers on the landing page?**
> Showing realistic-looking hardcoded statistics misleads users and violates real data integrity. Instead, the landing page highlights real product workflow and connects the status badge directly to `/api/health`.


---

## Phase 3–12: Complete Full-Stack Study Guide (English + Hinglish)

> Niche har core feature ko **9 structured points** mein simple English + Hinglish mein samjhaya gaya hai, taaki viva aur internship interviews dono mein aap confidently explain kar sako.

---

### Feature A: JWT Authentication, Security & Profile Management

1. **What is this feature?**  
   Students can register, log in, log out, update their profile, and change passwords securely. Public registration **always** creates a `student` account — koi bhi user form inspect karke ya Postman se `role: "admin"` bhej kar admin nahi ban sakta.
2. **Why did we use this technology?**  
   - **bcryptjs:** Plain-text password database mein store karna risky hota hai. `bcryptjs` salt ke saath one-way hash banata hai.
   - **JWT (JSON Web Token):** Stateless authentication ke liye — server ko session memory mein store nahi karni padti, React aur API alag ports/domains (Vercel + Render) par smoothly kaam karte hain.
   - **express-rate-limit & express-validator:** Brute-force login attacks aur malformed input se bachne ke liye.
3. **Which files implement it?**  
   - Backend: `server/models/User.js`, `server/controllers/authController.js`, `server/routes/authRoutes.js`, `server/middleware/authMiddleware.js`, `server/utils/generateToken.js`
   - Frontend: `client/src/context/AuthContext.jsx`, `client/src/components/ProtectedRoute.jsx`, `client/src/pages/LoginPage.jsx`, `client/src/pages/RegisterPage.jsx`, `client/src/pages/ProfilePage.jsx`
4. **How does the frontend work?**  
   `AuthContext` stores the JWT in `localStorage` (`campusconnect_token`) and keeps current `user` in React state. `api.js` Axios interceptor har outgoing request mein automatically `Authorization: Bearer <token>` header lagata hai. `ProtectedRoute` unauthorized users ko `/login` par redirect karta hai aur role mismatch par apne dashboard par bhej deta hai.
5. **How does the backend work?**  
   - `register` strictly sets `role: 'student'`.
   - `User.pre('save')` password ko automatically bcrypt se hash karta hai.
   - `login` `.select('+password')` se password compare karta hai (`matchPassword`), check karta hai `isActive === true`, aur JWT sign karke bhejta hai.
   - `protect` middleware token verify karta hai; `authorize('admin')` check karta hai ki role permitted hai ya nahi.
6. **How does MongoDB store the data?**  
   `users` collection mein har document unique lowercase `email`, hashed `password` (`select: false` so queries accidentally leak na karein), `role`, `department`, `rollNumber`, `profileImage`, `isActive`, aur `timestamps` rakhta hai.
7. **Which REST API is involved?**  
   `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password`.
8. **Request–Response Cycle:**  
   `LoginPage submit → Axios POST /api/auth/login → express-validator check → User.findOne().select('+password') → bcrypt.compare() → jwt.sign() → JSON { token, user } → AuthContext saves token → navigate('/dashboard' or '/admin')`.
9. **Viva Q&A:**  
   - *Q: What is the difference between Authentication and Authorization?*  
     **Authentication** confirms *who you are* (login + JWT verification). **Authorization** confirms *what you are allowed to do* (e.g., `authorize('admin')` blocks students with `403 Forbidden`).  
   - *Q: Why do we use `select: false` on the password field?*  
     Taaki normal `User.find()` ya `User.findById()` calls kabhi galti se hashed password frontend ko return na karein.

---

### Feature B: Complete Complaint Management & Image Uploads

1. **What is this feature?**  
   Students structured complaint submit kar sakte hain (title, description, category, priority, campus building/block/floor/room, visibility, up to 4 images) with unique IDs like `CC-2026-0001`. Search, multi-filter, sort, pagination, edit (jab tak `Pending` ho), aur delete support hai.
2. **Why did we use this technology?**  
   - **Multer:** Express JSON samajhta hai, par `multipart/form-data` images nahi — Multer images ko memory buffer mein validate (JPEG/PNG/WEBP, max 5 MB) karke pass karta hai.
   - **Cloudinary + Local Fallback:** Agar `server/.env` mein Cloudinary keys hon to cloud par upload hota hai; free local dev mein safely `server/uploads/` mein save hota hai.
3. **Which files implement it?**  
   - Backend: `server/models/Complaint.js`, `server/utils/generateComplaintId.js`, `server/middleware/uploadMiddleware.js`, `server/services/uploadService.js`, `server/controllers/complaintController.js`, `server/routes/complaintRoutes.js`
   - Frontend: `client/src/pages/CreateComplaintPage.jsx`, `client/src/pages/ComplaintsListPage.jsx`, `client/src/pages/ComplaintDetailPage.jsx`, `client/src/components/ComplaintCard.jsx`, `client/src/components/FilterPanel.jsx`, `client/src/components/SearchBar.jsx`
4. **How does the frontend work?**  
   `CreateComplaintPage` builds a `FormData` object (JSON-stringified `location` + multiple `images`) and previews selected images cleanly with `URL.createObjectURL()`. `ComplaintsListPage` debounced search + filter dropdowns + pagination use karta hai.
5. **How does the backend work?**  
   `generateComplaintId()` atomic `Counter` collection (`$inc: { seq: 1 }`) use karke unique `CC-YYYY-XXXX` banata hai — delete ya restart ke baad bhi ID duplicate nahi hoti. `GET /api/complaints` scope check karta hai: students sirf apni (`mine`) ya public complaints (`public`) dekh sakte hain; private dusre student ke liye `403 Forbidden` hai.
6. **How does MongoDB store the data?**  
   `complaints` collection stores embedded `location` object, `images` array, `statusHistory` array, `upvotes` array of `User` ObjectIds, and compound + text indexes for fast filtering & search.
7. **Which REST API is involved?**  
   `POST /api/complaints`, `GET /api/complaints`, `GET /api/complaints/stats/my`, `GET /api/complaints/:id`, `PUT /api/complaints/:id`, `DELETE /api/complaints/:id`.
8. **Request–Response Cycle:**  
   `Student submits FormData → Multer validates file type/size → uploadComplaintImages() → generateComplaintId() → Complaint.create() → ActivityLog + Notification created → 201 Created → Frontend navigates to /complaints/:id`.
9. **Viva Q&A:**  
   - *Q: Why use a separate `Counter` collection for `CC-2026-0001` instead of `countDocuments() + 1`?*  
     Agar koi complaint delete ho jaaye ya do students ek saath submit karein, to `countDocuments() + 1` duplicate ID de sakta hai. MongoDB `$inc` atomic operation hai, so har ID guaranteed unique rehti hai.

---

### Feature C: Smart Duplicate Suggestions & Atomic Upvote System

1. **What is this feature?**  
   Jab student complaint title type karta hai, campus mein open similar complaints match score (`%`) ke saath side panel mein suggest hoti hain — auto-merge nahi hoti. Student chahe to existing issue ko upvote kar sakta hai (1 user = max 1 vote, dobara click karne par remove).
2. **Why did we use this technology?**  
   MongoDB atomic operators (`$addToSet` and `$pull`) duplicate votes ko race conditions mein bhi rok dete hain. Debouncing (`setTimeout` 450 ms) unnecessary API calls bachata hai har keystroke par.
3. **Which files implement it?**  
   - Backend: `getDuplicateSuggestions` and `toggleUpvote` in `server/controllers/complaintController.js`
   - Frontend: `CreateComplaintPage.jsx`, `ComplaintCard.jsx`, `ComplaintDetailPage.jsx`
4. **How does the frontend work?**  
   Title, category, building ya floor change hone par 450 ms debounce ke baad `GET /api/complaints/suggestions` call hota hai. Upvote button click karne par UI backend response (`hasUpvoted`, `upvoteCount`) ke saath sync hota hai.
5. **How does the backend work?**  
   - Duplicate suggestions: title ko lowercase tokens mein todta hai (stop words hata kar) aur score calculate karta hai: title overlap (up to 50 pts) + category match (25 pts) + building match (20 pts) + floor match (5 pts).
   - Upvote: `$addToSet` sirf tab ObjectId add karta hai jab wo pehle se array mein na ho; `$pull` vote remove karta hai.
6. **How does MongoDB store the data?**  
   `upvotes: [ObjectId]` array aur `upvoteCount: Number` same complaint document mein store hote hain (fast sorting by `most_upvoted`).
7. **Which REST API is involved?**  
   `GET /api/complaints/suggestions`, `POST /api/complaints/:id/upvote`.
8. **Request–Response Cycle:**  
   `User clicks Upvote → POST /api/complaints/:id/upvote → protect middleware → $addToSet / $pull → upvoteCount synced → JSON { hasUpvoted, upvoteCount } → Button color & counter update`.
9. **Viva Q&A:**  
   - *Q: What does `$addToSet` do in MongoDB?*  
     Array mein element add karta hai sirf agar wo already present na ho — duplicate prevention ke liye perfect hai.  
   - *Q: Why don't we auto-merge duplicate complaints?*  
     Kyunki title similar ho sakte hain par room ya specific problem alag ho sakti hai. Human decision preserve karna better UX hai.

---

### Feature D: Tracking Timeline, Notifications, Resolution Feedback & Activity Logs

1. **What is this feature?**  
   - **Timeline:** `Pending → Assigned → In Progress → Resolved` har change timestamp + note + admin name ke saath.
   - **Notifications:** Complaint create, assign, status update, aur resolve hone par auto-alert with read/unread state.
   - **Feedback:** Sirf owner student, sirf `Resolved` status ke baad, ek baar 1–5 star rating + comment de sakta hai.
   - **Activity Logs:** Admin aur system audit trail.
2. **Why did we use this technology?**  
   Embedded `statusHistory` array single query mein complete timeline deta hai; separate `notifications`, `feedback`, aur `activitylogs` collections independently paginate/index hoti hain. Unique compound index `{ complaint: 1, student: 1 }` database level par duplicate feedback block karta hai.
3. **Which files implement it?**  
   - Backend: `Notification.js`, `Feedback.js`, `ActivityLog.js`, `notificationService.js`, `activityService.js`, respective controllers & routes.
   - Frontend: `StatusTimeline.jsx`, `NotificationDropdown.jsx`, `NotificationsPage.jsx`, `ComplaintDetailPage.jsx`, `AdminFeedbackPage.jsx`, `AdminActivityLogsPage.jsx`.
4. **How does the frontend work?**  
   Topbar bell icon (`NotificationDropdown`) unread count poll karta hai; `NotificationsPage` All/Unread filter aur mark-all-read provide karta hai. `ComplaintDetailPage` par status `Resolved` hote hi star-rating form appear hota hai.
5. **How does the backend work?**  
   Admin `PUT /api/complaints/:id` call karta hai → controller status transition detect karta hai → `statusHistory.push()`, `resolvedAt` timestamp set, `createNotification()`, aur `logActivity()` run karta hai.
6. **How does MongoDB store the data?**  
   References (`ObjectId`, `ref: 'User'` / `ref: 'Complaint'`) aur Mongoose `.populate()` use karke relational-style readable data fetch hota hai.
7. **Which REST API is involved?**  
   `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id`, `POST /api/feedback/:complaintId`, `GET /api/feedback`, `GET /api/activity-logs`.
8. **Request–Response Cycle:**  
   `Admin marks complaint Resolved → PUT /api/complaints/:id → DB updated + Notification inserted → Student opens bell icon → GET /api/notifications shows unread alert → Clicks link → Submits 5★ feedback → POST /api/feedback/:id`.
9. **Viva Q&A:**  
   - *Q: What is `.populate()` in Mongoose?*  
     Ek collection mein store kiye `ObjectId` reference ko dusri collection ke actual fields (like `name`, `email`) se replace karne ka helper hai (similar to SQL JOIN conceptually).

---

### Feature E: Real-Time Analytics (MongoDB Aggregation Pipelines + Recharts)

1. **What is this feature?**  
   Admin Analytics page par live charts: Monthly submitted vs. resolved trend, Status distribution pie chart, Complaints by category, Location hotspots, Priority breakdown, Average resolution time (hours), aur Average satisfaction rating. **Zero hardcoded numbers.**
2. **Why did we use this technology?**  
   - **MongoDB Aggregation Pipelines:** Raw saare documents Node.js mein laane ki jagah database engine ke andar hi `$match`, `$group`, `$project`, `$subtract`, `$avg`, `$sort` run karke fast summary milti hai.
   - **Recharts:** React-friendly, responsive SVG charting library (`ResponsiveContainer`, `BarChart`, `AreaChart`, `PieChart`).
3. **Which files implement it?**  
   - Backend: `server/controllers/analyticsController.js`, `server/routes/analyticsRoutes.js`
   - Frontend: `client/src/pages/AdminAnalyticsPage.jsx`, `client/src/pages/AdminDashboard.jsx`
4. **How does the frontend work?**  
   `AdminAnalyticsPage` mounts → calls `GET /api/analytics/overview` → renders loading spinner / empty state / KPI cards + 5 Recharts visualizations.
5. **How does the backend work?**  
   `Promise.all()` se 11 parallel MongoDB queries/aggregations execute hoti hain: average resolution time `($subtract: ['$resolvedAt', '$createdAt'])` calculate karke hours mein convert hota hai.
6. **How does MongoDB store the data?**  
   Original `complaints`, `feedbacks`, `users`, `activitylogs` documents se real-time calculate hota hai — koi fake cached static JSON nahi.
7. **Which REST API is involved?**  
   `GET /api/analytics/overview` (Admin only — `403` for students).
8. **Request–Response Cycle:**  
   `Admin opens /admin/analytics → Bearer token verified + authorize('admin') → Aggregation pipelines run in MongoDB → JSON summary & charts arrays → Recharts renders interactive SVG tooltips`.
9. **Viva Q&A:**  
   - *Q: Why is MongoDB Aggregation better than fetching all complaints and counting with JavaScript `.filter()`?*  
     Jab hazaaron complaints hongi, to saara data RAM aur network par bhejna slow aur expensive hoga. Aggregation database server par hi compute karke sirf chhota result bhejta hai.

---

### Feature F: Automated Testing & Deployment Readiness

1. **How testing works:**  
   `npm --prefix server test` Node ke built-in `node:test` runner, `supertest`, aur `mongodb-memory-server` ke saath saare real APIs, RBAC protections, privilege escalation block, Multer MIME rejection, duplicate suggestions, atomic upvotes, notifications, feedback uniqueness, aur analytics aggregations test karta hai — bina kisi live Atlas DB ko pollute kiye.
2. **How deployment works:**  
   - **Frontend (Vercel):** `client/vercel.json` ensures React Router paths (`/dashboard`, `/admin/analytics`, etc.) rewrite properly to `index.html`.
   - **Backend (Render):** `render.yaml` defines `server/` root directory, `npm start`, health check `/api/health`, and secret environment variable keys (`sync: false`).
   - **Database (MongoDB Atlas):** Cloud-hosted M0 free cluster connected via `MONGO_URI`.
