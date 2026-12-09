# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `005ec43` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
timer is a generated full-stack project from the Quorq AI SDLC platform consisting of two independently runnable apps in one repo. The frontend is a Vite + React 19 single-page app whose screens were generated from an approved design and currently run against seeded sample data, using react-router-dom for navigation, react-hook-form/zod for forms, and an openapi-fetch client generated from the backend's OpenAPI schema. The backend is a FastAPI 0.115 service with SQLAlchemy 2 models, Alembic migrations, and bcrypt/PyJWT-based auth; because no backend architecture was approved yet, it ships only a health check and an auth router, with every other endpoint scaffolded as a typed 'not implemented' stub so the API surface and its OpenAPI document exist before behavior is written. The backend defaults to a local SQLite file for easy startup, while PostgreSQL 16 is the approved production/test database.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for npm/Vite/React 19 toolchain)
- Python 3.12
- PostgreSQL 16 (required for backend pytest suite and docker-compose db service)
- Docker (optional, to run the provided docker-compose Postgres service)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and fill in values for any variables it defines (e.g. DATABASE_URL, ALLOWED_ORIGINS, VITE_API_BASE_URL, VITE_API_PROJECT_ID, SECRET_KEY) using placeholders for secrets.
3. (Optional, for Postgres) From the repo root, start the database: docker compose up -d db
4. Set up the backend: cd backend && pip install -r requirements.txt
5. Set up the frontend: cd frontend && npm install
6. Start the backend (it runs Alembic migrations and seeds users automatically on startup): uvicorn app.main:app --reload
7. Start the frontend dev server in another terminal: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app locally with autoreload; applies Alembic migrations and seeds initial users on startup. |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the frontend app for production (does not typecheck). |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit to check types, separate from build. |
| db up | `docker compose up -d db` | Starts the PostgreSQL 16 container defined in docker-compose.yml. |
| gen api client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI schema and regenerates the typed frontend API client (src/api/schema.ts). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | FastAPI service: app code, Alembic migrations, tests, Dockerfile. |
| `backend/app/` | Application package: main.py entrypoint, models, schemas, auth, database session, routers, seeding. |
| `backend/alembic/` | Alembic migration environment and versioned migration scripts for the schema. |
| `backend/tests/` | Pytest unit and integration tests (e.g. auth, health checks). |
| `backend/scripts/` | Utility scripts, including exporting the OpenAPI schema and a smoke test. |
| `frontend/` | Vite + React SPA: approved UI screens, API client, build and test config. |
| `frontend/src/` | Application source: blocks (reusable page/UI components), lib (api, ui, icons, navigation helpers), generated API client, entrypoint. |
| `frontend/e2e/` | Playwright end-to-end specs and support helpers. |
| `.devcontainer/` | Devcontainer configuration for a consistent development environment. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend routers are organized one per architecture component and included into the FastAPI app in main.py.
- All Pydantic request/response models extend a shared ApiModel base so JSON keys are camelCase.
- Unimplemented backend endpoints return a typed StubResponse rather than erroring, keeping the service startable and the OpenAPI document complete.
- Database schema is managed exclusively through Alembic migrations (alembic/versions/), never via SQLAlchemy create_all; migrations run automatically at app startup.
- Backend defaults to a local SQLite file (app.db) via DATABASE_URL, switching transparently to PostgreSQL when DATABASE_URL is set.
- Frontend calls the backend only through the generated openapi-fetch client (src/api/client.ts / schema.ts), never ad-hoc fetch calls.
- Frontend auth: a shared bearer (project id) is sent on every call; after login, a session token from /auth/login is stored and sent ahead of the shared bearer.
- Frontend component tests live beside the components they test; Playwright e2e specs live separately under e2e/.
- All test runs (pytest, vitest, playwright) write JUnit XML to a fixed reports/junit/ path for the platform's dashboard; coverage is also reported in a standard format.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests (requires PostgreSQL; see TESTING.md); writes JUnit XML to reports/junit/pytest.xml. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format | `cd backend && ruff format .` | Formats the backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests with coverage/JUnit reporting. |
| frontend e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from e2e/, booting both backend and frontend locally unless E2E_BASE_URL is set. |
| frontend e2e browser install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs before first run. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the app; the platform gates on this during development. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini missing. | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (they are copied into the Docker image); restore them if removed. |
| Frontend requests to the backend are blocked by CORS. | Set the ALLOWED_ORIGINS environment variable on the backend to a comma-separated list including the frontend's origin; in local dev it defaults to http://localhost:5173. |
| Backend pytest suite fails or can't connect to a database. | The test suite requires PostgreSQL, not the default SQLite; start it with docker compose up -d db and set DATABASE_URL accordingly, per TESTING.md. |
| Playwright e2e tests fail to launch a browser. | Run npm run test:e2e:install first to fetch the Chromium binary before npm run test:e2e. |
| npm run build succeeds but tsc reports type errors later. | Run npm run typecheck explicitly; the build script does not typecheck, so type issues can slip through until this is run. |
<!-- sdlc:auto:end troubleshooting -->
