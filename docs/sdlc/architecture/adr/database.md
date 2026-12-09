<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- None (no server storage)
- SQLite

## Decision Outcome

Chosen option: PostgreSQL 16, because Presets and settings live only in the visitor's browser, so no in-scope feature touches a database. PostgreSQL 16 is provisioned purely as the standard default so a store exists the day something server-side (shared timers, usage counts) is added.

## Consequences

Running an idle managed database adds cost with no current benefit; it buys zero-friction future server-side storage on the standard engine.
<!-- sdlc:auto:end adr -->