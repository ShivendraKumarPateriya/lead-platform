# Lead Platform

A full-stack Lead Management Platform built with FastAPI + React, featuring a Kanban pipeline board, role-based access control, activity tracking, and a public lead capture form.

## Live Demo
- Frontend: `https://lead-platform.vercel.app`
- API Base: `https://lead-platform-api.onrender.com/api/v1`
- API Docs: `https://lead-platform-api.onrender.com/docs`

## Credentials
| Role   | Email              | Password    |
|--------|--------------------|-------------|
| Admin  | admin@demo.com     | Admin1234!  |
| Member | member@demo.com    | Member1234! |

## Tech Stack

| Layer    | Technologies                                                         |
|----------|----------------------------------------------------------------------|
| Backend  | Python 3.11, FastAPI, SQLAlchemy 2 (async), Alembic, Pydantic v2    |
| Auth     | python-jose (JWT HS256), passlib (bcrypt)                            |
| Database | PostgreSQL (Neon)                                                    |
| Frontend | React 18, Vite, React Router v6, TanStack Query v5                  |
| Styling  | Tailwind CSS v3, lucide-react icons                                  |
| DnD      | @hello-pangea/dnd (Kanban board)                                     |
| Tests    | pytest + httpx (backend), Vitest + React Testing Library (frontend)  |
| Deploy   | Render (backend), Vercel (frontend)                                  |

## API Documentation

### Authentication
```
POST /api/v1/auth/register
Body: { "email": "string", "full_name": "string", "password": "string", "role": "member" }
Returns: 201 { id, email, full_name, role, is_active, created_at }

POST /api/v1/auth/login
Body: { "email": "string", "password": "string" }
Returns: { "access_token": "...", "token_type": "bearer", "user": {...} }
Use token as: Authorization: Bearer <token>

GET /api/v1/auth/me
Auth: Required
Returns: { id, email, full_name, role, is_active, created_at }

POST /api/v1/auth/seed-demo
Creates demo admin and member users (development only or empty DB)
```

### Leads
```
POST /api/v1/leads/capture
Body: { name, email, company?, phone?, source? }
Auth: None (public endpoint)
Returns: 201 { id, name, email, status: "new", created_at, ... }

GET /api/v1/leads
Query: page, size, status, search, assigned_to, sort_by, sort_dir
Auth: Required. Members see own leads only.
Returns: { items: [...], total, page, size, pages }

GET /api/v1/leads/{id}
Auth: Required. Member 403 if not assigned.
Returns: Lead object with assigned_user

PATCH /api/v1/leads/{id}
Body: { status?, assigned_to?, name?, email?, company?, phone? }
Auth: Required. assigned_to changes require admin.
Returns: Updated lead object

DELETE /api/v1/leads/{id}
Auth: Admin only. Soft delete (sets deleted_at).
Returns: 204 No Content
```

### Notes
```
GET /api/v1/leads/{id}/notes
Auth: Required. Same access rules as lead.
Returns: [{ id, lead_id, author_id, body, created_at, author }]

POST /api/v1/leads/{id}/notes
Body: { "body": "string" }
Auth: Required.
Returns: 201 Note object
```

### Activity
```
GET /api/v1/leads/{id}/activity
Auth: Required. Same access rules as lead.
Returns: [{ id, lead_id, actor_id, action, metadata, created_at, actor }]
```

### Users (Admin only)
```
GET /api/v1/users
Auth: Admin only
Returns: [{ id, email, full_name, role, is_active, created_at }]

PATCH /api/v1/users/{id}
Body: { role?, is_active? }
Auth: Admin only
Returns: Updated user object
```

### Status Codes Used
| Code | Meaning          |
|------|------------------|
| 200  | OK               |
| 201  | Created          |
| 204  | No Content       |
| 400  | Bad Request      |
| 401  | Unauthorized     |
| 403  | Forbidden        |
| 404  | Not Found        |
| 422  | Validation Error |
| 500  | Server Error     |

## Local Development

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL and JWT_SECRET
alembic upgrade head   # run migrations
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env   # set VITE_API_URL=http://localhost:8000/api/v1
npm run dev
```

### Seed Demo Users
```bash
# After the backend is running:
curl -X POST http://localhost:8000/api/v1/auth/seed-demo
```

## Running Tests

### Backend
```bash
cd backend
pytest -v
```

### Frontend
```bash
cd frontend
npm run test
```

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql+asyncpg://user:password@host/dbname
JWT_SECRET=your-random-32-char-secret-here
ALLOWED_ORIGINS=http://localhost:5173,https://your-app.vercel.app
ENVIRONMENT=development
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000/api/v1
```

## RBAC Rules

| Action                    | Admin | Member                    |
|---------------------------|-------|---------------------------|
| View all leads            | ✓     | ✗ (own assigned only)     |
| Create lead (manual)      | ✓     | ✗                         |
| Assign lead to user       | ✓     | ✗                         |
| Delete lead               | ✓     | ✗                         |
| Change lead status        | ✓     | ✓ (own leads only)        |
| Add note to lead          | ✓     | ✓ (own leads only)        |
| View lead detail          | ✓     | ✓ (own leads only)        |
| View user list            | ✓     | ✗                         |
| Change user roles         | ✓     | ✗                         |
| Public capture form       | everyone (no auth)         |

## Project Structure
```
lead-platform/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app + CORS + router registration
│   │   ├── database.py        # Async SQLAlchemy engine + session
│   │   ├── models.py          # SQLAlchemy 2.0 models (User, Lead, Note, ActivityLog)
│   │   ├── schemas.py         # Pydantic v2 request/response models
│   │   ├── auth.py            # JWT + bcrypt utilities
│   │   ├── dependencies.py    # Auth dependencies (get_current_user, require_admin)
│   │   └── routers/
│   │       ├── auth.py        # Register, login, profile, seed
│   │       ├── leads.py       # CRUD + capture + activity
│   │       ├── notes.py       # Notes per lead
│   │       └── users.py       # Admin user management
│   ├── alembic/               # Database migrations
│   ├── tests/                 # pytest async test suite
│   ├── Dockerfile
│   ├── render.yaml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/             # PublicCapture, Login, Dashboard, LeadsTable, LeadDetail, AdminUsers
│   │   ├── components/        # Layout, Sidebar, StatusBadge, StatCard, etc.
│   │   ├── context/           # AuthContext (JWT + user state)
│   │   ├── api/               # Axios client + TanStack Query hooks
│   │   └── __tests__/         # Vitest test suite
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
└── README.md
```
