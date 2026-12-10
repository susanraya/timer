# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Lets any visitor open the app on desktop or mobile and immediately use the timer workspace with no account, login, or payment, in a layout that adapts responsively to screen size.

Goal: instant no-login access plus a responsive workspace. Assumption stated in input: the app is free with no payments or subscriptions, and there are no user accounts of any kind; no specific scale or regulatory constraints apply beyond standard web privacy practices.

**Related:** US-001, US-002

### EPIC-002 · approved · source: planning:EPIC-002

Core countdown timer feature: user sets a duration in hours, minutes and seconds and controls it with start, pause and reset.

Assumption stated in input: this is a core feature per the confirmed understanding.

**Related:** US-003, US-004

### EPIC-003 · approved · source: planning:EPIC-003

Lets users run more than one countdown at the same time, each with an optional label, alongside the stopwatch.

Assumption stated in input (flagged low confidence): multiple simultaneous labelled countdowns were assumed rather than explicitly requested by stakeholders.

**Related:** US-005, US-006

### EPIC-004 · approved · source: planning:EPIC-004

When a countdown reaches zero, the user is alerted via an in-page sound and a browser notification, and can dismiss the alert.

Assumption stated in input: alerts use an in-page sound and the browser Web Notifications API only; there is no email or SMS channel.

**Related:** US-007, US-008, US-009

### EPIC-005 · approved · source: planning:EPIC-005

A stopwatch that counts upward with start, pause and reset, records lap times, and can run simultaneously with countdowns.

Assumption stated in input: this is a core feature per the confirmed understanding, usable alongside the countdown timers.

**Related:** US-010, US-011, US-012

### EPIC-006 · approved · source: planning:EPIC-006

Users can save timer presets and the app remembers last-used settings, stored only in the browser with no server-side persistence.

Assumption stated in input: presets and settings persist in browser local storage only; there is no server, no accounts, and no cross-device sync, so clearing browser data removes them.

**Related:** US-013, US-014

### SPRINT-1 · approved · source: plan:Sprint 1

Ship the no-login responsive app shell and the core countdown and stopwatch engines (set duration, start/pause/reset).

Capacity 20. Plan version 1, approved. Item-to-sprint assignment is not explicit in the input; inferred from the goal text (app shell, countdown engine, stopwatch engine) plus story points: US-001(2)+US-002(3)+US-003(3)+US-004(5)+US-010(5)=18 of 20 capacity, leaving stopwatch lap/label/alert work for later sprints per their own goals.

**Related:** EPIC-001, US-001, US-002, EPIC-002, US-003, US-004, US-010

### SPRINT-2 · approved · source: plan:Sprint 2

Support multiple labelled countdowns running alongside the stopwatch, lap times, and completion alerts with dismiss.

Capacity 20. Plan version 1, approved. Item-to-sprint assignment is not explicit in the input; inferred from the goal text plus story points, which sum exactly to capacity: US-005(8)+US-006(2)+US-011(3)+US-012(2)+US-007(3)+US-009(2)=20. Includes US-005's four unpointed tasks (multi-timer state model, per-timer controls, add/remove UI, concurrency tests) which support US-005.

**Related:** EPIC-003, US-005, US-005-T1, US-005-T2, US-005-T3, US-005-T4, US-006, US-011, US-012, US-007, US-009

### SPRINT-3 · approved · source: plan:Sprint 3

Add browser notifications and local-only presets and last-used settings.

Capacity 20. Plan version 1, approved. Item-to-sprint assignment is not explicit in the input; inferred as the remaining items after Sprints 1-2, matching the goal text: US-008(3)+US-013(5)+US-014(3)=11 of 20 capacity.

**Related:** US-008, US-013, US-014
<!-- sdlc:auto:end narrative -->
