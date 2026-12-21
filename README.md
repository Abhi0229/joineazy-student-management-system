# Joineazy — Student, Group & Assignment Management System

A role-based full-stack web application built for **Joineazy Technical Task Assignment (Task 1)**.

## Live Deployment

- **Frontend (Vercel):** https://joineazy-portal.vercel.app
- **Backend API (Vercel Serverless + Express):** https://joineazy-api-mu.vercel.app/api/health
- **Database:** Managed PostgreSQL 16 (Neon)
- **GitHub Repository:** https://github.com/Abhi0229/joineazy-student-management-system

Students form groups, invite classmates by email or student ID (with accept/decline consent), access professor-provided OneDrive submission links, confirm submissions through a **two-step verification workflow**, and track their group's progress visually with progress bars and completion badges. Professors (Admins) create and allocate assignments, monitor group-wise and student-wise confirmations, and view real-time analytics directly from PostgreSQL.

> **Important Limitation:** Joineazy records a group's **self-reported submission confirmation**. It does **not** connect to the Microsoft OneDrive API or verify whether a file was physically uploaded inside OneDrive. This limitation is clearly disclosed in the UI during confirmation.

---

## Features

### Student Role
- Register and log in securely with JWT authentication and bcrypt password hashing.
- Create groups (up to **6 members** per group) and become the group leader.
- Search and invite registered classmates via **email** or **student ID**.
- **Accept or decline** pending group invitations (prevents unwanted forced memberships).
- View assignments allocated to **all students** or specifically to their **accepted groups**.
- Open external **OneDrive submission links** safely (`http`/`https` validated, `rel="noopener noreferrer"`).
- Confirm submission via **two-step verification**:
  1. Click **"Yes, I have submitted"** (optional note, OneDrive reminder, disclaimer).
  2. Explicitly confirm **"Has your group uploaded its assignment to OneDrive?"**.
- Undo/revert a mistaken confirmation **before the due date** (preserving audit timestamps).
- Track each group's completion visually with **progress bars** and **"All Caught Up"** badges.

### Admin (Professor) Role
- Sign in via a seeded administrator account **or** register with a server-side **Faculty Access Code** (`PROFESSOR_INVITE_CODE`) so students cannot self-escalate to admin.
- Create, edit, and delete assignments (title, description, due date, OneDrive link).
- Allocate assignments to **all students/groups** or **specific groups**.
- Monitor **group-wise** and **student-wise** submission confirmations in a tabbed tracker.
- View real-time analytics powered by PostgreSQL:
  - Total students, ungrouped students, groups, assignments, submitted vs. pending targets.
  - Assignment completion bar chart (via Recharts).
  - Group performance table with completion percentages.
  - Recent submission confirmations feed.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js (REST API), `pg` (node-postgres), JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, Morgan |
| **Database** | PostgreSQL 16 (raw parameterized SQL migrations & constraints) |
| **DevOps** | Docker, Docker Compose, Nginx (SPA serving), Git & GitHub |
| **Deployment** | Vercel / Netlify (frontend), Render / Railway (backend), Neon / Supabase / Render (managed PostgreSQL) |

---

## Architecture Overview

```mermaid
flowchart LR
    U["User (Student / Professor)"] --> FE["React + Vite + Tailwind\n(SPA / Axios + JWT)"]
    FE -->|"HTTPS + JSON\nAuthorization: Bearer JWT"| API["Express REST API\n(helmet, cors, morgan)"]
    API --> MW["Middleware\n(authenticate, authorize, validate)"]
    MW --> CTRL["Controllers\n(HTTP layer)"]
    CTRL --> SVC["Services\n(Business Rules & Transactions)"]
    SVC -->|"Parameterized SQL ($1, $2)"| DB[("PostgreSQL 16")]
    DB --> SVC
    SVC --> FE
```

### Folder Structure

```text
joineazy/
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI primitives & TwoStepConfirmModal
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── layouts/         # Responsive DashboardLayout (Student & Admin)
│   │   ├── pages/
│   │   │   ├── auth/        # LoginPage, RegisterPage
│   │   │   ├── student/     # StudentDashboard, StudentGroups, StudentAssignments
│   │   │   └── admin/       # AdminDashboard, AdminAssignments, AdminGroups, AdminStudents
│   │   ├── routes/          # ProtectedRoute & PublicOnlyRoute guards
│   │   ├── services/        # Axios client with JWT interceptor
│   │   ├── utils/           # Date & safe URL formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js (PostgreSQL Pool)
│   │   ├── controllers/     # auth, group, assignment, submission
│   │   ├── middleware/      # authMiddleware, validate, errorHandler
│   │   ├── routes/          # auth, user, group, assignment, submission, analytics
│   │   ├── services/        # Core business logic & DB transactions
│   │   ├── utils/           # AppError, asyncHandler, auth helpers
│   │   ├── validators/      # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── database/
│   │   ├── migrations/      # 001_initial_schema.sql
│   │   ├── migrate.js       # Idempotent migration runner
│   │   └── seed.js          # Seeds admin + optional demo data
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Schema & ER Diagram

Six normalized relational tables (3NF) with **UUID primary keys**, foreign key integrity, `UNIQUE` and `CHECK` constraints, composite indexes, and `updated_at` triggers.

```mermaid
erDiagram
    USERS ||--o{ GROUPS : "leads (leader_id)"
    USERS ||--o{ GROUP_MEMBERS : "belongs to / invited"
    GROUPS ||--o{ GROUP_MEMBERS : "has members"
    USERS ||--o{ ASSIGNMENTS : "creates (created_by)"
    ASSIGNMENTS ||--o{ ASSIGNMENT_GROUPS : "targets specific"
    GROUPS ||--o{ ASSIGNMENT_GROUPS : "receives targeted"
    ASSIGNMENTS ||--o{ SUBMISSIONS : "has confirmations"
    GROUPS ||--o{ SUBMISSIONS : "submits confirmation"
    USERS ||--o{ SUBMISSIONS : "confirmed by"

    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar student_id UK
        text password_hash
        varchar role
    }
    GROUPS {
        uuid id PK
        varchar name UK
        text description
        uuid leader_id FK
    }
    GROUP_MEMBERS {
        uuid id PK
        uuid group_id FK
        uuid user_id FK
        varchar member_role
        varchar status
        uuid invited_by FK
    }
    ASSIGNMENTS {
        uuid id PK
        varchar title
        text description
        timestamptz due_date
        text onedrive_link
        boolean assign_to_all
        uuid created_by FK
    }
    ASSIGNMENT_GROUPS {
        uuid id PK
        uuid assignment_id FK
        uuid group_id FK
    }
    SUBMISSIONS {
        uuid id PK
        uuid assignment_id FK
        uuid group_id FK
        uuid confirmed_by FK
        varchar status
        timestamptz step_one_at
        timestamptz confirmed_at
        timestamptz reverted_at
    }
```

### Key Integrity Protections
- **`UNIQUE (group_id, user_id)`** on `group_members` prevents duplicate memberships/invites even under concurrent requests.
- **`UNIQUE (assignment_id, group_id)`** on `submissions` ensures one submission state row per assignment per group.
- **`CHECK` constraints** enforce valid roles, non-null `student_id` for students (and `NULL` for admins), leader must be accepted, and `http(s)`-only URLs.
- **`ON DELETE RESTRICT`** on user ownership columns protects history from accidental cascading wipes.

---

## API Endpoint Reference

### Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies API and live PostgreSQL connectivity |

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new **student** account (`role` always forced server-side) |
| `POST` | `/api/auth/register-professor` | Invite Code | Register a new **professor** account (`PROFESSOR_INVITE_CODE` required) |
| `POST` | `/api/auth/login` | Public | Log in (student or admin) and receive a JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user |

### Users
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/search?q=` | Student | Search registered classmates by email, ID, or name |
| `GET` | `/api/users/students` | Admin | Directory of all students with group & confirmation counts |

### Groups & Membership
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/groups` | Authenticated | Student: own groups & pending invites; Admin: all groups |
| `GET` | `/api/groups/invitations` | Student | Pending invitations received |
| `POST` | `/api/groups` | Student | Create group (creator becomes leader & accepted member) |
| `GET` | `/api/groups/:groupId` | Member / Admin | View group details, members, and progress |
| `PATCH` | `/api/groups/:groupId` | Leader | Update group name/description |
| `DELETE` | `/api/groups/:groupId` | Leader | Delete group |
| `POST` | `/api/groups/:groupId/members` | Leader | Invite registered student by email or student ID |
| `PATCH` | `/api/groups/:groupId/members/respond` | Invited Student | Accept or decline invitation |
| `DELETE` | `/api/groups/:groupId/members/:userId` | Leader / Self | Remove member, cancel invite, or leave group |

### Assignments
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assignments` | Authenticated | Admin: all with stats; Student: assigned to all or accepted groups |
| `GET` | `/api/assignments/:assignmentId` | Eligible / Admin | View single assignment details |
| `POST` | `/api/assignments` | Admin | Create assignment (all students or selected groups) |
| `PATCH` | `/api/assignments/:assignmentId` | Admin | Edit assignment & update target group allocation |
| `DELETE` | `/api/assignments/:assignmentId` | Admin | Delete assignment |

### Submissions & Analytics
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/submissions/confirm` | Student | Two-step confirmation (`stepOneConfirmed: true`, `stepTwoConfirmed: true`) |
| `POST` | `/api/submissions/revert` | Student | Revert confirmation before due date |
| `GET` | `/api/submissions/my` | Student | Submission history for student's groups |
| `GET` | `/api/submissions/assignment/:assignmentId` | Admin | Group-wise and student-wise tracker |
| `GET` | `/api/analytics/admin/overview` | Admin | Live KPIs, chart data, group performance, recent activity |
| `GET` | `/api/analytics/student/overview` | Student | Live KPIs, per-group progress bars, upcoming deadlines |

---

## Local Setup & Running

### Option 1 — Local Dev with Dockerized PostgreSQL (Recommended)

1. **Copy environment templates:**
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   Update `backend/.env` with a strong `JWT_SECRET` (at least 32 random chars) and `ADMIN_PASSWORD`.

2. **Start PostgreSQL 16 in Docker:**
   ```bash
   docker compose up -d db --wait
   ```

3. **Install dependencies, migrate, and seed:**
   ```bash
   cd backend
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

4. **Start the frontend (in a new terminal):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open **`http://localhost:5173`**.

### Option 2 — Full Containerized Stack (Docker Compose)

```bash
cp .env.example .env
# Edit .env with strong values for POSTGRES_PASSWORD, JWT_SECRET, ADMIN_PASSWORD
docker compose --profile full up --build
```
- Frontend (Nginx): `http://localhost:3000`
- Backend API: `http://localhost:5000/api`

---

## Seeded Demo Credentials (Local Development Only)

When `SEED_DEMO_DATA=true` is set in `backend/.env`:
- **Professor (Admin):** configured via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`
- **Demo Students:** `aarav@student.edu`, `diya@student.edu`, `rohan@student.edu`, `ananya@student.edu`, `kabir@student.edu` (password: `Student@123`)

> Change all default passwords and set `SEED_DEMO_DATA=false` before deploying to production.

---

## Key Design & Security Decisions

1. **Raw Parameterized SQL (`pg`)**: Zero ORM magic; every query uses `$1, $2` placeholders to eliminate SQL injection.
2. **UUID Primary Keys**: Built-in `gen_random_uuid()` avoids sequential ID enumeration (`1, 2, 3`).
3. **Server-Side RBAC & Protected Faculty Registration**: Public student signup always hardcodes `role = 'student'`. Professor signup requires a server-side `PROFESSOR_INVITE_CODE` verified with constant-time comparison (`crypto.timingSafeEqual`). Every protected endpoint verifies both the live DB user and role.
4. **Invitation Consent Workflow**: Adding a student creates a `pending` invite instead of forcibly enrolling them.
5. **Two-Step Confirmation Enforced on Backend Too**: `POST /api/submissions/confirm` strictly validates both `stepOneConfirmed: true` and `stepTwoConfirmed: true` via Zod so the UI flow cannot be bypassed via direct API calls.
6. **Pure-JS `bcryptjs`**: Avoids native C++ build failures across Windows and Alpine Linux containers.
7. **Centralized Error Handling**: Converts PostgreSQL constraint codes cleanly (`23505` → `409 Conflict`, `22P02` → `400 Bad Request`) without leaking stack traces in production.

---

## Deployment Checklist

1. **Database:** Create a managed PostgreSQL 16 instance (Neon, Supabase, or Render PostgreSQL). Copy `DATABASE_URL` and set `DB_SSL=true`.
2. **Backend:** Deploy `backend/` to Render or Railway with:
   - Build command: `npm install`
   - Start command: `npm run db:migrate && npm run db:seed && npm start`
   - Environment vars: `NODE_ENV=production`, `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `CORS_ORIGIN=<frontend-url>`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO_DATA=false` (or `true` if demo reviewers should log in)
3. **Frontend:** Deploy `frontend/` to Vercel or Netlify with:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment var: `VITE_API_BASE_URL=https://<your-backend-url>/api`
4. Add SPA rewrite rules (`vercel.json` / `_redirects`) so React Router routes work on page refresh.
5. Update backend `CORS_ORIGIN` to match the exact deployed frontend URL.
