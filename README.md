# Mini CRM

A multi-tenant CRM for small sales teams: companies, contacts, a deal pipeline, activities, tasks, a dashboard, team roles and an audit log.

**Live demo:** https://mini-crm-bofb.onrender.com. It runs on a free plan, so the first request after 15 idle minutes takes about a minute to wake the server.

[![CI](https://github.com/njejani-work/mini-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/njejani-work/mini-crm/actions/workflows/ci.yml)

## Features

- **Workspaces:** each organisation's data is isolated from every other's.
- **Roles:** owner, admin and member, with invitations by email link.
- **Sales data:** companies, contacts and deals.
  - Deals move through a drag-and-drop pipeline: lead, qualified, proposal, won, lost.
  - Activities (note, call, email, meeting) and tasks with due dates.
- **Dashboard:** pipeline totals and today's tasks.
- **Audit log:** a record of who changed what.
- **Security:**
  - cookie sessions (HttpOnly, Secure, SameSite=Lax), a CSRF token on every change
  - Argon2 password hashing
  - rate-limited sign-in, Helmet security headers with a strict CSP

## Tech stack

| Layer | Tools |
| --- | --- |
| API | Node 24, Express 5, Prisma 7 (PostgreSQL), Zod, Pino |
| Web | React 19, Vite, TanStack Query, React Router, shadcn/ui, Tailwind CSS, React Hook Form |
| Tests | Vitest + Supertest (API), Vitest + Testing Library + MSW (web), Playwright (end-to-end) |
| Ship | Docker (multi-stage), GitHub Actions CI, Render (host), Neon (Postgres) |

## Project layout

```
apps/
  api/   Express API, Prisma schema, migrations and seed
  web/   React single-page app
  e2e/   Playwright end-to-end tests
docs/    Data model diagram and schema (DBML)
```

In production a single container serves both: the API answers `/api/*` and serves the built React app for every other path, so the browser talks to one origin.

## Run it locally

You need Node 24 and Docker.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start Postgres. Copy `.env.example` to `.env` at the repo root and fill in the `POSTGRES_*` values, then:
   ```bash
   docker compose up -d
   ```
3. Create `apps/api/.env`. Use the same user, password and database as above:
   ```
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DB
   ```
4. Set up the database:
   ```bash
   cd apps/api
   npx prisma generate --config prisma7.config.ts
   npx prisma migrate dev --config prisma7.config.ts
   npx prisma db seed --config prisma7.config.ts
   ```
5. Run both apps, each in its own terminal:
   ```bash
   npm run dev -w apps/api   # http://localhost:4000
   npm run dev -w apps/web   # http://localhost:5173
   ```

The seed creates sample workspaces. Sign in as `navin@sahyadri.example` (owner) with the development password `minicrm-dev-pass`. These accounts exist only in local and test databases.

API docs (Swagger) are at http://localhost:4000/api/docs in development. They are switched off in production.

## Tests

The tests use a separate database. Create `apps/api/.env.test` with a `DATABASE_URL` pointing at a test database, for example `minicrm_test`.

```bash
npm test                          # everything: API, web, then end-to-end
npm test -w apps/api              # API tests (resets and seeds the test database)
npm run test:coverage -w apps/api # API tests with coverage thresholds
npm test -w apps/web              # component tests
npm test -w apps/e2e              # Playwright journeys (starts its own servers on 4100/5174)
```

## Production build

Build and run the production image locally, with the API and web app together at http://localhost:8080:

```bash
docker compose --profile full up --build
```

The container applies pending migrations (`prisma migrate deploy`) and then starts the server.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. On Neon, use the **direct** (non-pooler) string: migrations need a session lock that the pooler can't hold. |
| `WEB_ORIGIN` | Yes in production | The site's public URL. Used for CORS and for links in emails. |
| `NODE_ENV` | Yes | `production` in the container. |
| `PORT` | No | Defaults to 4000. Render sets it for you. |
| `TRUST_PROXY` | No | How many proxies sit in front of the app (default 1). Too low and every visitor looks like the same IP, so they share rate limits. Too high and visitors can fake their IP. On Render behind Cloudflare it is 3. |

## CI/CD

- **CI:** every pull request runs `.github/workflows/ci.yml`:
  - lint and type-check
  - API tests with coverage, web tests and Playwright tests, against a real Postgres
  - a production Docker build
- **Merging:** `main` is protected, so changes merge only through a pull request with passing checks.
- **CD:** Render redeploys automatically once CI passes on `main`.
