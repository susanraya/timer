# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `efdf4c0` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
timer is a generated full-stack app with two parts in one repository: a FastAPI backend (backend/) and a Vite + React 19 SPA frontend (frontend/). The backend exposes a health check, a stub auth flow (JWT-based login/me), and serves the compiled frontend at GET /; its schema is managed by Alembic migrations against PostgreSQL in production (SQLite by default for local dev). The frontend is a set of approved, generated screens (currently a single Timer Workspace route) that run on seeded sample data and talk to the backend through a generated openapi-fetch client. There is no sign-up/login gate in front of the app itself.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for npm scripts, Vite 6, React 19)
- Python 3.12 (matches backend/Dockerfile)
- pip
- PostgreSQL 16 (approved stack; required for backend pytest/e2e runs, see TESTING.md)
- Docker and Docker Compose (optional, to run the bundled Postgres via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and adjust values (e.g. DATABASE_URL, ALLOWED_ORIGINS, FRONTEND_DIST_DIR) as needed for your environment.
3. (Optional) Start a local Postgres: docker compose up -d db
4. cd backend && pip install -r requirements.txt
5. Run the backend: uvicorn app.main:app --reload (this applies Alembic migrations and seeds initial users on startup)
6. In a separate terminal: cd frontend && npm install
7. Run the frontend dev server: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Starts the FastAPI app with auto-reload; runs DB migrations and seeding on startup. |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the frontend (does not typecheck) into frontend/dist, which the backend can serve via FRONTEND_DIST_DIR. |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally for manual checking. |
| db (docker) | `docker compose up -d db` | Starts the Postgres 16 container defined in docker-compose.yml. |
| gen:api | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI spec and regenerates the typed frontend API client/schema. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests, and the Dockerfile. |
| `backend/app` | Application code: main.py entrypoint, routers, models, schemas, auth, database session, seeding. |
| `backend/alembic` | Alembic migration environment and versioned schema migrations. |
| `backend/tests` | Unit and integration pytest suites (one file per user story / endpoint area). |
| `backend/scripts` | Helper scripts: OpenAPI export and a smoke test. |
| `frontend` | Vite + React 19 SPA: approved generated screens running on seeded sample data. |
| `frontend/src` | App source: screens, reusable blocks/UI library, hooks, generated API client, brand/theme files. |
| `frontend/e2e` | Playwright end-to-end specs and support helpers. |
| `.devcontainer` | VS Code devcontainer configuration. |
| `.quorq` | Platform metadata (handoff and project-start records) used by the Quorq SDLC platform. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every Pydantic model extends ApiModel (app/api_model.py) so backend JSON is camelCase.
- One FastAPI router per architecture component; generated routes are typed stubs (StubResponse) until implemented.
- Database schema comes only from Alembic migrations (alembic/versions/), never from SQLAlchemy create_all.
- Request-scoped DB sessions via the get_db dependency in app/database.py.
- Frontend screens live one-per-file under src/screens/; shared UI vocabulary lives in src/lib/ui.tsx and src/lib/icons.tsx; brand tokens in src/lib/brand.ts and index.css.
- Frontend API calls go only through the generated client in src/api/client.ts (produced by npm run gen:api), not ad hoc fetch calls.
- Component tests sit beside the component they cover (e.g. *.test.tsx); Playwright acceptance tests live separately under frontend/e2e.
- Both backend (pytest) and frontend (Vitest/Playwright) test runs write JUnit XML to a fixed reports/junit folder for platform reporting.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests; requires a PostgreSQL database (see TESTING.md). |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format | `cd backend && ruff format .` | Formats the backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests with coverage/JUnit reporting. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the frontend app; this is the gate the platform runs. |
| frontend format check | `cd frontend && npm run format:check` | Checks Prettier formatting without writing changes. |
| frontend e2e install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs. |
| frontend e2e | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests; without E2E_BASE_URL it boots the backend and a frontend preview build locally. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory are present beside backend/app (they are copied by the Dockerfile and required for prepare_database() to run migrations). |
| Frontend calls to the API fail in the browser with a CORS error. | Set ALLOWED_ORIGINS (comma-separated) to include the frontend's origin; in dev, http://localhost:5173 and http://127.0.0.1:5173 are allowed by default. |
| `npm run build` succeeds but the app later fails type checks or deployment. | Run `npm run typecheck` (tsc --noEmit) separately, since `npm run build` does not typecheck. |
| `pytest` fails or cannot connect to a database. | Point DATABASE_URL at a running PostgreSQL instance (e.g. via `docker compose up -d db`); see TESTING.md for details, as SQLite (the default) is not the test target. |
| GET / in the backend shows a bare fallback shell instead of the real app. | Run `npm run build` in frontend/ and point FRONTEND_DIST_DIR at the resulting frontend/dist directory (or rely on the default location next to the repo). |
<!-- sdlc:auto:end troubleshooting -->
