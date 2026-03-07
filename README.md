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

Feel free to adapt this setup for deployment (Dockerfiles, hosting, etc.).
