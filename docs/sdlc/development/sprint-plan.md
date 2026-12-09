# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Ship the no-login responsive app shell and the core countdown and stopwatch engines (set duration, start/pause/reset).

Capacity: 20 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Open and use the app without signing in | 2 | frontend-agent | — |
| US-002 | Story | Use the app on desktop and mobile browsers | 3 | frontend-agent | US-001 |
| US-003 | Story | Set a countdown duration in hours, minutes and seconds | 3 | frontend-agent | US-001 |
| US-004 | Story | Start, pause and reset a countdown | 5 | frontend-agent | US-003 |
| US-010 | Story | Start, pause and reset the stopwatch | 5 | frontend-agent | US-001 |

## Sprint 2: Sprint 2

Support multiple labelled countdowns running alongside the stopwatch, lap times, and completion alerts with dismiss.

Capacity: 20 points · Committed: 20

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-005 | Story | Run several countdowns at once | 8 | frontend-agent | US-004 |
| ↳ US-005-T1 | Task | Design multi-timer state model | — | frontend-agent | — |
| ↳ US-005-T2 | Task | Implement per-timer start/pause/reset/remove controls | — | frontend-agent | — |
| ↳ US-005-T3 | Task | Build add/remove countdown UI | — | frontend-agent | — |
| ↳ US-005-T4 | Task | Add concurrency tests for multiple countdowns | — | qa-agent | — |
| US-006 | Story | Label each countdown | 2 | frontend-agent | US-005 |
| US-007 | Story | Be alerted when a countdown reaches zero | 3 | frontend-agent | US-004 |
| US-009 | Story | Stop or silence the completion alert | 2 | frontend-agent | US-007 |
| US-011 | Story | Record lap times | 3 | frontend-agent | US-010 |
| US-012 | Story | Run the stopwatch alongside countdowns | 2 | frontend-agent | US-005, US-010 |

## Sprint 3: Sprint 3

Add browser notifications and local-only presets and last-used settings.

Capacity: 20 points · Committed: 11

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-008 | Story | Receive a browser notification on completion | 3 | frontend-agent | US-007 |
| US-013 | Story | Save and reuse timer presets | 5 | frontend-agent | US-003 |
| US-014 | Story | Remember last-used settings in this browser | 3 | frontend-agent | US-013 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
