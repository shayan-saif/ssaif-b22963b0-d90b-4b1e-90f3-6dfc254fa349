# TurboVets - Secure Task Management System

A full-stack task management application with role-based access control (RBAC), built as an Nx monorepo with NestJS backend and Angular frontend.

## Setup Instructions

### Prerequisites

- Node.js 20+
- npm 9+

### Installation

```bash
npm install
```

### Environment Configuration

Copy the example environment file and adjust as needed:

```bash
cp .env.example .env
```

Environment variables:

| Variable | Description | Default |
|---|---|---|
| `JWT_SECRET` | Secret key for JWT token signing | `SUPER_SECRET_KEY` |
| `DATABASE_PATH` | Path to SQLite database file | `db.sqlite` |
| `TYPEORM_SYNCHRONIZE` | Enable TypeORM auto-synchronization (true/false) | `true` |

### Database Seeding

Seed the database with test organizations, users, and tasks:

```bash
npm run seed
```

This creates three organizations (Main Veterans Association, North Region Branch, South Region Branch) and the following users:

| Email | Role | Organization | Password |
|---|---|---|---|
| owner@turbovets.com | Owner | Main Veterans Association | owner123 |
| viewer@turbovets.com | Viewer | Main Veterans Association | viewer123 |
| admin-north@turbovets.com | Admin | North Region Branch | admin123 |
| viewer-north@turbovets.com | Viewer | North Region Branch | viewer123 |
| admin-south@turbovets.com | Admin | South Region Branch | admin123 |
| viewer-south@turbovets.com | Viewer | South Region Branch | viewer123 |

**RBAC test scenarios:**

1. **owner@turbovets.com** can see tasks in Main, North, AND South (OWNER hierarchy).
2. **admin-north@turbovets.com** can create/update tasks in North only.
3. **admin-north@turbovets.com** cannot access Main or South tasks (org boundary).
4. **viewer-south@turbovets.com** can only read South tasks (VIEWER + org boundary).
5. **viewer@turbovets.com** cannot delete tasks (insufficient role).

### Running the Application

```bash
# Start backend (http://localhost:3000)
npx nx serve api

# Start frontend (http://localhost:4200)
npx nx serve dashboard
```

### Build, Test, Lint

```bash
npx nx run-many -t lint test build
```

---

## Architecture Overview

### NX Monorepo Layout

```
apps/
  api/              NestJS backend (port 3000)
  dashboard/        Angular frontend (port 4200)
libs/
  data/             Shared TypeScript entities, enums, DTOs
  auth/             Reusable RBAC guards and decorators
```

### Rationale

- **Shared libraries** (`libs/data`, `libs/auth`) ensure type safety and consistency between frontend and backend
- **Path aliases** (`@ssaif/data`, `@ssaif/auth`) provide clean imports across the monorepo
- **Module-based architecture** on the backend keeps features isolated (AuthModule, TasksModule, AuditModule)
- **Standalone components** on the frontend follow Angular 21 best practices

### Tech Stack

- **Backend:** NestJS 11, TypeORM, SQLite, Passport.js + JWT, bcrypt
- **Frontend:** Angular 21, TailwindCSS, Angular CDK (drag-and-drop)
- **Testing:** Jest
- **CI:** GitHub Actions (lint, test, build on Node 20)

---

## Data Model

### Entity Relationship Diagram

```
Organization
  |-- id (UUID, PK)
  |-- name (string)
  |-- parent (FK -> Organization, nullable)  // 2-level hierarchy
  |-- children (Organization[])
  |-- users (User[])

User
  |-- id (UUID, PK)
  |-- email (string, unique)
  |-- password (string, bcrypt hashed)
  |-- role (enum: OWNER | ADMIN | VIEWER)
  |-- organizationId (FK -> Organization)

Task
  |-- id (UUID, PK)
  |-- title (string)
  |-- description (text)
  |-- status (enum: OPEN | IN_PROGRESS | DONE)
  |-- category (enum: WORK | PERSONAL)
  |-- position (integer, for ordering)
  |-- organizationId (FK -> Organization)
  |-- createdAt (timestamp)

AuditLog
  |-- id (UUID, PK)
  |-- action (string: CREATE | UPDATE | DELETE)
  |-- entityType (string)
  |-- entityId (string)
  |-- userId (string, nullable)
  |-- organizationId (string)
  |-- details (JSON)
  |-- timestamp (timestamp)
```

### Relationships

- Organizations support a **2-level hierarchy**: a parent org can have child branches
- Users belong to exactly one organization
- Tasks are scoped to an organization
- Audit logs track all task mutations

### Permissions

Permissions are implemented via the **role** enum (OWNER, ADMIN, VIEWER) and the shared `hasRole()` / RBAC guard logic in `libs/auth` and `libs/data`—there is no separate Permission entity or table. The spec’s “Permissions” data model is thus satisfied by role-based access.

---

## Access Control Implementation

### Roles

| Role | Priority | Permissions |
|---|---|---|
| **Owner** | 3 | Full access: create, read, update, delete tasks. View audit logs. See tasks from child organizations. |
| **Admin** | 2 | Create, read, update tasks. View audit logs. Cannot delete tasks. |
| **Viewer** | 1 | Read-only access to tasks in their organization. |

### Role Inheritance

Role checking uses a priority-based system via the `hasRole()` function in `libs/data`. A user with a higher-priority role automatically satisfies lower-priority requirements (e.g., an Owner satisfies an Admin check).

### RBAC Guard

The `RBACGuard` in `libs/auth` reads the `@Roles()` decorator metadata and:

1. Checks if the user's role meets the minimum required role
2. Validates that the user's organization matches the resource's organization

### Organization Hierarchy

- **Owners** can see tasks from their organization AND all child organizations
- **Admins** and **Viewers** only see tasks from their own organization

### JWT Authentication Flow

1. User logs in via `POST /api/auth/login` with email and password
2. Backend validates credentials against the User table (bcrypt comparison)
3. JWT is signed with payload: `{ email, sub: userId, role, organizationId }`
4. Frontend stores the JWT in `localStorage`
5. An HTTP interceptor attaches `Authorization: Bearer <token>` to all API requests
6. Backend validates the JWT via Passport.js JWT strategy on all protected endpoints

---

## API Documentation

All endpoints are prefixed with `/api`. Authentication is required for all endpoints except login.

### Authentication

#### POST /api/auth/login

Login and receive a JWT token.

**Request:**
```json
{
  "email": "owner@turbovets.com",
  "password": "owner123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (401):**
```json
{
  "message": "Invalid credentials",
  "statusCode": 401
}
```

### Tasks

All task endpoints require `Authorization: Bearer <token>` header.

#### GET /api/tasks

List accessible tasks (scoped to role and organization).

**Query params:** `?category=WORK&search=intake`

**Required role:** VIEWER (all roles)

**Response (200):**
```json
[
  {
    "id": "uuid",
    "title": "Initial Veteran Intake",
    "description": "Schedule consultation",
    "status": "OPEN",
    "category": "WORK",
    "position": 0,
    "organizationId": "uuid",
    "createdAt": "2025-01-01T00:00:00.000Z"
  }
]
```

#### POST /api/tasks

Create a new task.

**Required role:** ADMIN+

**Request:**
```json
{
  "title": "New Task",
  "description": "Task details",
  "category": "WORK"
}
```

#### PUT /api/tasks/:id

Update a task (status, title, description, category, position).

**Required role:** ADMIN+

**Request:**
```json
{
  "status": "IN_PROGRESS",
  "position": 2
}
```

#### DELETE /api/tasks/:id

Delete a task.

**Required role:** OWNER only

**Response (200):**
```json
{
  "message": "Task deleted successfully"
}
```

### Audit Log

#### GET /api/audit-log

View audit logs for task operations.

**Required role:** ADMIN+

**Query params:** `?limit=50`

**Response (200):**
```json
[
  {
    "id": "uuid",
    "action": "CREATE",
    "entityType": "Task",
    "entityId": "uuid",
    "organizationId": "uuid",
    "details": { "title": "New Task", "status": "OPEN" },
    "timestamp": "2025-01-01T00:00:00.000Z"
  }
]
```

---

## Frontend Features

- **Kanban Board:** Three-column layout (Open, In Progress, Done) with drag-and-drop via Angular CDK
- **Task Management:** Create, edit, and delete tasks with role-gated UI controls
- **Filtering:** Filter by category (Work/Personal) and search by title
- **Dark Mode:** Toggle with localStorage persistence
- **Responsive Design:** Mobile-first layout using TailwindCSS
- **Role-Based UI:** Controls are shown/hidden based on the user's role decoded from the JWT

---

## Testing Strategy

### Backend (Jest)

- **RBAC logic (`libs/data`):** `RolePriority` and `hasRole()` — same role, higher role allowed, lower role denied
- **RBAC Guard (`libs/auth`):** Role inheritance, organization mismatch rejection, no role required
- **Authentication:** AuthService (login success, user not found, invalid password), AuthController (login endpoint)
- **API endpoints:** TasksController (findAll, create, update, delete), TasksService (CRUD, org scoping, OWNER/VIEWER visibility, NotFound/Forbidden)
- **Audit:** AuditService (non-OWNER sees own org logs, OWNER includes child org logs)

### Frontend (Jest + jest-preset-angular)

- **DashboardComponent:** State (tasks, filters, form), `getTasksByStatus` / `getConnectedLists`, `onCategoryChange`, `loadTasks`, `toggleForm` / `editTask` / `cancelEdit`, `saveTask` (create/update), `onLogout`; HTTP via `HttpClientTestingModule`
- **LoginComponent:** Defaults, `onLogin` (success: store token + navigate, error: set message)
- **authGuard:** Allows access when token present, redirects to `/login` when no token

### Running Tests

```bash
npx nx test api          # Backend: auth, tasks, audit
npx nx test dashboard    # Frontend: dashboard, login, auth guard
npx nx test auth         # RBAC guard (libs/auth)
npx nx test data         # RBAC logic hasRole / RolePriority (libs/data)
npx nx run-many -t test  # All projects
```

---

## Tradeoffs and Design Decisions

### Task Ordering: `position: number` vs Lexorank

I use a simple integer `position` column for drag-and-drop ordering. This is straightforward and sufficient at this scale. **Tradeoff:** concurrent edits could cause position conflicts. For production, a string-based ordering system like Lexorank would handle concurrent reordering without requiring position recalculation across all rows.

### Database: SQLite vs PostgreSQL

SQLite is used for development simplicity (zero configuration, file-based). **Tradeoff:** SQLite doesn't handle concurrent writes well. For production, migrate to PostgreSQL.

### TypeORM `synchronize`

Auto-synchronization is controlled via the `TYPEORM_SYNCHRONIZE` environment variable (defaults to `true`). This is enabled for development convenience. **Tradeoff:** In production, set this to `false` in favor of explicit migrations to prevent data loss.

### Audit Log `userId`

The current audit subscriber captures task mutations at the TypeORM level but doesn't have access to the HTTP request context (and thus the authenticated user). **Tradeoff:** A production implementation would use NestJS request-scoped providers or AsyncLocalStorage to pass user context to subscribers.

---

## Future Considerations

- **JWT Refresh Tokens:** Implement token rotation with short-lived access tokens and long-lived refresh tokens
- **RBAC Caching:** Cache organization hierarchy and role checks to reduce DB queries
- **Custom Categories:** Allow users to create custom task categories beyond Work/Personal
- **Advanced Role Delegation:** Allow Owners to delegate admin permissions to specific users
- **PostgreSQL Migration:** Replace SQLite with PostgreSQL for production deployments
- **Pagination:** Add cursor-based pagination for tasks and audit logs
- **Real-time Updates:** WebSocket integration for live task board updates
- **Keyboard Shortcuts:** Add keyboard shortcuts for common task actions
- **Task Completion Visualization:** Add charts/graphs showing task completion rates
