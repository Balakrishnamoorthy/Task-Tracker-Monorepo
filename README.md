# TaskFlow — Full-Stack Task Tracker

A clean, responsive full-stack Task Tracker web application built with **React + Vite + CSS Modules** on the frontend and **Node.js + Express + MongoDB Atlas (Mongoose)** on the backend.

---

## Features

- **User Authentication:** Registration, login, logout, bcrypt password hashing, and stateless JWT Bearer authentication.
- **Owner-Scoped Task CRUD:** Create, read, update, and delete tasks with strict server-side ownership enforcement derived from the verified JWT identity (`req.user._id`).
- **Search, Filter, Sort & Pagination:** Combined title search, status/priority filtering, ascending/descending sorting by due date or creation date, and server-side pagination.
- **Dashboard Summary:** Real-time task counts (`total`, `todo`, `in_progress`, `completed`) computed via MongoDB aggregation (`$match` + `$group`).
- **Responsive UI:** SaaS productivity dashboard built with CSS Modules and design tokens, supporting desktop, tablet, and mobile (`375px`) viewports with loading, empty, error, and success states.

---

## Technology Stack

### Frontend
- React 18 & Vite 6
- React Router v7 (`react-router-dom`)
- CSS Modules + CSS custom property design tokens
- Lucide React (`lucide-react`)
- Axios

### Backend
- Node.js (`v22+`) & Express.js
- MongoDB Atlas & Mongoose
- `jsonwebtoken` (JWT) & `bcryptjs`
- `zod` (request body & query validation)
- `helmet`, `cors`, `express-rate-limit`

---

## Architecture Overview

The repository is structured as a decoupled monorepo:
- **`frontend/`**: Single-page React application communicating with the REST API via Axios (`/api` proxy in local Vite dev, or `VITE_API_BASE_URL` in custom setups). Auth state is managed in `AuthContext` with the JWT stored in `sessionStorage`.
- **`backend/`**: Layered Express REST API (`routes` → `middleware/validate` → `controllers` → `services` → `models`). All task endpoints are protected by `requireAuth` and scope every database query and mutation by `{ user: req.user._id }`.

---

## Project Folder Structure

```text
Task-Manager/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── tests/
│   │   └── api.test.js
│   └── src/
│       ├── app.js
│       ├── config/          # env.js, db.js
│       ├── controllers/     # authController.js, taskController.js
│       ├── middleware/      # auth.js, errorHandler.js, rateLimiter.js, validate.js
│       ├── models/          # User.js, Task.js
│       ├── routes/          # authRoutes.js, taskRoutes.js
│       ├── services/        # authService.js, taskService.js
│       ├── utils/           # ApiError.js, apiResponse.js, seed.js
│       └── validators/      # authValidator.js, taskValidator.js
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/      # SummaryCards, TaskFilters, TaskList, Pagination, modals, ui/
│       ├── context/         # AuthContext.jsx
│       ├── hooks/           # useAuth.js, useDebounce.js
│       ├── layouts/         # DashboardLayout.jsx
│       ├── pages/           # LoginPage.jsx, RegisterPage.jsx, DashboardPage.jsx
│       ├── services/        # api.js, authService.js, taskService.js
│       ├── styles/          # tokens.css, global.css
│       └── utils/           # formatters.js
├── UI-examples/             # Design reference screenshots
├── .env.example
├── .gitignore
├── PROJECT_STATUS.md
└── README.md
```

---

## Prerequisites

- **Node.js** `v18+` (tested on `v22.20.0`)
- **npm** `v9+` (tested on `10.9.3`)
- **MongoDB Atlas** cluster (or connection URI)

---

## Setup & Local Execution

### 1. Install Dependencies

Install backend and frontend packages in separate commands:

```bash
cd backend
npm install
```

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `backend/.env` and fill in your credentials (never commit `.env` files):

```bash
cp .env.example backend/.env
```

**Backend (`backend/.env`):**
- `PORT`: API server port (default `5000`)
- `NODE_ENV`: `development`
- `MONGODB_URI`: Your MongoDB Atlas connection string (`mongodb+srv://<username>:<password>@<cluster-url>/task_tracker?retryWrites=true&w=majority`). Note: if your URI omits a database name, `db.js` automatically defaults to `task_tracker`.
- `JWT_SECRET`: A long, random secret string for signing JWTs
- `JWT_EXPIRES_IN`: Token lifetime (e.g., `1d`)
- `CLIENT_ORIGIN`: Allowed frontend origin for CORS (default `http://localhost:5173`)

**Frontend (`frontend/.env`, optional):**
- By default, `vite.config.js` proxies `/api` requests to `http://localhost:5000`.
- If running the backend on a different host/port, set `VITE_API_BASE_URL` in `frontend/.env`.

### 3. Run Locally (Two Terminals)

**Terminal 1 — Backend API:**
```bash
cd backend
npm run dev
```
*(Or `npm start` for non-watch mode. Server listens on `http://localhost:5000`.)*

**Terminal 2 — Frontend Dev Server:**
```bash
cd frontend
npm run dev
```
*(App runs on `http://localhost:5173`.)*

### 4. Optional: Seed Sample Data

To populate development-only demo users and tasks (idempotent; resets only its own demo records and never touches other database users):

```bash
cd backend
npm run seed
```

**Development-only sample credentials:**
- `alex.demo@taskflow.local` / `DemoPassword123!` (5 sample tasks)
- `priya.demo@taskflow.local` / `DemoPassword123!` (2 sample tasks)

---

## API Endpoint Documentation

All responses follow a consistent envelope:
- **Success:** `{ "success": true, "data": { ... } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user, hash password, return user + JWT (`201`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verify credentials, return user + JWT (`200`) |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user (`200`) |

### Tasks & Summary (All Protected via `Authorization: Bearer <token>`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks/summary` | MongoDB aggregation returning `{ total, todo, in_progress, completed }` |
| `POST` | `/api/tasks` | Create task (`title`, `description?`, `status?`, `priority?`, `dueDate?`) (`201`) |
| `GET` | `/api/tasks` | List owner tasks with `search`, `status`, `priority`, `sortBy`, `sortOrder`, `page`, `limit` (`200`) |
| `GET` | `/api/tasks/:id` | Get single owner-scoped task (`200`, or `404` if not found / not owned) |
| `PUT` | `/api/tasks/:id` | Update owner-scoped task (`200`, or `404` if not found / not owned) |
| `DELETE` | `/api/tasks/:id` | Delete owner-scoped task (`200`, or `404` if not found / not owned) |

---

## Database Schema & Index Strategy

- **`User` Collection:**
  - `name`, `email` (trimmed, lowercase), `password` (`select: false`, bcrypt hashed via `pre('save')`), `timestamps`.
  - **Index:** `{ email: 1 }` (`unique: true`) — guarantees unique normalized emails and fast login lookups.
- **`Task` Collection:**
  - `title`, `description`, `status` (`todo` | `in_progress` | `completed`), `priority` (`low` | `medium` | `high`), `dueDate`, `user` (`ObjectId` ref `User`), `timestamps`.
  - **Index 1:** `{ user: 1, status: 1, priority: 1, dueDate: 1 }` — compound index following the ESR (Equality, Sort, Range) principle to support owner-scoped filtering by status/priority and sorting by `dueDate`.
  - **Index 2:** `{ user: 1, createdAt: -1 }` — supports the default owner-scoped task list sorted newest-first without an in-memory sort.

### MongoDB Aggregation (`/api/tasks/summary`)
Uses a two-stage pipeline scoped strictly to the authenticated user:
1. `$match: { user: ObjectId(req.user._id) }` (uses the leading `user` key of the compound index).
2. `$group: { _id: '$status', count: { $sum: 1 } }`, normalized into `{ total, todo, in_progress, completed }`.

---

## Security Decisions

- **Password Hashing:** `bcryptjs` with 10 salt rounds; `password` has `select: false` and is stripped in `toJSON()`.
- **Ownership Enforcement:** Every task query (`find`, `findOne`, `findOneAndUpdate`, `findOneAndDelete`, `aggregate`) filters by `user: req.user._id` from the verified JWT. Client-supplied user IDs are never trusted.
- **Input Validation & Sanitization:** All bodies and query parameters are validated with `zod`; regex special characters in `search` are escaped before querying.
- **Rate Limiting & Headers:** `express-rate-limit` on `/api/auth/*`, `helmet` security headers, and strict `CLIENT_ORIGIN` CORS.
- **Token Storage Trade-Off:** For this local technical assessment, the JWT is stored in `sessionStorage` so it clears when the tab closes. In production, `HttpOnly`, `Secure`, `SameSite` cookies with CSRF protection are recommended to mitigate XSS token theft. Frontend route guards (`ProtectedRoute`) are purely UX; the backend is the security boundary.

---

## Testing & Verification Results

Run the backend test suite (requires `backend/.env` for the live Atlas integration suite; core middleware/validation tests run even without a DB):

```bash
cd backend
npm test
```

Run the frontend production build:

```bash
cd frontend
npm run build
```

**Verified Results:**
- **Backend (`npm test`):** **13/13 tests passed** (`0` failed, `0` skipped) against live MongoDB Atlas (`db: task_tracker`), covering health check, 404 handler, Zod validation, missing/invalid/expired JWT, registration, duplicate email (`409`), login, `/api/auth/me`, bcrypt hash verification, cross-user task isolation, CRUD, search, filtering, asc/desc sorting, multi-page pagination, and `/api/tasks/summary` aggregation.
- **Frontend (`npm run build`):** Vite production build succeeded (`0` errors).
- **Browser E2E QA (`http://localhost:5173`):** **12/12 functional & mobile (`375x812`) checks passed** with **0 console errors** and zero horizontal overflow.

---

## Known Limitations

- Password reset / email verification flows are out of scope for this assessment.
- No refresh-token rotation; users re-authenticate after `JWT_EXPIRES_IN` expires.
- Task attachments, subtasks, and team sharing are not included to keep the scope focused.
