<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Flask
- Express

## Decision Outcome

Chosen option: FastAPI 0.115, because The server's only job is to serve the SPA and a health check; FastAPI 0.115 provides a small dependable way to do that and leaves a trivial path open for a future server feature (e.g. a shared preset link) without re-architecting.

## Consequences

There is very little backend work today, so most of FastAPI's capabilities are unused -- an intentional margin for future growth rather than current need.
<!-- sdlc:auto:end adr -->