# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `d11e64f` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
timer is a generated full-stack app: a Vite + React 19 single-page frontend (currently running on seeded sample data) paired with a FastAPI 0.115 backend whose routes are scaffolded stubs returning typed placeholders until implemented. The backend persists through SQLAlchemy models migrated with Alembic, defaults to a local SQLite file for easy bootstrapping, and is designed to run against PostgreSQL 16 in deployment/tests. The FastAPI app also serves the compiled frontend bundle (and a minimal fallback shell when no build is present) from a single process, with simple bearer/JWT-based auth (app/auth.py) and no sign-up/payment gate in front of the SPA itself.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for Vite/React 19 frontend tooling)
- Python 3.12
- pip
- PostgreSQL 16 (for backend tests and production-like runs; SQLite is the local default)
- Docker and docker-compose (to run the bundled Postgres service)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Copy .env.example to .env and adjust values as needed (e.g. FRONTEND_DIST_DIR, DATABASE_URL, ALLOWED_ORIGINS).
2. Start the database if you want PostgreSQL instead of the SQLite default: docker-compose up -d db
3. cd backend && pip install -r requirements.txt
4. Run the backend (it applies Alembic migrations and seeds users on startup): uvicorn app.main:app --reload
5. In a separate shell, cd frontend && npm install
6. Run the frontend dev server: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI service locally; applies Alembic migrations and seeds data on startup. |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the SPA into frontend/dist (no typecheck); point backend's FRONTEND_DIST_DIR at this to have it served by FastAPI. |
| frontend preview | `cd frontend && npm run preview` | Serves the built frontend bundle for local verification. |
| db | `docker-compose up -d db` | Starts a PostgreSQL 16 container defined in docker-compose.yml. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI schema and regenerates the typed frontend API client/types from it. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app/ (routers, models, schemas, auth, database, seed), alembic/ (migrations), tests/ (unit and integration), scripts/ (OpenAPI export, smoke test), Dockerfile, requirements.txt. |
| `backend/app` | Application code: main.py entrypoint, routers/, models.py, schemas.py, auth.py, database.py, seed.py, api_model.py. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts. |
| `backend/tests` | Unit and integration tests, organized by user story (us00x) plus core app tests. |
| `backend/scripts` | Utility scripts: export_openapi.py and smoke.py. |
| `frontend` | Vite + React SPA: src/ (screens, hooks, lib, API client), e2e/ (Playwright specs), coverage/ reports, package.json and build/lint/test config. |
| `frontend/src` | App source: screens/ (approved screens), blocks/ (UI building blocks), hooks/, lib/ (ui vocabulary, brand tokens, API helpers), api/ (generated OpenAPI client and schema). |
| `frontend/e2e` | Playwright acceptance test specs, one per user story, plus shared support helpers. |
| `.devcontainer` | Devcontainer configuration for a consistent development environment. |
| `.quorq` | Platform metadata (handoff and project-start records) for the Quorq SDLC tooling. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend: one router per architecture component owning its endpoints; every generated route starts as a stub returning a typed StubResponse until implemented.
- All Pydantic request/response models extend ApiModel, which serializes to camelCase JSON (app/api_model.py).
- Database schema is managed exclusively through Alembic migrations, never SQLAlchemy create_all; the app runs migrations on startup (app/main.py prepare_database).
- Frontend screens live one-per-module in src/screens/, built against the shared component/icon vocabulary in src/lib/ui.tsx and src/lib/icons.tsx and the brand tokens in src/lib/brand.ts / index.css.
- Frontend component tests sit beside the code they cover (e.g. *.test.tsx next to components); Playwright e2e specs are named per user story (us0xx-*.spec.ts) in e2e/.
- API client code (src/api/client.ts, src/api/schema.ts) is generated via npm run gen:api from the backend's exported OpenAPI document, not hand-written.
- Backend linting/formatting via ruff (ruff.toml); frontend via ESLint + Prettier (eslint.config.js, .prettierrc).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests (JUnit XML written to reports/junit/pytest.xml); PostgreSQL is required for full integration coverage (see TESTING.md). |
| backend lint | `cd backend && ruff check .` | Lints the backend codebase. |
| backend format check | `cd backend && ruff format .` | Formats backend code with ruff. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests under src/, with coverage and JUnit reporting configured in vite.config.ts. |
| frontend e2e | `cd frontend && npm run test:e2e` | Runs Playwright acceptance specs in e2e/; builds/serves the frontend and boots the backend locally unless E2E_BASE_URL is set. |
| frontend e2e browser install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs before running e2e tests. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the frontend; this is the gate the platform runs during development. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit to catch type errors not caught by the build. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| GET / serves a bare fallback shell instead of the real app | Run npm run build in frontend/ and set FRONTEND_DIST_DIR (see .env.example) to point the backend at frontend/dist, or run it from the default location next to the repository's frontend/ folder. |
| Backend fails to start with an error about alembic.ini being missing | Ensure alembic.ini and the alembic/ directory remain beside backend/app/ (the Dockerfile copies both into the image); restore them if removed. |
| Frontend calls to the API are blocked by CORS | Set ALLOWED_ORIGINS (comma-separated) to include the frontend's origin; in development the backend already allows http://localhost:5173 and http://127.0.0.1:5173 by default. |
| pytest integration tests fail or behave unexpectedly against SQLite | Point DATABASE_URL at a PostgreSQL 16 instance (e.g. via docker-compose up -d db) as described in TESTING.md; SQLite is only the convenience default for local, non-test runs. |
| npm run build succeeds but tsc reports errors | This is expected per frontend/README.md -- build does not typecheck; run npm run typecheck separately and fix issues before relying on strict typing. |
<!-- sdlc:auto:end troubleshooting -->
