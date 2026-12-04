# Full-Stack Migration: Test Status

## Completed in the project-build environment

- [x] Frontend is still seven semantic HTML pages with shared CSS and same Figma-based navigation.
- [x] Frontend build generates `dist/` without external NPM dependencies.
- [x] Frontend request code and server modules pass `node --check` syntax validation.
- [x] Six Node automated tests for browser-store REST behavior and page structure pass.
- [x] Eight Node automated tests for token authentication, validation logic, database schema structure, and sample-data IDs pass.
- [x] Local static server responds for the Dashboard and Create Item pages using a CLI HTTP client.
- [x] QA-only mock API responds and denies anonymous record reads (HTTP 401).

## Requires deployed services or an unrestricted browser test environment

- [ ] Install `express`/`pg`, launch the real server, and run migrations against an actual Neon database.
- [ ] Verify authenticated REST create/update/delete against real PostgreSQL.
- [ ] Verify the Render frontend and API URLs, CORS, security settings, and database durability after a redeploy.
- [ ] Repeat the manual browser scenarios and W3C validation after publishing.

**Why pending:** This environment cannot reach the public NPM registry, does not have a Neon database credential, and automated Chromium navigation is blocked by the browser policy. No live database or Render deployment has been claimed as tested.
