# CampusConnect — REST API Documentation

> **Base URL (Local):** `http://localhost:5000/api`  
> **Authentication Header:** `Authorization: Bearer <jwt_token>`  
> **Content Types:** `application/json` (default) or `multipart/form-data` (for `POST /api/complaints` image uploads).

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "...": "Endpoint-specific payload"
}
```
Errors return:
```json
{
  "success": false,
  "message": "Clear error message explaining what went wrong"
}
```

---

## 1. System & Metadata

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns `server: "running"`, `database`, `databaseConnected`, `databaseName`, and `authConfigured` separately (never exposes secrets) |
| `GET` | `/meta` | Public | Returns campus dropdown constants (`categories`, `priorities`, `statuses`, `buildings`, `floors`, `roomTypes`) and real `publicStats` when MongoDB is connected |

---

## 2. Authentication & Profile (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Registers a **Student** account only (any client-sent `role` field is ignored). Rate-limited. |
| `POST` | `/auth/login` | Public | Authenticates student or admin, checks `isActive`, returns JWT + safe user object. Rate-limited. |
| `POST` | `/auth/logout` | Public | Stateless logout acknowledgement (client clears token). |
| `GET` | `/auth/me` | Bearer | Returns the currently logged-in user's safe profile (never exposes password). |
| `PUT` | `/auth/profile` | Bearer | Updates `name`, `department`, `rollNumber`, and `profileImage` only (cannot change `role`). |
| `PUT` | `/auth/change-password` | Bearer | Verifies `currentPassword` and saves new bcrypt-hashed `newPassword`. |

### `POST /api/auth/register`
Request body:
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@college.edu",
  "password": "Password@123",
  "department": "CSE Data Science",
  "rollNumber": "DS2025014"
}
```
Response `201 Created`:
```json
{
  "success": true,
  "message": "Registration successful! Welcome to CampusConnect.",
  "token": "<jwt>",
  "user": {
    "id": "...",
    "name": "Aarav Sharma",
    "email": "aarav@college.edu",
    "role": "student",
    "department": "CSE Data Science",
    "rollNumber": "DS2025014",
    "profileImage": "",
    "isActive": true
  }
}
```

---

## 3. Complaints (`/api/complaints`) — All Protected

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `POST` | `/complaints` | Student/Admin | Creates a complaint with unique `CC-YYYY-XXXX` ID, optional up to 4 images (`JPG`/`PNG`/`WEBP`, max 5 MB each), initial `statusHistory`, notification, and activity log. |
| `GET` | `/complaints` | Student/Admin | Lists complaints with query params: `scope` (`mine` \| `public` \| `all`), `search`, `status`, `category`, `priority`, `building`, `sort` (`newest` \| `oldest` \| `most_upvoted`), `page`, `limit`. |
| `GET` | `/complaints/stats/my` | Student/Admin | Real MongoDB aggregation stats for the logged-in user's dashboard + 5 recent complaints. |
| `GET` | `/complaints/suggestions` | Student/Admin | Smart duplicate suggestions matched by `title`, `category`, `building`, `floor`. Never auto-merges. |
| `GET` | `/complaints/:id` | Student/Admin | Fetch by Mongo `_id` or `CC-YYYY-XXXX`. Enforces visibility for private complaints. Includes attached `feedback`. |
| `PUT` | `/complaints/:id` | Owner (`Pending`) / Admin | Students edit their own `Pending` complaints. Admins update `status`, `priority`, `assignedTo`, `resolutionNote`, `note` (automatically appends `statusHistory`, sets `resolvedAt`, sends `Notification`, logs `ActivityLog`). |
| `DELETE` | `/complaints/:id` | Owner (`Pending`) / Admin | Deletes complaint and cleans up linked notifications/feedback. |
| `POST` | `/complaints/:id/upvote` | Student/Admin | Atomic toggle (`$addToSet` / `$pull`) — prevents duplicate votes per user and allows vote removal. |

### `GET /api/complaints/suggestions`
Query params: `?title=projector+lab&category=Lab+Equipment&building=Computer+Science+Block&floor=3rd+Floor`

Response `200 OK`:
```json
{
  "success": true,
  "suggestions": [
    {
      "_id": "...",
      "complaintId": "CC-2026-0001",
      "title": "Projector flickering in CS Lab 302",
      "category": "Lab Equipment",
      "status": "In Progress",
      "upvoteCount": 2,
      "hasUpvoted": false,
      "matchScore": 80
    }
  ]
}
```

---

## 4. Notifications (`/api/notifications`) — All Protected

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/notifications` | Returns current user's notifications (`?unreadOnly=true&limit=30`) plus `unreadCount`. |
| `PATCH` | `/notifications/:id/read` | Marks a single notification owned by the user as read. |
| `PATCH` | `/notifications/read-all` | Marks all unread notifications for the user as read. |
| `DELETE` | `/notifications/:id` | Deletes a single notification owned by the user. |

---

## 5. Feedback (`/api/feedback`)

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `POST` | `/feedback/:complaintId` | Student (owner) | Submits 1–5 star rating + optional comment. Only allowed when complaint status is `Resolved` and once per complaint (`409` on duplicate). |
| `GET` | `/feedback` | Admin only | Returns all feedback entries, `averageRating`, `totalReviews`, and star `distribution`. |

---

## 6. Users (`/api/users`) — Admin Only

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/users` | Lists users with `?role=student\|admin&search=...` and per-user `complaintCount`. |
| `GET` | `/users/staff` | Returns active admin accounts for complaint assignment dropdowns. |
| `PATCH` | `/users/:id/status` | Body `{ "isActive": true \| false }`. Activates/deactivates an account (prevents self-deactivation). |

---

## 7. Activity Logs (`/api/activity-logs`) — Admin Only

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/activity-logs` | Paginated audit trail (`?page=1&limit=25&action=...`) populated with actor and complaint code. |

---

## 8. Analytics (`/api/analytics`) — Admin Only

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/analytics/overview` | MongoDB aggregation pipelines returning `summary` (`totalComplaints`, `pendingComplaints`, `assignedComplaints`, `inProgressComplaints`, `resolvedComplaints`, `rejectedComplaints`, `resolutionRate`, `avgResolutionHours`, `totalUpvotes`, `avgRating`, `totalReviews`, `totalUsers`, `totalStudents`), `charts` (`statusDistribution`, `byCategory`, `byLocation`, `byPriority`, `monthlyTrends`), and `recentActivity`. |

---

## Common HTTP Status Codes Used
- `200 OK` — Successful read/update/delete
- `201 Created` — Resource created (`register`, `createComplaint`, `submitFeedback`)
- `400 Bad Request` — Validation failure, invalid ObjectId, invalid file type, or disallowed status transition
- `401 Unauthorized` — Missing, invalid, or expired JWT token / wrong login credentials
- `403 Forbidden` — Authenticated user lacks required role or ownership / account deactivated
- `404 Not Found` — Record or route does not exist
- `409 Conflict` — Duplicate email or duplicate feedback
- `429 Too Many Requests` — Rate limit triggered on auth endpoints
