# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-STACK · approved · source: requirements:technology-stack

Product owner approved a fixed stack: FastAPI backend, AWS hosting, PostgreSQL 16, React 19 frontend. Designs must use exactly these, no substitutions.

Backend: FastAPI 0.115 -- app has no accounts, server data or payments, so the server's only job is serving the page; leaves room for a trivial future addition (e.g. shared preset link). Cloud: AWS -- free, low-traffic, purely a static page to serve; platform default, a tiny instance plus CDN covers usage. Database: PostgreSQL 16 -- no accounts, presets live only in the visitor's browser, so no database is actually exercised by described features; included only as the standard default for future server-side needs (e.g. shared timers, usage counts). Frontend: React 19 -- almost all behavior (multiple labelled countdowns, stopwatch, per-second updates, sound, notifications, local-storage presets) lives in the browser; one responsive React build covers desktop and mobile.

### REQ-SCOPE · approved · source: requirements:scope

Delivery scope is 'lightweight', requirements version 1. In scope: countdown timer, stopwatch, multiple labelled countdowns, local presets, responsive no-login workspace, in-page/browser alerts, free with no payments. Out of scope: native mobile apps with background/OS-level alarms.

In scope: countdown timer with h/m/s entry and start, pause, reset; completion alert at zero; stopwatch with start, pause, reset, laps; multiple simultaneous labelled countdowns alongside the stopwatch; locally saved presets and last-used settings; responsive desktop/mobile layout; instant no-login access; in-page sound and browser notifications (no email/SMS); presets stored browser-only with no accounts or cross-device sync; free to use, no payments or subscriptions. Out of scope -- do not design or build: native mobile app (iOS/Android) with background timers and OS-level alarms.

### REQ-FEAT-OPEN · approved · source: requirements:functional:opening-the-app

Visitors can open and use the app instantly with no login, and the workspace adapts to any screen size.

Open and use without signing in: a visitor can open the app in a browser and immediately see and use the countdown timer and stopwatch, with no account, login, or billing feature anywhere. Adapt to screen size: the workspace adjusts to the browser window so timers and controls are comfortable on both narrow mobile screens and wide desktop screens.

### REQ-FEAT-COUNTDOWN · approved · source: requirements:functional:countdown-timer

Users configure a countdown duration in hours/minutes/seconds, with input validation, and control it via start, pause and reset.

Set a countdown duration: user enters hours, minutes and seconds; app shows the total configured duration ready to start. Validate the entered duration: minutes/seconds values of 60+ or negative are rejected or normalised to a valid non-negative time; if hours, minutes and seconds are all zero the timer will not start and the user can tell a non-zero duration is needed. Start, pause and reset a countdown: user can start it so remaining time decreases, pause to hold its value, resume from where paused, and reset back to its configured starting duration in a stopped state.

### REQ-FEAT-MULTI · approved · source: requirements:functional:multiple-countdowns

Users can run several independent countdowns at once, each optionally labelled.

Run several countdowns at once: user can add and start more than one countdown so they count down independently at the same time; pausing, resetting or removing one countdown affects only that one. Label each countdown: user can give each countdown an optional label shown with it; a countdown with no label still works and remains distinguishable from others.

### REQ-FEAT-ALERTS · approved · source: requirements:functional:completion-alerts

Countdown completion triggers an in-page sound/visual alert and, if permitted, a browser notification; alerts can be dismissed.

Sound and visual completion alert: when a countdown reaches zero, an in-page sound plays and the countdown is shown as completed; with several countdowns running, the alert identifies which one finished by label or position. Browser notification on completion: if notifications are enabled and permission granted, a browser notification is shown on completion, including when the app is in a background tab; enabling notifications prompts the browser permission request if not yet decided. Dismiss or silence an alert: while a completion sound plays, the user can dismiss or acknowledge it so the sound stops, while the countdown stays shown as completed.

### REQ-FEAT-STOPWATCH · approved · source: requirements:functional:stopwatch

A stopwatch with start/pause/reset and lap recording, usable alongside countdowns.

Start, pause and reset the stopwatch: user can start it so elapsed time increases from zero, pause to hold its value, resume from where paused, and reset back to zero in a stopped state. Record lap times: while running, user can record lap times added to a list in order recorded without stopping the overall count; resetting clears both elapsed time and recorded laps. Use stopwatch with countdowns: user can run the stopwatch at the same time as one or more countdowns, all running independently in the same session.

### REQ-FEAT-PRESETS · approved · source: requirements:functional:presets-and-settings

Users can save, reuse and delete countdown presets, and the app remembers last-used settings via browser local storage.

Save and reuse presets: user can save a configured countdown duration as a preset that appears in their list, select a preset to set up a countdown with that duration ready to start, and delete a preset no longer wanted. Remember last-used settings: when the user returns to the app in the same browser, saved presets and last-used settings are restored from browser local storage; presets do not appear in a different browser or device, and are gone if the user clears browser storage.

### NFR-001 · approved · source: requirements:NFR-001

Usability: instant use with no sign-in or payment anywhere in the app.

Any visitor can open the app and start using the countdown timer and stopwatch straight away, with no sign-up, login, or payment step anywhere in the app, and the app is free to use.

### NFR-002 · approved · source: requirements:NFR-002

Compatibility: responsive layout for both mobile and desktop browsers.

The layout adapts to screen size so that on a narrow mobile-width window controls and timer displays stay legible and usable without horizontal scrolling and every action can be triggered by tap, while on a wide desktop window it uses the available space with all controls accessible.

### NFR-003 · approved · source: requirements:NFR-003

Performance: each countdown and the stopwatch keep accurate, independent time.

Each running countdown decreases once per second toward zero and the stopwatch counts upward continuously; when several countdowns and the stopwatch run at once they each keep time independently so pausing, resetting, or finishing one does not affect the others. Target: countdowns decrease once per second.

### NFR-004 · approved · source: requirements:NFR-004

Availability: completion alerts still work without notification permission.

If browser notification permission has not been granted or has been denied, a finished countdown still plays its in-page sound and shows its visual completion alert, and the app continues to work without failing.

### NFR-005 · approved · source: requirements:NFR-005

Privacy: presets and settings stay only in the user's own browser.

Saved presets and last-used settings are stored only in the visitor's own browser, are never sent to a server, and the app keeps no accounts and no cross-device sync.

### NFR-006 · approved · source: requirements:NFR-006

Availability (accepted risk): no server backup or cross-device sync for presets and settings.

It is accepted that presets and settings live only in the local browser with no server storage, backup, or cross-device sync, so they do not appear in another browser or device and are lost if the user clears their browser storage.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-09

**Capabilities in scope:** Countdown timer with hours/minutes/seconds entry and start, pause, reset, Completion alert when a countdown reaches zero, Stopwatch with start, pause, reset and lap times, Multiple simultaneous labelled countdown timers alongside the stopwatch, Locally saved timer presets and last-used settings, Responsive layout for desktop and mobile browsers, Instant no-login access to the timer workspace, In-page sound and browser notifications for alerts (no email or SMS), Presets stored in the browser only, with no accounts or cross-device sync, Free to use with no payments or subscriptions

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | Your app has no accounts, no server data and no payments, so the server's only real job is to deliver the web page to visitors. FastAPI gives you a small, dependable way to serve the app and leaves room for a trivial future addition (say, a shared preset link) without rebuilding anything. It is the platform's default and fits because there is simply very little for a backend to do here. |
| cloud | AWS | The app is free, low-traffic and purely a web page to serve, so hosting needs are modest and predictable. AWS runs it comfortably and, being the platform default, keeps deployment straightforward; a tiny instance plus its CDN easily covers a timer used by people a few minutes at a time. |
| database | PostgreSQL | You were explicit that there are no accounts and that presets live only in the visitor's own browser, so the app stores nothing on a server. No database is actually exercised by the features you described. PostgreSQL is included only as the standard default so a store exists the day you decide to add something server-side, such as shared timers or usage counts. |
| frontend | React | Almost everything your app does lives in the browser: running multiple labelled countdowns and a stopwatch at once, updating them every second, playing a sound, firing a browser notification, and remembering presets in local storage. React is built for exactly this kind of interactive, state-heavy single page, and it runs the same on desktop and mobile browsers so your one responsive build covers every device you named. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Instant No-Login Access and Responsive Workspace

Anyone can open the app in a desktop or mobile browser and immediately use the timer workspace with no account, login, or payment. The layout adapts responsively across screen sizes. Assumption: the app is free with no payments or subscriptions, and there are no user accounts of any kind; no specific scale or regulatory constraints apply beyond standard web privacy practices.

### US-001: Open and use the app without signing in

**Priority:** critical

> As a visitor, I want to open the app and start using the timer workspace immediately without creating an account or logging in, so that I can time something straight away with no friction.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am a first-time visitor with the app URL | I open the app in a browser | the countdown timer and stopwatch tools are visible and usable without any sign-up, login, or payment step |
| AC-002 | I am using the app | I look for any account, login, or billing feature | none is present, because the app requires no accounts and is free to use |

### US-002: Use the app on desktop and mobile browsers

**Priority:** high

> As a user, I want the layout to adapt to my screen size, so that I can use the timers comfortably on both desktop and mobile.

| ID | Given | When | Then |
|---|---|---|---|
| AC-003 | I open the app on a narrow mobile-width browser window | the page loads | the controls and timer displays are legible and usable without horizontal scrolling and all actions can be triggered by tap |
| AC-004 | I open the app on a wide desktop browser window | the page loads | the layout uses the available space and all timer and stopwatch controls remain accessible |

## EPIC-002: Countdown Timer

A countdown timer where the user sets a duration in hours, minutes and seconds and controls it with start, pause and reset. Assumption: this is a core feature per the confirmed understanding.

### US-003: Set a countdown duration in hours, minutes and seconds

**Priority:** critical

> As a user, I want to enter a duration in hours, minutes and seconds, so that I can count down from a specific amount of time.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I am on the countdown timer | I enter values for hours, minutes and seconds | the timer shows the total configured duration ready to start |
| AC-006 | I enter a seconds or minutes value of 60 or more or a negative value | I confirm the entry | the app rejects or normalises the input so the configured duration is a valid non-negative time |
| AC-007 | all of hours, minutes and seconds are zero | I try to start the timer | the timer does not start and I can tell it needs a non-zero duration |

### US-004: Start, pause and reset a countdown

**Priority:** critical

> As a user, I want to start, pause and reset the countdown, so that I can control the timing as my activity progresses.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | a countdown with a configured non-zero duration | I start it | the remaining time decreases once per second toward zero |
| AC-009 | a running countdown | I pause it | the remaining time stops decreasing and holds at its current value until I resume |
| AC-010 | a paused countdown | I resume it | the remaining time continues decreasing from where it was paused |
| AC-011 | a running or paused countdown | I reset it | the countdown returns to its configured starting duration and is stopped |

## EPIC-003: Multiple Simultaneous Labelled Countdowns

Users can run more than one countdown at the same time, each with an optional label, alongside the stopwatch. Assumption (low confidence): multiple simultaneous labelled countdowns were assumed rather than explicitly requested.

### US-005: Run several countdowns at once

**Priority:** high

> As a user, I want to create and run multiple countdown timers simultaneously, so that I can track several activities in parallel.

| ID | Given | When | Then |
|---|---|---|---|
| AC-012 | one countdown is already running | I add another countdown and start it | both countdowns run and count down independently at the same time |
| AC-013 | multiple countdowns are running | I pause or reset one of them | only that countdown is affected and the others keep running |
| AC-014 | I no longer need a countdown | I remove it | it is removed from the workspace and the remaining countdowns are unaffected |

### US-006: Label each countdown

**Priority:** medium

> As a user, I want to give each countdown an optional label, so that I can tell which countdown corresponds to which activity.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | a countdown in the workspace | I enter a label for it | the label is shown with that countdown |
| AC-016 | a countdown with no label entered | I view the workspace | the countdown still works and is distinguishable from the others without requiring a label |

## EPIC-004: Countdown Completion Alerts

When a countdown reaches zero the user is alerted by an in-page sound and a browser notification. Assumption: alerts use an in-page sound and the browser Web Notifications API only; there is no email or SMS.

### US-007: Be alerted when a countdown reaches zero

**Priority:** critical

> As a user, I want an audible sound and a visual alert when a countdown finishes, so that I notice the countdown has completed even if I am not watching the screen.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | a running countdown | its remaining time reaches zero | an in-page sound plays and the countdown is visibly shown as completed |
| AC-018 | multiple countdowns are running | one of them reaches zero | the completion alert identifies which countdown finished (by its label or position) |

### US-008: Receive a browser notification on completion

**Priority:** high

> As a user, I want a browser notification when a countdown finishes, so that I am alerted even when the app is in a background tab.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | I have granted the browser notification permission | a countdown reaches zero | a browser notification is shown indicating the countdown has completed |
| AC-020 | I have not granted or have denied notification permission | a countdown reaches zero | the in-page sound and visual completion alert still occur and the app does not fail |
| AC-021 | notification permission has not yet been decided | I enable notifications for a countdown | the app requests browser notification permission from me |

### US-009: Stop or silence the completion alert

**Priority:** medium

> As a user, I want to dismiss or silence a completion alert, so that the sound does not keep playing after I have acknowledged it.

| ID | Given | When | Then |
|---|---|---|---|
| AC-022 | a completion sound is playing | I dismiss or acknowledge the alert | the sound stops and the countdown remains shown as completed |

## EPIC-005: Stopwatch with Lap Times

A stopwatch that counts upward with start, pause and reset, and records lap times. Assumption: this is a core feature per the confirmed understanding, usable alongside the countdown timers.

### US-010: Start, pause and reset the stopwatch

**Priority:** critical

> As a user, I want to start, pause and reset a stopwatch, so that I can measure how much time has elapsed.

| ID | Given | When | Then |
|---|---|---|---|
| AC-023 | a stopped stopwatch at zero | I start it | the elapsed time increases continuously from zero |
| AC-024 | a running stopwatch | I pause it | the elapsed time stops increasing and holds at its current value until I resume |
| AC-025 | a paused stopwatch | I resume it | the elapsed time continues increasing from where it was paused |
| AC-026 | a running or paused stopwatch | I reset it | the elapsed time returns to zero and the stopwatch is stopped |

### US-011: Record lap times

**Priority:** high

> As a user, I want to record lap times while the stopwatch runs, so that I can capture split times without stopping the overall count.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | a running stopwatch | I record a lap | the lap time is captured and added to a list of laps while the stopwatch keeps running |
| AC-028 | several laps have been recorded | I view the lap list | each lap is shown in the order it was recorded |
| AC-029 | a stopwatch with recorded laps | I reset the stopwatch | the elapsed time and the recorded laps are cleared |

### US-012: Run the stopwatch alongside countdowns

**Priority:** medium

> As a user, I want to use the stopwatch at the same time as my countdowns, so that I can count up and count down in the same session.

| ID | Given | When | Then |
|---|---|---|---|
| AC-030 | one or more countdowns are running | I start the stopwatch | the stopwatch and the countdowns all run independently at the same time |

## EPIC-006: Local Presets and Last-Used Settings

Users can save timer presets and the app remembers last-used settings, stored only in the browser. Assumption: presets and settings persist in browser local storage only; there is no server, no accounts, and no cross-device sync, so clearing browser data removes them.

### US-013: Save and reuse timer presets

**Priority:** medium

> As a user, I want to save a countdown duration as a preset and reuse it later, so that I do not have to re-enter durations I use often.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | a configured countdown duration | I save it as a preset | the preset is stored in the browser and appears in my list of presets |
| AC-032 | a saved preset | I select it | a countdown is set up with that preset's duration ready to start |
| AC-033 | a saved preset I no longer want | I delete it | it is removed from my list of presets |

### US-014: Remember last-used settings in this browser

**Priority:** low

> As a returning user, I want the app to remember my last-used settings in this browser, so that I can continue where I left off without reconfiguring.

| ID | Given | When | Then |
|---|---|---|---|
| AC-034 | I have used the app and set up timers in this browser | I return to the app in the same browser | my saved presets and last-used settings are restored from browser local storage |
| AC-035 | I open the app in a different browser or device | the app loads | my presets do not appear there, because storage is local to each browser with no cross-device sync |
| AC-036 | I clear my browser storage | I reopen the app | the saved presets and last-used settings are gone, consistent with local-only storage |
<!-- sdlc:auto:end epics -->
