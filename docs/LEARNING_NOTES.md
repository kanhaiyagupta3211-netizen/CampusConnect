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
