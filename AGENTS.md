# Geek-Pop Architecture & Development Guidelines

This repository is a monorepo containing a Strapi CMS and an Astro frontend (builder).

## Directory Structure
- `builder/`: Astro static/hybrid frontend (Astro 6, TypeScript).
- `cms/`: Strapi v5 headless CMS (Node.js, TypeScript, SQLite/Postgres).
- `docker-compose.yaml`: PostgreSQL database and services.
- `start-dev.sh`: Helper script to launch both development environments.

## Core Rules

1. **Secrets & Environment Variables**:
   - Never commit or log `.env` files or raw tokens.
   - Strapi requires environment variables defined in `cms/.env` (reference: `cms/.env.example`).
   - Astro builder requires configuration defined in `.env` (reference: `.env.example`).

2. **TypeScript & Types**:
   - Always run TypeScript checks or verify types when altering schemas or Astro pages.
   - Strapi generated types live in `cms/types/generated/`.

3. **Database Migrations & Content**:
   - Do not commit SQLite binary files (`*.db`, `*.sqlite`, `*.sqlite3`).
   - Strapi content schemas reside in `cms/src/api/*/content-types/*/schema.json` and components in `cms/src/components/*/`.

4. **Monorepo Commands**:
   - Always specify the target subfolder when running package commands:
     - Builder: `cd builder && npm <command>`
     - CMS: `cd cms && npm <command>`

