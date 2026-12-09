# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Anyone can open the app on desktop or mobile and immediately use the timer workspace with no account, login, or payment, with a responsive layout.

Assumption: the app is free with no payments or subscriptions, and there are no user accounts of any kind; no specific scale or regulatory constraints apply beyond standard web privacy practices.

**Related:** US-001, US-002

### EPIC-002 · approved · source: planning:EPIC-002

A countdown timer where the user sets a duration in hours, minutes and seconds and controls it with start, pause and reset.

Assumption: this is a core feature per the confirmed understanding.

**Related:** US-003, US-004

### EPIC-003 · approved · source: planning:EPIC-003

Users can run more than one countdown at the same time, each with an optional label, alongside the stopwatch.

Assumption (low confidence): multiple simultaneous labelled countdowns were assumed rather than explicitly requested.

**Related:** US-005, US-006

### EPIC-004 · approved · source: planning:EPIC-004

When a countdown reaches zero the user is alerted by an in-page sound and a browser notification.

Assumption: alerts use an in-page sound and the browser Web Notifications API only; there is no email or SMS.

**Related:** US-007, US-008, US-009

### EPIC-005 · approved · source: planning:EPIC-005

A stopwatch that counts upward with start, pause and reset, and records lap times.

Assumption: this is a core feature per the confirmed understanding, usable alongside the countdown timers.

**Related:** US-010, US-011, US-012

### EPIC-006 · approved · source: planning:EPIC-006

Users can save timer presets and the app remembers last-used settings, stored only in the browser.

Assumption: presets and settings persist in browser local storage only; there is no server, no accounts, and no cross-device sync, so clearing browser data removes them.

**Related:** US-013, US-014
<!-- sdlc:auto:end narrative -->
