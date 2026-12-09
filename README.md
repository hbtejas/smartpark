# SmartPark — Smart Parking Lot Management System

A full-stack parking operations platform: visual slot grid, vehicle registry, atomic check-in/check-out, decimal-safe billing, payments, reports, and a role-based console — with a CRED-inspired dark interface.

**Live topology:** React SPA on Vercel · Express API as Vercel serverless functions · Neon PostgreSQL.

---

## Demo accounts (local seed only)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@smartpark.com` | `Password123!` |
| Staff | `staff@smartpark.com` | `Password123!` |

Production databases are bootstrapped by `prisma/seed-prod.ts` with your own admin credentials; demo data is never seeded in production.

---

## Features

- **Auth & RBAC** — bcrypt hashes, short-lived access JWT + rotating refresh token in `HttpOnly` cookies; server-enforced admin/staff permissions.
- **Parking slots** — per-floor grid with availability colours, filters, admin CRUD, delete protection while occupied.
- **Vehicles** — normalised registrations, search/type filters, per-vehicle history.
- **Entry** — lookup-or-register, atomic slot allocation (conditional update + partial unique indexes), immutable rate snapshot, printable ticket.
- **Exit & billing** — server timestamps, grace period, rounding policy, minimum charge, daily cap, `decimal.js` arithmetic, atomic exit + payment + slot release, printable receipt.
- **Payments** — manual Cash/UPI/Card/Other recording, filters, CSV export.
- **Dashboard & reports** — live aggregates, revenue/activity/occupancy charts, daily/monthly/revenue/occupancy/vehicle reports with CSV.
- **Users & settings** — admin-only user management with last-admin protection; lot configuration and editable rates.
- **Live-ish updates** — TanStack Query auto-refresh (20s) on dashboard, slot grid and active sessions.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS · TanStack Query · React Hook Form + Zod · Recharts · Lucide
Node.js · Express · Prisma · PostgreSQL (Neon) · Zod · JWT · bcryptjs · decimal.js
Vitest · Supertest · React Testing Library · Vercel

---

## Repository layout

```
backend/
  prisma/                 schema, migrations, dev seed, seed-prod
  src/
    app.ts                Express app (Vercel service entry)
    config controllers middleware routes utils validators errors swagger
  tests/                  billing, auth, rbac, entry-exit, concurrency
frontend/
  src/
    components (ui, layout, receipts) context lib pages routes types
vercel.json               Services: backend (/api, /health) + frontend (SPA)
```

---

## Local development

### 1. Database

```bash
docker compose up -d        # PostgreSQL 16 on localhost:5432
```

### 2. API

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev                 # http://localhost:5000 · docs at /api/docs
```

### 3. Web

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=/api  (Vite proxies /api → :5000)
npm install
npm run dev                 # http://localhost:5173
```

`frontend/vite.config.ts` proxies `/api` to `http://localhost:5000`, so dev calls are same-origin and cookies behave like production.

### Tests

```bash
cd backend && npm test      # 22 tests (billing, auth, RBAC, entry/exit, concurrency)
cd frontend && npm test     # 12 tests (formatting, login, landing, API errors)
```

> On low-memory machines use `NODE_OPTIONS=--max-old-space-size=2048` and `vitest run --no-file-parallelism`.

---

## Production deployment (Vercel + Neon)

### 1. Neon

1. Create a project and database.
2. Copy two connection strings:
   - **Pooled** → `DATABASE_URL` (append `?sslmode=require&pgbouncer=true` if not present)
   - **Direct** → `DIRECT_URL` (used by `prisma migrate deploy`)

### 2. Single Vercel project (services)

The root `vercel.json` deploys both apps as **services** in one project with one domain:

- `backend/` → **backend** service (Express framework, entry `src/app.ts`), public at `/api/*` and `/health`.
- `frontend/` → **frontend** service (Vite SPA), public at `/*`, with SPA rewrites for deep links.

Import the **repository root** (leave Root Directory empty) so Vercel reads the root `vercel.json`.

Environment variables (Project → Settings → Environment Variables):

| Key | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled URL |
| `DIRECT_URL` | Neon direct URL |
| `JWT_ACCESS_SECRET` | 64-char random |
| `JWT_REFRESH_SECRET` | different 64-char random |
| `FRONTEND_URL` | `https://<project>.vercel.app` |
| `NODE_ENV` | `production` |

`VITE_API_URL` is not required in services mode — the browser calls the same-origin `/api` rewrite. Local `npm run dev` still uses the Vite proxy (`/api` → `http://localhost:5000`, override with `BACKEND_DEV_URL`); under `vercel dev`, Vercel routes `/api` to the backend service.

The backend service build runs `npx prisma generate`; Vercel's Node runtime compiles the TypeScript entry. The backend pins Node 22.x via `engines` because Prisma 5.19 targets Node 20/22 (Vercel's default is newer). Apply migrations once against Neon (not during the build):

```bash
cd backend
DATABASE_URL="<direct url>" DIRECT_URL="<direct url>" npx prisma migrate deploy
```

**Bootstrap the admin once** (from your machine, against Neon):

```bash
cd backend
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at-least-12-chars' ADMIN_NAME='Owner' \
DATABASE_URL="<direct url>" DIRECT_URL="<direct url>" npm run prisma:seed:prod
```

### 3. Local services run

```bash
npx vercel dev
```

`vercel dev` runs both services together and routes `/api/*` to the backend. Use `npx vercel dev --local` to avoid cloud authentication.

### 4. Post-deploy checks

- `/` landing renders; `/login` signs in with the bootstrapped admin.
- `/dashboard` loads live data; deep-link refresh works (Vite SPA fallback).
- Staff account sees no admin nav and gets `403` from `/api/users`.
- `/api/docs` and `/health` return 200.

### Cookies & CORS notes

- Because the SPA and API share one domain, `/api` calls are same-origin and first-party; `SameSite=None` is still set when `NODE_ENV=production`.
- `FRONTEND_URL` only matters for cross-origin requests (e.g. preview URLs). It must exactly match the browser origin or CORS will fail.

---

## API summary

Base: `/api`. Swagger UI: `/api/docs`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| Dashboard | `/dashboard/stats`, `/revenue`, `/vehicle-activity`, `/occupancy`, `/activity-log`, `/recent-entries` |
| Vehicles | `GET/POST /vehicles`, `GET/PUT/DELETE /vehicles/:id`, `GET /vehicles/:id/history` |
| Slots | `GET/POST /parking-slots`, `GET/PUT/DELETE /parking-slots/:id`, `GET /parking-slots/layout` |
| Sessions | `POST /parking-sessions/entry`, `POST /parking-sessions/:id/exit`, `GET /parking-sessions/:id/preview`, list/active/detail |
| Payments | list/detail/create, `PUT /payments/:id/status`, `GET /payments/export/csv` |
| Rates | `GET/POST /rates`, `PUT/DELETE /rates/:id` |
| Reports | `/reports/daily`, `/monthly`, `/revenue`, `/occupancy`, `/vehicles` |
| Users | list/create/detail/update/delete, `POST /users/:id/reset-password` |
| Settings | `GET/PUT /settings` |

Responses use `{ success, data, meta? }` or `{ success: false, error: { message, code } }`.

---

## Data model

`User`, `Vehicle`, `ParkingSlot`, `ParkingSession`, `ParkingRate`, `Payment`, `ActivityLog`, `ParkingSettings`.

UUID keys, UTC timestamps, `Decimal(10,2)` money, enums for role/type/status/method/rounding. Unique `(floor, slotNumber)`, unique registration and rate-per-type, one payment per session. Partial unique indexes enforce one active session per vehicle and per slot. Sessions store a rate snapshot so historical bills never change.

## Billing rules

`durationMinutes = ceil((exit − entry)/60000)` using server time → subtract grace → apply `CEIL_TO_HOUR` or `PER_MINUTE` → apply minimum charge → cap per 24h window when a max daily charge exists. All arithmetic uses `decimal.js`.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Endpoint not found` on login | API base is missing `/api`, or the browser is running a stale bundle. Confirm `VITE_API_URL` ends with `/api` (or `/api` locally), hard-reload, restart Vite. |
| Login succeeds but `/auth/me` 401 | Cookies blocked: check `FRONTEND_URL`, HTTPS, `SameSite=None`, and third-party cookie settings. |
| CORS error | `FRONTEND_URL` must match the exact web origin and the API must allow credentials. |
| Prisma error on Vercel | Ensure `prisma generate` runs in the build and `includeFiles` covers `.prisma`. |

## Limitations

Manual payment recording (no gateway), admin-assisted password reset (no email provider), single parking lot.

## License

MIT
