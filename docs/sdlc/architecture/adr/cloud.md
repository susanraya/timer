<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Netlify/Vercel for static hosting
- Cloudflare Pages

## Decision Outcome

Chosen option: AWS, because Hosting needs are modest and predictable for a free, low-traffic page: a static SPA on S3/CloudFront, a tiny instance for the API, and an optional RDS instance. AWS as the platform default keeps deployment straightforward.

## Consequences

A dedicated static-site host could be cheaper/simpler for a pure SPA, but AWS keeps the whole stack (SPA, API, DB) under one standard provider.
<!-- sdlc:auto:end adr -->