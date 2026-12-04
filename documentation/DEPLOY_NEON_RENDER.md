# SupplyShipper: Neon and Render deployment guide (CSC670 Module 4)

This guide migrates the existing SupplyShipper course project from client-side storage to server-side PostgreSQL. It uses **one Neon database** and **two Render services** (static site + Express web service). No paid domain is required.

## A. Create the Neon database

1. Sign in at https://console.neon.tech/ and create a new PostgreSQL project called `supplyshipper`.
2. In **Connect**, choose your database and role; copy the **pooled connection string**. It typically begins with `postgresql://` and has a `-pooler` hostname. Retain `?sslmode=require`.
3. Keep this string private. Do **not** add it to JavaScript, GitHub code, screenshots, or the static site configuration.
4. You do **not** have to run the schema manually: on its first successful startup, the Express backend executes `backend/sql/001_init.sql` and inserts the sample records once. The database persists between Render deploys.

## B. Create the GitHub repository

1. Create a **new** GitHub repository, e.g. `supplyshipper` (separate from the existing `sitetrack` repository).
2. Upload the *contents* of the `SupplyShipper_FullStack_Neon_Render` folder to the repository root, including `render.yaml`, `frontend/`, and `backend/`.
3. Never commit a real `.env` file, password, access token, or database URL. The included `.gitignore` excludes `.env`.

## C. Deploy the API first on Render

At https://dashboard.render.com/, connect your repository to Render. Use the included `render.yaml` Blueprint or create a Web Service manually with:

| Setting | Value |
|---|---|
| Name | `supplyshipper-api` (or another available name) |
| Type | Web Service, Node |
| Root directory | `backend` |
| Plan | Free for course use, if available |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check | `/api/health` |

Backend environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Your secret Neon PostgreSQL URL (never share publicly) |
| `ADMIN_PASSWORD` | Strong unique passphrase, at least 12 characters; choose this yourself |
| `JWT_SECRET` | Random secret, at least 32 characters; Blueprint can generate it |
| `FRONTEND_ORIGIN` | Exact public frontend origin, e.g. `https://your-site.onrender.com` (update after creating static site) |
| `AUTO_SEED` | `true` for the first launch; initial sample seed runs only once |
| `ALLOW_RESET` | `false` for public hosting |

When the API starts, Render logs should report `SupplyShipper API listening on port ...`. Visiting `https://<actual-api-host>/api/health` should return `{"status":"ok"}` after the database becomes available.

## D. Deploy the frontend on Render

Create a **Static Site** using the same repository:

| Setting | Value |
|---|---|
| Name | `supplyshipper-site` (or another available name) |
| Root directory | `frontend` |
| Build command | `node scripts/build.mjs` |
| Publish directory | `dist` |
| `PUBLIC_API_URL` | Exact HTTPS base URL of your API web service, without trailing slash |

Do not put `DATABASE_URL`, `ADMIN_PASSWORD`, or `JWT_SECRET` in frontend settings; they belong on the API only. The frontend build emits a public `js/config.js` containing **only** the API URL.

**Important:** Once Render assigns the real frontend URL, update `FRONTEND_ORIGIN` on the API to that exact URL (scheme + hostname, no trailing slash) and restart/redeploy the API if needed. This allows browser cross-origin requests safely. Since Render service names must be unique, the final URLs may differ from the examples above.

The Render Blueprint (`render.yaml`) can create both services together. Its secret environment variables are marked for manual entry; you will need to update the cross-service URLs after the services receive their addresses.

## E. Verify the live website

1. Open the **actual** frontend URL. A SupplyShipper workspace sign-in form should appear; sign in with `ADMIN_PASSWORD`.
2. Check all seven pages and navigation links. The light/dark theme should persist between pages and refreshes.
3. Create a shipment, save a draft, then update its status to Delivered. Confirm that the Dashboard count changes.
4. Create an item, update its quantity, search for it, and confirm the Dashboard's alerts update.
5. Open a new browser window, sign in again, and verify the **same data** appears (because it is in Neon, not localStorage).
6. Reload/revisit the site. Confirm records persist. Sign out and confirm the workspace requires a password again.
7. Test 390px, 768px, and 1360px widths, the W3C Nu HTML Checker, and CSS Validator again if you changed HTML/CSS.
8. Add the actual public URL, deployment date, and live verification results to your CSC670 Software Design Description.

## F. Notes for the final report

- Frontend host: Render Static Site (`onrender.com` subdomain)
- Backend host: Render Web Service (Node.js + Express)
- Persistent storage: Neon PostgreSQL
- Communication: HTTPS JSON REST API with bearer-token authorization
- Status of this package: architecture and code prepared; **live deployment not yet confirmed**
- No real file uploads, individual user accounts, or carrier tracking are included.

### Troubleshooting

- **Error `Cannot reach SupplyShipper API`:** confirm `PUBLIC_API_URL`, web-service health and Render wake-up, then redeploy the static site if you changed the build-time URL.
- **403 Origin not allowed:** update `FRONTEND_ORIGIN` on the API to the exact static-site origin, then restart/redeploy.
- **503 / API fails to start:** check `DATABASE_URL`, Neon compute availability, SSL and application logs.
- **401 Session expired:** sign in again (sessions expire after eight hours).
- **Static site displays a sign-in page but doesn't accept credentials:** inspect the browser Network tab and API URL configuration; the frontend does not store the password.
- **No reset button:** correct and intentional for public deployments (`ALLOW_RESET=false`).

Sources: https://render.com/docs/blueprint-spec ; https://render.com/docs/static-sites ; https://render.com/docs/deploy-node-express-app ; https://neon.com/docs/get-started-with-neon/connect-neon .
