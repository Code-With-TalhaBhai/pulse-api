# API Monitoring

This repository now hosts a **separated frontend and backend** architecture:

- **`/frontend`** – Next.js application responsible for UI and client-side logic.
  API calls are proxied to the backend via `/api/*`.

- **`/backend`** – Express server implementing the original API routes.
  Business logic, authentication, and database access live here.

## Development

1. Install dependencies in both projects:
   ```bash
   cd frontend && npm install
   cd ../backend && npm install
   ```

2. Start servers (either separately or concurrently):
   ```bash
   # run frontend only
   cd frontend && npm run dev

   # run backend only
   cd backend && npm run dev

   # or start both together from frontend
   cd frontend && npm run dev:all
   ```

   The frontend proxies `/api` requests to `http://localhost:3001` by default.  You can
   override with `NEXT_PUBLIC_API_BASE` in `frontend/.env.local`.

3. Configure environment variables:
   - `DATABASE_URL` set in `backend/.env` (or via your deployment system)
   - `NEXT_PUBLIC_API_BASE` can be set in frontend environment if you
     deploy frontend and backend to different hosts.

## Cleanup

The old Next.js `app/api/` directory has been removed.  All route
handlers were migrated to the Express backend under `backend/src/routes`.

The shared helpers (`db`, `auth`) live in `backend/src/lib`.  Controllers, middlewares and route modules are grouped under `backend/src` (see
`controllers/`, `middlewares/`, `routes/`).  An `auth` middleware sits in
`middlewares/auth.js` and centralizes session validation so handlers can
access `req.user` directly.  It also bypasses `OPTIONS` requests (CORS
preflight) to avoid 401 responses when the browser checks endpoints like
`POST /teams` or `PATCH /projects`.  Empty `services/` and `utils/` directories are
provided for future business logic and utilities.

Frontend no longer imports the helpers; instead it uses HTTP requests to the API.

---

## Architecture Decisions

The project favors a clear separation of concerns:

* **Backend** – an Express server that exposes a RESTful JSON API.  It owns all
  database access, business rules, authentication, authorization, and rate
  limiting.  The server is stateless aside from the signed `session` cookie used
  for authentication.  CORS is configured to allow a separate frontend host and
  credentials are enabled so cookies flow across origins.
* **Frontend** – a Next.js 16 application that handles user interaction and
  renders the dashboard.  It treats the backend as a black-box API, communicating
  exclusively via `fetch` with `credentials: 'include'`.  SWR is used for
  client-side data fetching and caching.

The split reduces coupling, allows independent deployment and scaling, and
makes it easier to replace or re-use one side (e.g. mobile client).

## Folder Structure

```
/frontend              # Next.js app
  pages/               # UI routes and components
  app/                 # Next 13+ app router structure
  lib/api.ts           # HTTP helper with API_BASE
  hooks/               # custom React hooks (use-auth, use-toast)
  components/          # UI building blocks and dialogs
  public/              # static assets
  styles/              # global CSS
  .env.local           # override NEXT_PUBLIC_API_BASE

/backend               # Express API server
  src/
    controllers/       # request handlers per feature
    routes/            # express.Router instances
    middlewares/       # auth, rateLimiter, etc.
    lib/               # shared utilities (db, auth)
    index.js           # app entrypoint
  scripts/             # one-off maintenance/test scripts
  package.json         # backend deps and scripts
```

The `frontend` directory can be run completely independently; it simply needs
`NEXT_PUBLIC_API_BASE` to point at the backend.  The `backend` directory
contains all server code and is self-sufficient.

## Database Schema Overview

The following tables comprise the core schema (simplified):

* `users` – stores id, name, email, password_hash, created_at
* `teams` – grouping of projects owned by a user
* `team_members` – many‑to‑many join between users and teams with role
  (`owner`, `developer`, `viewer`)
* `projects` – belong to a team and have a name/description
* `api_endpoints` – registered endpoints to monitor (project_id, method, url,
  status, expected_response_time)
* `api_logs` – log entries collected for endpoints (status_code, response_time,
  logged_at, created_by)

Authentication flows verify the `session` cookie and use `team_members` to
check authorization (e.g. only owners/developers may create or modify
endpoints).  Dynamic queries in controllers build `WHERE` clauses with
positional parameters to avoid SQL injection.

## Future Improvements

* **Automated tests** – add unit and integration tests for controllers and
  middleware; use `supertest` for API endpoints.
* **Validation layer** – use `Joi`/`zod` on both client and server to enforce
  request payloads.
* **RBAC** – expand the simple owner/developer roles into a more flexible
  permissions model.
* **Pagination and filtering** – backend already supports `page`/`limit` for
  logs; similar features could be added for endpoints and teams.
* **Deployment** – dockerize both services using the provided
  `Dockerfile`s and `docker-compose.yml`.  Run `docker compose up --build`
  at the workspace root to start both containers (frontend on port 3000,
  backend on 3001).  Environment variables are read from `backend/.env` and
  `frontend/.env.local` respectively.  Override or extend via the
  `environment` section in the compose file.  Set up CI/CD pipelines as
  needed and consider pushing images to a registry.
* **Monitoring & logging** – add structured logging, error tracking (Sentry),
  and metrics (Prometheus) to observe API performance.
* **Security enhancements** – rate-limit key routes, add helmet, enforce HTTPS,
  rotate session tokens, and store password hashes using bcrypt/argon2.

This README should serve as a living document – feel free to update it as the
project grows.  Happy coding!

---

Feel free to adapt this setup for deployment (Dockerfiles, hosting, etc.).
