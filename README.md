# SupplyShipper — Neon + Render Full-Stack Edition

This is the CSC670 SupplyShipper site, upgraded from the Module 3 browser-storage demo to a real client/server application, using the same **Neon PostgreSQL + Render** hosting arrangement as SiteTrack.

## Project architecture

```
Browser: HTML/CSS/JavaScript pages (7 screens)
   │  HTTPS; bearer token in tab-scoped sessionStorage
   ▼
Render Static Site: supplyshipper-site
   │  JSON REST API requests
   ▼
Render Web Service: Node.js + Express (backend/)
   │  parameterized SQL over encrypted PostgreSQL connection
   ▼
Neon: PostgreSQL (shipments, inventory_items, metadata, sequences)
```

The existing approved seven-page HTML interface is preserved (not rewritten into React). Records now live in PostgreSQL and are shared among signed-in browsers. The selected light/dark theme remains in browser localStorage. Selected attachments record *filenames only*, not actual file uploads.

The API uses a course-demo **single shared workspace password** and HMAC-signed short-lived bearer tokens; it is not a full multi-user RBAC system. Do not reuse the shared password on another account or put real business data into this demonstration.

## Project directories

- `frontend/`: Dashboard, Shippers (Create/My/Find), Items (Create/My/Find), assets, CSS, JS, and tests. Build writes `frontend/dist/`.
- `backend/`: Express API, PostgreSQL integration, schema, demo seed data, and tests.
- `render.yaml`: Render Blueprint for **two** services, both on Render.
- `documentation/DEPLOY_NEON_RENDER.md`: Step-by-step cloud deployment instructions.
- `qa/mock-api.mjs`: Temporary in-memory server for frontend tests only; **never use as production API**.

## Quick local run (requires a Neon database)

1. Create a Neon PostgreSQL project and copy its connection URL containing `sslmode=require`.
2. Copy `.env.example` to `backend/.env` and edit `DATABASE_URL`, `ADMIN_PASSWORD` (at least 12 characters), and `JWT_SECRET` (at least 32 random characters). Keep `FRONTEND_ORIGIN=http://localhost:4173`, `PORT=4180`.
3. In a terminal, run `cd backend && npm install && node --env-file=.env src/server.mjs`.
4. In a second terminal, run `cd frontend && npm run dev` (Node.js 20+ required; no frontend npm dependencies).
5. Open **http://localhost:4173/**, enter your `ADMIN_PASSWORD`, and explore the seven pages.

On first startup the backend creates the database schema. With `AUTO_SEED=true` it inserts the sample records **once**, leaving future edits intact on restarts. Disable the reset feature on public hosting by using `ALLOW_RESET=false`.

## Commands and validation

```sh
cd frontend && npm test && npm run build
cd backend && npm test
```

The API requires `npm install` because it uses `express` and `pg`. This ZIP does not include `node_modules` or any secrets. Full live database/API tests need the Neon connection and a successful dependency installation.

## Security and data limitations

- Database connection string and admin password are stored only as server environment variables.
- API operations require a signed, expiring access token. Login is rate-limited per instance.
- Requests use parameterized SQL; the frontend escapes record values inserted into HTML.
- All changes are shared among signed-in visitors. The app does **not** provide per-user accounts or authorization roles, auditing, backups, real shipment carrier tracking, or file storage.
- `AUTO_SEED` inserts course sample data on the first launch only. `ALLOW_RESET` defaults to disabled for deployed sites.
- The theme stays local to the current browser even though records live in Neon.

**Status:** Code, schema and deployment configuration prepared; **not yet deployed**. To complete Module 4, connect Neon and Render (or follow the deployment guide), create the public services, and record their actual URLs. Do not claim a deployed URL until those external steps succeed.
