# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| GET | / | serve_app | `backend/app/routers/spa.py:47` | Serves the SPA shell. No authentication, session, or payment check anywhere here, |
| POST | /auth/login | login | `backend/app/auth.py:130` | — |
| GET | /auth/me | me | `backend/app/auth.py:138` | — |
| GET | /health | health | `backend/app/main.py:97` | Liveness probe, and the only route here that is not a stub. |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- GET /api/health

**Code only:**

- GET /auth/me
- POST /auth/login
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `89fd1ea`
<!-- sdlc:auto:end source -->
