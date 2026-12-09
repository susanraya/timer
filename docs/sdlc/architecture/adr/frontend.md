<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because The entire product is interactive, state-heavy browser work -- multiple concurrent labelled countdowns plus a stopwatch updating every second, sound and notification alerts, and localStorage persistence. React 19's component/state model expresses each timer as independent state and renders one responsive build that works the same on desktop and mobile browsers.

## Consequences

A full SPA framework is heavier than vanilla JS for such a small app, but it keeps the concurrent-timer and preset state manageable and consistent across devices.
<!-- sdlc:auto:end adr -->