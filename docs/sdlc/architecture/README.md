# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

The timer app is a client-heavy SPA: nearly all behavior (multiple countdowns, stopwatch, alerts, persistence) runs in the browser via native Web APIs. The backend only serves the SPA and a health check; there are no accounts, payments, or server-side data.

Approved v1 architecture. Core behaviors (running multiple labelled countdowns and a stopwatch concurrently, per-second ticking, completion sound, browser notifications, preset/last-used persistence) all live in the browser using setInterval/performance timing, HTMLAudioElement, the Web Notifications API, and localStorage. FastAPI 0.115 backend's only job is serving the React 19 SPA and a health endpoint. PostgreSQL 16 is provisioned per the approved default as a future store even though no current feature uses it. Deployed on AWS with the SPA and API on separate origins per platform convention.

### ARCH-002 · approved · source: architecture:component:web_frontend

The Timer Web App is a React 19 single-page app that renders the responsive timer workspace and runs all logic client-side: countdown entry/validation, start/pause/reset, multiple simultaneous labelled countdowns, stopwatch with laps, in-page sound and browser-notification alerts, and local presets/settings in localStorage.

Component: web_frontend, technology React 19. Responsibilities per the architecture record: countdown entry/validation, start/pause/reset controls, running multiple simultaneous labelled countdowns, a stopwatch with laps, in-page sound plus browser-notification completion alerts, and persisting presets/last-used settings locally via localStorage. No accounts or server round-trips are involved in this component's operation.

### ARCH-003 · approved · source: architecture:component:api_backend

The App Server is a FastAPI 0.115 service whose only job is serving the built SPA and exposing a health endpoint. It holds no user data and is designed to leave a trivial path open for a future server-side feature (e.g. a shared preset link).

Component: api_backend, technology FastAPI 0.115. Holds no user data; exists to serve static SPA assets and a health check, and to leave room for future server features (example given: a shared preset link) without rebuilding the service.

### ARCH-004 · approved · source: architecture:component:database

PostgreSQL 16 is provisioned as the standard default data store but is currently unused -- no in-scope feature reads or writes it; all presets and settings remain in the browser.

Component: database, technology PostgreSQL 16, labeled 'default store, currently unused.' Provisioned per approved platform default so a server-side store exists the day something like shared timers or usage counts is added. No current feature exercises it.

### ARCH-005 · approved · source: architecture:critical_path:countdown_tick_and_completion_alert

A configured non-zero countdown ticks down once per second; at zero it plays an in-page sound, shows a visible completed state identifying the countdown by label or position, and fires a browser notification if enabled and permitted. Alerts still work even if notification permission is denied.

Critical path: Countdown tick and completion alert. Decrements once per second toward zero. At zero: plays in-page sound, shows a visible completed state identifying the countdown (by label or position), and conditionally fires a browser notification (requires the feature enabled and permission granted). Designed so alerting still functions (sound/visible state) even when notification permission is denied.

### ARCH-006 · approved · source: architecture:critical_path:multiple_independent_timers_and_stopwatch

Multiple labelled countdowns and the stopwatch run concurrently as independent state entries, so pausing, resetting, removing, or finishing one never affects the others; laps are captured while the stopwatch keeps running.

Critical path: Multiple independent timers and stopwatch. Each countdown and the stopwatch are modeled as independent state entries in the frontend. Actions on one (pause, reset, remove, completion) must not affect the state of the others. The stopwatch supports lap capture while continuing to run.

### ARCH-007 · approved · source: architecture:critical_path:local_presets_and_last_used_settings

Users can save a configured duration as a preset, select a preset to set up a countdown, and delete presets; presets and last-used settings persist via localStorage and are restored on return in the same browser only.

Critical path: Local presets and last-used settings. Operations: save a configured duration as a preset, select a preset to configure a countdown, delete presets. Persistence is via localStorage -- data is restored on return in the same browser, is absent in other browsers, and is lost if storage is cleared. No server-side persistence is involved.

### ARCH-008 · approved · source: architecture:endpoints

The backend exposes exactly two endpoints: one serving the built SPA and one health check for liveness/readiness.

GET / - serves the built React SPA (index and static assets); visitor can use the workspace immediately with no login. GET /api/health - liveness/readiness check for the app server and deployment tooling.

### ARCH-009 · approved · source: architecture:deployment_nodes

Deployment on AWS splits the SPA and API across separate origins: static hosting for the frontend build, a small EC2 instance for the API, and an RDS PostgreSQL instance for the currently-unused database.

Nodes: SPA Static Hosting on S3 + CloudFront, serving the static React 19 build (SPA origin). App Server on EC2 (small instance, API origin), running FastAPI 0.115 on Python 3.12 via uvicorn. PostgreSQL on Amazon RDS for PostgreSQL 16. SPA and API intentionally live on separate origins per platform convention.

### ARCH-010 · approved · source: architecture:technology_decision:frontend

React 19 was chosen over Vue and Svelte for the frontend because the product is almost entirely interactive, state-heavy browser work (concurrent countdowns, stopwatch, alerts, persistence).

Decision: Frontend = React 19. Alternatives considered: Vue, Svelte. Rationale: the entire product is interactive, state-heavy browser work -- multiple concurrent labelled countdowns plus a stopwatch updating every second, sound and notification alerts, and localStorage persistence. React 19's component/state model expresses each timer as independent state and renders one responsive build working the same on desktop and mobile browsers.

### ARCH-011 · approved · source: architecture:technology_decision:backend

FastAPI 0.115 was chosen over Flask and Express because the server's only job is serving the SPA and a health check, while leaving room for a future server-side feature.

Decision: Backend = FastAPI 0.115. Alternatives considered: Flask, Express. Rationale: the server's only job is to serve the SPA and a health check; FastAPI 0.115 provides a small, dependable way to do that and leaves a trivial path open for a future server feature (e.g. a shared preset link) without re-architecting.

### ARCH-012 · approved · source: architecture:technology_decision:database

PostgreSQL 16 was chosen over no server storage or SQLite purely as the platform's standard default, since no in-scope feature currently touches a database.

Decision: Database = PostgreSQL 16. Alternatives considered: None (no server storage), SQLite. Rationale: presets and settings live only in the visitor's browser, so no in-scope feature touches a database; PostgreSQL 16 is provisioned purely as the standard default so a store exists the day something server-side (shared timers, usage counts) is added.

### ARCH-013 · approved · source: architecture:technology_decision:cloud

AWS was chosen over Netlify/Vercel and Cloudflare Pages as the platform default for modest, predictable hosting needs of a free, low-traffic page.

Decision: Cloud = AWS. Alternatives considered: Netlify/Vercel for static hosting, Cloudflare Pages. Rationale: hosting needs are modest and predictable for a free, low-traffic page -- a static SPA on S3/CloudFront, a tiny instance for the API, and an optional RDS instance. AWS as the platform default keeps deployment straightforward.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web_frontend | Timer Web App (SPA) | React 19 | Renders the responsive timer workspace and runs all logic in the browser: countdown entry/validation, start/pause/reset, multiple simultaneous labelled countdowns, stopwatch with laps, in-page sound and browser-notification completion alerts, and local presets/last-used settings persisted in localStorage. | api_backend |
| api_backend | App Server | FastAPI 0.115 | Serves the built SPA and exposes a health endpoint. Holds no user data; leaves a trivial path open for a future server feature (e.g. a shared preset link) without rebuilding. | database |
| database | PostgreSQL (default store, currently unused) | PostgreSQL 16 | Provisioned as the standard default so a server-side store exists the day something like shared timers or usage counts is added. No in-scope feature reads or writes it; all presets and settings stay in the browser. | — |

```mermaid
graph TD
  c_web_frontend["Timer Web App (SPA)"]
  c_api_backend["App Server"]
  c_database["PostgreSQL (default store, currently unused)"]
  c_web_frontend --> c_api_backend
  c_api_backend --> c_database
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Countdown tick and completion alert

A configured non-zero countdown decreases once per second toward zero; at zero it plays an in-page sound, shows a visible completed state identifying the countdown by label or position, and (if enabled and permitted) fires a browser notification. Alerts still work if notification permission is denied.

- **Components:** web_frontend
- **Modules:** countdownStore, useCountdownTick, AlertService, NotificationService
- **Key functions:** validateDuration(h, m, s), startCountdown(id), tick(now), onComplete(id), playSound(), showNotification(label), dismissAlert(id)

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as Timer SPA
  participant Tick as Tick Loop
  participant Alert as Alert Service
  U->>SPA: Start countdown with label
  SPA->>Tick: schedule tick each second
  Tick->>SPA: update remaining time
  Tick->>SPA: remaining reaches zero
  SPA->>Alert: play sound and mark completed
  Alert->>U: in-page sound and visual completed state
  Alert->>U: browser notification if permitted
  U->>SPA: dismiss alert
  SPA->>Alert: stop sound keep completed state
```

### Multiple independent timers and stopwatch

Several labelled countdowns and the stopwatch run concurrently as independent state entries so pausing, resetting, removing, or finishing one never affects the others. Laps are captured while the stopwatch keeps running.

- **Components:** web_frontend
- **Modules:** workspaceStore, countdownStore, stopwatchStore
- **Key functions:** addCountdown(label), removeCountdown(id), pauseCountdown(id), resetCountdown(id), startStopwatch(), recordLap(), resetStopwatch()

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as Timer SPA
  U->>SPA: Add and start countdown A
  U->>SPA: Add and start countdown B
  U->>SPA: Start stopwatch
  SPA->>SPA: tick A, B and stopwatch independently
  U->>SPA: Pause countdown A
  SPA->>SPA: A holds, B and stopwatch keep running
  U->>SPA: Record lap on stopwatch
  SPA->>U: append lap to ordered list
```

### Local presets and last-used settings

The user saves a configured duration as a preset, selects a preset to set up a countdown, and deletes presets. On return in the same browser, presets and last-used settings are restored from localStorage; they are absent in other browsers and gone if storage is cleared.

- **Components:** web_frontend
- **Modules:** presetStore, localStorageAdapter, settingsStore
- **Key functions:** savePreset(duration), listPresets(), applyPreset(id), deletePreset(id), loadLastUsed(), persistLastUsed(state)

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as Timer SPA
  participant LS as Browser localStorage
  U->>SPA: Save current duration as preset
  SPA->>LS: write preset list
  U->>SPA: Reopen app later same browser
  SPA->>LS: read presets and last-used settings
  LS->>SPA: return stored values
  SPA->>U: restore presets and settings
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| SPA Static Hosting | S3 + CloudFront (SPA origin) | Static React 19 build | CDN edge caching, effectively unlimited for low traffic | dev |
| App Server | EC2 (small instance, API origin) | FastAPI 0.115 on Python 3.12 (uvicorn) | Single tiny instance; vertical only for this low-traffic app | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance, provisioned but idle | dev |

| Source | Target | Protocol |
|---|---|---|
| SPA Static Hosting | App Server | HTTPS |
| App Server | PostgreSQL | TCP/SSL |

```mermaid
graph LR
  n_SPA_Static_Hosting["SPA Static Hosting<br/>S3 + CloudFront (SPA origin)"]
  n_App_Server["App Server<br/>EC2 (small instance, API origin)"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_SPA_Static_Hosting -->|"HTTPS"| n_App_Server
  n_App_Server -->|"TCP/SSL"| n_PostgreSQL
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
