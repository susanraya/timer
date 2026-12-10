# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| SPA Static Hosting | S3 + CloudFront (SPA origin) | Static React 19 build | CDN edge caching, effectively unlimited for low traffic | dev |
| App Server | EC2 (small instance, API origin) | FastAPI 0.115 on Python 3.12 (uvicorn) | Single tiny instance; vertical only for this low-traffic app | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance, provisioned but idle | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://pce2b84452568.dshared.amplifyapp.local

**Backend URL:** https://ce2b84452568.local.awsapprunner.local

**Database:** PostgreSQL · aisdlc_ce2b84452568

**Version:** cd58a1e8be53

**Commit:** `cd58a1e`

**Finished:** 2026-12-10
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_SPA_Static_Hosting["SPA Static Hosting<br/>S3 + CloudFront (SPA origin)"]
  n_App_Server["App Server<br/>EC2 (small instance, API origin)"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_SPA_Static_Hosting -->|"HTTPS"| n_App_Server
  n_App_Server -->|"TCP/SSL"| n_PostgreSQL
```
<!-- sdlc:auto:end topology -->
