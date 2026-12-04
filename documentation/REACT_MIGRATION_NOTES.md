# Module 4 — React frontend rewrite

The user interface was rewritten from seven standalone HTML documents with DOM-injected JavaScript into a React + TypeScript single-page application (SPA) using Vite and React Router. The Express REST API and Neon PostgreSQL database are unchanged.

## Page mapping

| Earlier HTML page | React route | Purpose |
|---|---|---|
| `index.html` | `/` | Dashboard with shipment chart and inventory counts |
| `create-shipper.html` | `/shippers/new` | New shipment or draft |
| `my-shippers.html` | `/shippers` | List and edit shipments |
| `find-shipper.html` | `/shippers/find` | Search and filter shipments |
| `create-item.html` | `/items/new` | New inventory item |
| `my-items.html` | `/items` | List and edit items |
| `find-item.html` | `/items/find` | Search and filter items |

The old `.html` paths redirect to the new routes for backwards compatibility. The Render static site rewrite routes browser refreshes and deep links to the single `index.html` shell.

## Reusable components

- `Layout.tsx` — shared brand header, warehouse hero, full-width navigation, secondary menus, theme control, footer, login and toast.
- `Dashboard.tsx` — KPI cards, conic-gradient shipment donut, inventory totals, and recent record tables.
- `Forms.tsx` — controlled React shipment and item forms, client-side validation, editable record fields, and preview summaries.
- `RecordPages.tsx` — tabular record lists, pagination, search filters, view/edit dialogs, and deletion controls.
- `Fields.tsx` — accessible labeled form controls, validation messages, status badges, tables.
- `App.tsx` — API-backed state, login, protected routes, record CRUD, and navigation.

The `src/lib/logic.js` file carries forward the existing tested business rules. No SQL or password is shipped to the browser; frontend requests are made to the Render API with a session bearer token. Theme choice remains in `localStorage`.

## Verification

- Backend automated tests: 8 passing.
- Frontend migration + business-rule checks: 6 passing.
- 9 TypeScript/TSX source modules pass a syntax/transpilation check using the available TypeScript compiler.
- **Production Vite build / browser integration: not yet verified** because npm registry access was unavailable during generation. Run `cd frontend && npm install && npm run build` with network access and resolve any resulting errors before deploying.
- The old Module 3 W3C validation screenshots only cover the earlier standalone HTML version. Revalidate the rendered React application for accessibility and browser behavior after deployment.

## Deployment

Neon project: SupplyShipper, separate from SiteTrack. Render Blueprint: `render.yaml`, creating a frontend static site and a backend Node.js web service. Set `VITE_API_BASE_URL` to the API's **public Render HTTPS origin** at build time. Set API's `FRONTEND_ORIGIN` to the frontend's **exact public Render HTTPS origin**. Keep `DATABASE_URL`, `ADMIN_PASSWORD` and `JWT_SECRET` as private backend environment variables.

No new deployment is claimed by this file. Render services require the source to be pushed to a Git repo; check the actual build and API health once deployed.
