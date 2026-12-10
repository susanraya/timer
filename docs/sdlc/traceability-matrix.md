# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Open and use the app without signing in | US-001 | 1 | GET /, api_backend, web_frontend | .env.example, README.md, backend/app/main.py, backend/app/routers/spa.py, backend/tests/integration/test_app_access.py +23 more | 6640c08 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | efdf4c0dc695 |
| US-002 | EPIC-001 | Use the app on desktop and mobile browsers | US-002 | 1 | web_frontend | backend/tests/integration/test_us002_responsive.py, frontend/src/index.css, frontend/src/screens/TimerWorkspace.test.tsx, frontend/src/screens/TimerWorkspace.tsx | d383ed9 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | efdf4c0dc695 |
| US-003 | EPIC-002 | Set a countdown duration in hours, minutes and seconds | US-003 | 1 | web_frontend | backend/tests/integration/test_us003_duration_entry.py, frontend/src/screens/TimerWorkspace.test.tsx, frontend/src/screens/TimerWorkspace.tsx | a7fb022 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | efdf4c0dc695 |
| US-004 | EPIC-002 | Start, pause and reset a countdown | US-004 | 1 | web_frontend | backend/tests/integration/test_us004_countdown_control.py, frontend/src/hooks/useCountdown.test.ts, frontend/src/hooks/useCountdown.ts, frontend/src/screens/TimerWorkspace.test.tsx, frontend/src/screens/TimerWorkspace.tsx | ae84593 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | efdf4c0dc695 |
| US-005 | EPIC-003 | Run several countdowns at once | US-005, US-005-T1, US-005-T2, US-005-T3, US-005-T4 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-006 | EPIC-003 | Label each countdown | US-006 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-004 | Be alerted when a countdown reaches zero | US-007 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-008 | EPIC-004 | Receive a browser notification on completion | US-008 | 3 | web_frontend | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-004 | Stop or silence the completion alert | US-009 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-010 | EPIC-005 | Start, pause and reset the stopwatch | US-010 | 1 | web_frontend | backend/tests/integration/test_us010_stopwatch.py, frontend/src/lib/useStopwatch.ts, frontend/src/screens/TimerWorkspace.test.tsx, frontend/src/screens/TimerWorkspace.tsx | a914587 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | efdf4c0dc695 |
| US-011 | EPIC-005 | Record lap times | US-011 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-012 | EPIC-005 | Run the stopwatch alongside countdowns | US-012 | 2 | web_frontend | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-013 | EPIC-006 | Save and reuse timer presets | US-013 | 3 | web_frontend | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-014 | EPIC-006 | Remember last-used settings in this browser | US-014 | 3 | web_frontend | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
<!-- sdlc:auto:end matrix -->
