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
