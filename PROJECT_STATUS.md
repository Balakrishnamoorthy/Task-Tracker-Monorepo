# PROJECT_STATUS.md — Task Tracker Full-Stack Technical Assessment

**Last Updated:** 2026-12-29  
**Current Sprint:** Sprint 4 – Documentation and Submission Readiness (Completed)

---

## 1. Workspace Inspection Report

- **Workspace Root:** `d:\Freelance\Task-Manager`
- **Node.js Version:** `v22.20.0`
- **npm Version:** `10.9.3`
- **Git Status:** `git version 2.51.0.windows.1` — initialized fresh repository during Sprint 0 (`git init`).
- **Existing Folders:** Only `UI-examples/` existed prior to Sprint 0. No `frontend/` or `backend/` existed.
- **Prerequisites / Blockers:**
  - **MongoDB Atlas URI (`MONGODB_URI`)**: Not yet provided in `.env`. Needed in Sprint 1 to verify live database connection, indexes, and aggregation queries against MongoDB Atlas. (Can be supplied via `backend/.env` or root `.env` when Sprint 1 begins.)

---

## 2. UI Reference Analysis (`UI-examples/`)

Inspected all 5 reference screenshots in `UI-examples/`:
- `UI-1.webp`: Bento-grid productivity cards on a soft off-white canvas (`#F7F8FA`), crisp `1px` borders, `16px` card radius, high-contrast typography, dark accent summary card, emerald/amber progress indicators, clean task checklist with due dates.
- `UI-2.webp`: Mobile task cards with pill filter tabs (`All Tasks`, `In Progress`, `Completed`), 2x2 KPI summary tiles, clear status pills.
- `UI-3.webp`: Desktop SaaS productivity shell ("Timeyfi") — clean left sidebar/navigation, top search bar, user profile area, main workspace with greeting/KPI summary, quick-add/filter controls, and clean task rows.
- `UI-4.webp`: Dark-mode mobile task cards with high-contrast status progress bars and urgent task highlights.
- `UI-5.webp`: "Orbix Studio" — crisp white cards on light neutral surface, top search + filter toolbar, 4-card KPI summary row, semantic status color coding (coral/red, amber, blue, emerald).

### Chosen Design Direction
Combine **UI-3** (desktop SaaS shell, top search & user bar, clean navigation/header), **UI-1** (bento card geometry, subtle 1px borders, high-contrast typography), and **UI-5** (4-card KPI summary row, search + filter toolbar, semantic status/priority tokens) into an original, cohesive light-mode SaaS productivity dashboard using **CSS Modules** and **Lucide React** icons (no Tailwind, no UI component libraries).

### Design System Tokens (Planned for Sprint 2)
- **Colors:** Neutral canvas (`#F7F8FA`), card surface (`#FFFFFF`), border (`#E5E7EB`), primary text (`#111827`), secondary text (`#6B7280`), primary accent (`#0F766E` / `#0D9488`), semantic status (`todo`: `#3B82F6`, `in_progress`: `#F59E0B`, `completed`: `#10B981`), semantic priority (`low`: `#6B7280`, `medium`: `#F59E0B`, `high`: `#EF4444`).
- **Typography:** Clean sans-serif (`Inter` / system-ui fallback), clear scale (`12px`–`28px`), tabular numbers for KPI counts and dates.
- **Spacing & Radius:** 4px/8px base scale (`4, 8, 12, 16, 24, 32`), `8px` inputs/buttons, `12px–16px` cards/modals, `9999px` status/priority badges.
- **Accessibility:** WCAG AA contrast, visible `:focus-visible` outlines, keyboard-navigable modals and controls, responsive breakpoints (`<640px` mobile, `640–1024px` tablet, `>1024px` desktop).

---

## 3. Architecture Decision

- **Pattern:** Monorepo with decoupled `frontend/` (React + Vite SPA) and `backend/` (Node.js + Express REST API) communicating over JSON/HTTP.
- **Frontend Responsibilities:**
  - Client-side routing (`react-router-dom`) with public (`/login`, `/register`) and protected (`/`, `/dashboard`) routes.
  - Auth state management via React Context, storing JWT in `sessionStorage` (documented trade-off for local assessment; backend remains the sole security boundary).
  - Centralized API client (`fetch` or `axios`) attaching `Authorization: Bearer <token>` and handling `401` responses cleanly.
  - Modular UI components styled with CSS Modules and design tokens.
- **Backend Responsibilities:**
  - Layered Express architecture: `routes` -> `validators` -> `controllers` -> `services` -> `models`.
  - Strict input validation with `zod`, password hashing with `bcryptjs`, stateless JWT auth middleware, login rate limiting (`express-rate-limit`), CORS restricted to `CLIENT_ORIGIN`, and centralized error handling without leaking stack traces.
  - All task queries and mutations scoped by `user: req.user.id` derived strictly from the verified JWT.

---

## 4. API Contracts

All responses use a consistent JSON envelope:
- **Success:** `{ success: true, data: ... }` (with optional `meta` for pagination)
- **Error:** `{ success: false, error: { code: string, message: string, details?: array } }`

### Authentication
- `POST /api/auth/register` — Body: `{ name, email, password }` -> `201` `{ user, token }` (or `400` validation, `409` duplicate email)
- `POST /api/auth/login` — Body: `{ email, password }` -> `200` `{ user, token }` (or `400` validation, `401` invalid credentials, `429` rate limit)
- `GET /api/auth/me` — Protected -> `200` `{ user }` (or `401` missing/invalid/expired JWT)

### Dashboard Summary
- `GET /api/tasks/summary` — Protected -> `200` `{ total, todo, in_progress, completed }` (computed via MongoDB `$match` + `$group` aggregation scoped to `req.user.id`)

### Tasks
- `POST /api/tasks` — Protected -> Body: `{ title, description?, status?, priority?, dueDate? }` -> `201` `{ task }`
- `GET /api/tasks` — Protected -> Query: `search`, `status`, `priority`, `sortBy` (`dueDate` | `createdAt`), `sortOrder` (`asc` | `desc`), `page` (default `1`), `limit` (default `10`, max `50`) -> `200` `{ tasks, pagination: { page, limit, total, totalPages } }`
- `GET /api/tasks/:id` — Protected -> `200` `{ task }` (or `404` if not found / not owned by user)
- `PUT /api/tasks/:id` — Protected -> Body: `{ title?, description?, status?, priority?, dueDate? }` -> `200` `{ task }`
- `DELETE /api/tasks/:id` — Protected -> `200` `{ message: "Task deleted" }`

---

## 5. Database Schema & Index Plan (MongoDB Atlas + Mongoose)

### `User` Model
- `name`: `String`, required, trimmed, min 2, max 80
- `email`: `String`, required, trimmed, lowercase, unique index
- `password`: `String`, required, `select: false` (bcrypt hashed)
- `timestamps: true` (`createdAt`, `updatedAt`)

### `Task` Model
- `title`: `String`, required, trimmed, min 1, max 150
- `description`: `String`, default `""`, trimmed, max 2000
- `status`: `String`, enum `['todo', 'in_progress', 'completed']`, default `'todo'`
- `priority`: `String`, enum `['low', 'medium', 'high']`, default `'medium'`
- `dueDate`: `Date`, optional (`null` allowed)
- `user`: `ObjectId`, ref `'User'`, required
- `timestamps: true` (`createdAt`, `updatedAt`)

### Index Strategy
1. `User`: `{ email: 1 }` (`unique: true`) — enforces unique normalized emails and fast login lookup.
2. `Task`: `{ user: 1, status: 1, priority: 1, dueDate: 1 }` — compound index supporting owner-scoped filtering by status/priority and sorting by dueDate.
3. `Task`: `{ user: 1, createdAt: -1 }` — supports owner-scoped default listing and recent tasks ordering.

---

## 6. Planned Dependencies

### Backend
- `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `bcryptjs`, `jsonwebtoken`, `zod`, `express-rate-limit`
- Dev: `nodemon`, `supertest` (or Node built-in test runner)

### Frontend
- `react`, `react-dom`, `react-router-dom`, `lucide-react`, `axios`
- Dev: `vite`, `@vitejs/plugin-react`

---

## 7. Sprint Checklist

### Sprint 0 – Workspace Inspection & Architecture (Current)
- [x] Inspect workspace, Node/npm, Git, and `UI-examples/`
- [x] Analyze UI references and define design system direction
- [x] Define architecture, API contracts, MongoDB schemas/indexes, and auth flow
- [x] Create directory skeleton, `.gitignore`, `.env.example`, and `PROJECT_STATUS.md`

### Sprint 1 – Backend & Database
- [x] Initialize `backend/package.json` and install dependencies
- [x] Implement MongoDB Atlas connection (`src/config/db.js`)
- [x] Implement `User` and `Task` Mongoose models with indexes
- [x] Implement `zod` validators and centralized error-handling middleware
- [x] Implement JWT auth middleware and login rate limiter
- [x] Implement Auth endpoints (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`)
- [x] Implement Task CRUD, search/filter/sort/pagination, and `/api/tasks/summary` aggregation
- [x] Verify middleware, JWT, validation, and User `toJSON` sanitization with `node --test` + `supertest` (8/8 passing)
- [x] Run live MongoDB Atlas integration suite (`db: task_tracker` — 5/5 passing, 13/13 total)

### Sprint 2 – Frontend
- [x] Initialize `frontend/package.json` (Vite + React) and design system CSS tokens
- [x] Implement API service layer and `AuthContext` (`sessionStorage` token)
- [x] Implement Login, Register, `GuestRoute`, and `ProtectedRoute`
- [x] Implement Dashboard layout, KPI summary cards, Task list, search/filter/sort bar, pagination
- [x] Implement Create/Edit task modal, Delete confirmation modal, and loading/empty/error/success states
- [x] Verify Vite production build (`npm run build`)

### Sprint 3 – Integration & QA
- [x] End-to-end verification of auth, ownership isolation, CRUD, search/filter/sort/pagination, aggregation (`13/13` backend tests passing against Atlas)
- [x] Negative testing (invalid credentials, duplicate email, invalid/expired JWT, cross-user access, invalid inputs/IDs)
- [x] Live browser E2E QA at `http://localhost:5173` (registration, CRUD, summary updates, search/reset, delete confirmation, mobile `375x812` responsiveness, logout & invalid login alert — 0 console errors)
- [x] Polished summary card refresh state in `DashboardPage.jsx` to avoid `—` flash on background refetch
- [x] Run final frontend production build (`npm run build`) and backend test suite (`npm test`)

### Sprint 4 – Documentation & Submission Readiness
- [x] Complete `README.md` with setup, API docs, index rationale, and architecture decisions
- [x] Add idempotent sample data seeding script (`backend/src/utils/seed.js` via `npm run seed`)
- [x] Audit `.gitignore`, `.env.example`, and staged files (no `.env`, secrets, or build artifacts tracked)
- [x] Run final backend tests (`13/13` passing) and frontend production build (`vite build` passing)
- [x] Create meaningful commits and push to `git@github.com:Balakrishnamoorthy/Task-Tracker-Monorepo.git`
