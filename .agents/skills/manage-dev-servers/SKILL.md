---
name: manage-dev-servers
description: >-
  Manage the development environments for this project (Docker PostgreSQL, Strapi CMS, and Astro builder).
  Use this skill whenever the user asks to start, stop, check, or troubleshoot local dev servers or databases.
---

# Manage Dev Servers

This skill guides running and managing the full stack locally.

## Services Overview
1. **PostgreSQL Database**: Defined in `docker-compose.yaml` (port 5432).
2. **Strapi CMS**: Located in `cms/` (default port: `1337`).
3. **Astro Builder**: Located in `builder/` (default port: `4321`).

## Startup Instructions

### 1. Database
Run PostgreSQL via docker-compose:
```bash
docker compose up -d
```

### 2. Strapi CMS
Ensure `cms/.env` is properly populated (from `cms/.env.example`).
To run Strapi in development:
```bash
cd cms && npm run develop
```
- Admin panel URL: `http://localhost:1337/admin`
- API URL: `http://localhost:1337/api`

### 3. Astro Builder
Ensure root `.env` has appropriate values (e.g. `STRAPI_TOKEN`).
To run Astro frontend:
```bash
cd builder && npm run dev
```
- Local URL: `http://localhost:4321`

### 4. All-in-one Helper
Alternatively, run `./start-dev.sh` to install dependencies and boot both applications simultaneously.

## Verification
- Strapi health check: `curl -s http://localhost:1337/_health` or `http://localhost:1337`
- Astro check: `curl -s http://localhost:4321`

