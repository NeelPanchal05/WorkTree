# WorkTree — MERN Stack Todo & Team Project Management System

A full-stack Todo and Team Project Management application built with MongoDB, Express.js, React (Vite), and Node.js.

## Features

- **Authentication & OAuth**: Local email/password registration and login with JWT (`httpOnly` cookies), plus Google OAuth (`@react-oauth/google` + `google-auth-library`) and Facebook Login SDK.
- **Role-Based Access Control (RBAC)**:
  - `Admin`: Full access to projects, tasks, team management, user role updates, and account status changes.
  - `Manager`: Create/manage owned projects, manage project members, view team members, and manage tasks.
  - `Member`: View assigned projects, manage tasks, post comments, and track personal tasks.
- **Project Management**: Create, update, delete (with cascade cleanup), and assign/remove project team members.
- **Task Management**: Create, edit, filter, paginate, and update task statuses, with dedicated **My Tasks** and **Task Details** views.
- **Collaboration & Audit Trail**: Task comments and a read-only, immutable activity history log per task.
- **Dashboard & UI**: Summary analytics cards, status/distribution views, toast notifications, and persistent Light/Dark theme toggle.
- **Security**: Helmet headers, CORS with credentials, Zod request validation, bcrypt password hashing, and rate limiting on `/api/auth` routes.

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, Redux Toolkit 2, React Router 7, React Hook Form 7, Zod 4, Axios (`withCredentials: true`), Lucide React
- **Backend**: Node.js, Express 4 (ES Modules), Mongoose 8, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `helmet`, `cors`, `express-rate-limit`, `zod`, `morgan`
- **Database**: MongoDB (Local or MongoDB Atlas)

## Project Structure

```text
todo_list/
├── backend/
│   ├── src/
│   │   ├── config/          # CORS, DB connection, environment config
│   │   ├── constants/       # HTTP status codes, permissions, roles, task enums
│   │   ├── controllers/     # Route handlers (auth, projects, tasks, comments/activity, users, dashboard)
│   │   ├── middlewares/     # Auth, role authorization, Zod validation, error handling
│   │   ├── models/          # Mongoose schemas (User, Project, Task, Comment, Activity)
│   │   ├── routes/          # Express route definitions under /api
│   │   ├── seeds/           # Database seed script (seed.js)
│   │   ├── services/        # Business logic & OAuth verification
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler, JWT, pagination
│   │   ├── validators/      # Zod schemas for request validation
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client & API modules
│   │   ├── app/             # Redux store configuration
│   │   ├── components/      # Auth, common UI, dashboard, layout, and task components
│   │   ├── features/        # Redux slices (authSlice, uiSlice)
│   │   ├── hooks/           # Custom hooks (useDebounce)
│   │   ├── pages/           # Route pages (Dashboard, Projects, Tasks, Team, Profile, Auth)
│   │   ├── utils/           # Formatters & permission helpers
│   │   ├── App.jsx          # Router & theme initialization
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## Prerequisites

- Node.js >= 18.x
- npm >= 9.x
- MongoDB (local instance or MongoDB Atlas connection URI)

## Environment Setup

Create `.env` files in both `backend/` and `frontend/`.

### `backend/.env`

```env
NODE_ENV=development
PORT=5000
MONGO_URI=your_mongodb_connection_uri
CLIENT_URL=http://localhost:5173

JWT_SECRET=replace_with_a_strong_64_char_random_secret
JWT_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=your_google_client_id
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
```

### `frontend/.env`

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_FACEBOOK_APP_ID=your_facebook_app_id
```

> **Note on Facebook Login**: The Facebook JavaScript SDK requires HTTPS (`https://localhost:5173`). If you use Facebook Login locally, configure HTTPS in `frontend/vite.config.js` and update `CLIENT_URL` in `backend/.env` to `https://localhost:5173`.

## Installation & Running Locally

1. **Install dependencies**:

   ```powershell
   cd backend; npm install
   cd ..\frontend; npm install
   ```

2. **Seed default users** (optional, from `backend/`):

   ```powershell
   npm run seed
   ```

   This creates three local accounts (password: `Password123!`):
   - `admin@taskflow.dev` (`Admin`)
   - `manager@taskflow.dev` (`Manager`)
   - `member@taskflow.dev` (`Member`)

3. **Start the development servers** in two separate terminals:

   ```powershell
   # Terminal 1 (Backend - http://localhost:5000)
   cd backend
   npm run dev

   # Terminal 2 (Frontend - http://localhost:5173)
   cd frontend
   npm run dev
   ```

## Available Scripts

### Backend (`todo_list/backend`)
- `npm run dev` — Start Express server with `nodemon`
- `npm start` — Start Express server with `node`
- `npm run seed` — Seed initial Admin, Manager, and Member accounts

### Frontend (`todo_list/frontend`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle
- `npm run preview` — Preview production build locally

## API Reference

All routes are prefixed with `/api`.

| Group | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | API, DB, and model status |
| Auth | `POST /api/auth/register` | Public (rate-limited) | Register a local account |
| Auth | `POST /api/auth/login` | Public (rate-limited) | Login with email and password |
| Auth | `POST /api/auth/google` | Public (rate-limited) | Login/register with Google ID token |
| Auth | `POST /api/auth/facebook` | Public (rate-limited) | Login/register with Facebook access token |
| Auth | `GET /api/auth/me` | Authenticated | Get current user profile |
| Auth | `PUT /api/auth/profile` | Authenticated | Update current user profile |
| Auth | `DELETE /api/auth/account` | Authenticated | Delete current user account |
| Auth | `POST /api/auth/logout` | Public | Clear auth cookie |
| Users | `GET /api/users` | Admin, Manager | List/search team members |
| Users | `GET /api/users/:id` | Admin, Manager | Get user details |
| Users | `PATCH /api/users/:id/role` | Admin | Update user role |
| Users | `PATCH /api/users/:id/status` | Admin | Activate/deactivate user |
| Projects | `POST /api/projects` | Admin, Manager | Create a project |
| Projects | `GET /api/projects` | Authenticated | List accessible projects |
| Projects | `GET /api/projects/:id` | Authenticated | Get project details |
| Projects | `PUT /api/projects/:id` | Admin, Manager (Owner) | Update a project |
| Projects | `DELETE /api/projects/:id` | Admin, Manager (Owner) | Delete project and clean up related data |
| Projects | `POST /api/projects/:id/members` | Admin, Manager (Owner) | Add members to a project |
| Projects | `DELETE /api/projects/:id/members/:userId` | Admin, Manager (Owner) | Remove a member from a project |
| Tasks | `POST /api/tasks` | Authenticated | Create a task |
| Tasks | `GET /api/tasks` | Authenticated | List/filter tasks |
| Tasks | `GET /api/tasks/:id` | Authenticated | Get task details |
| Tasks | `PUT /api/tasks/:id` | Authenticated | Update a task |
| Tasks | `PATCH /api/tasks/:id/status` | Authenticated | Update task status |
| Tasks | `DELETE /api/tasks/:id` | Authenticated | Delete a task |
| Tasks | `POST /api/tasks/:id/comments` | Authenticated | Add a comment to a task |
| Tasks | `GET /api/tasks/:id/comments` | Authenticated | List task comments |
| Tasks | `GET /api/tasks/:id/activity` | Authenticated | View immutable task activity log |
| Dashboard | `GET /api/dashboard/summary` | Authenticated | Get dashboard summary metrics |
