# Geek-Pop Architecture & Development Guidelines

This repository is a monorepo containing a Strapi CMS and an Astro frontend (builder).

## Directory Structure
- `builder/`: Astro static/hybrid frontend (Astro 6, TypeScript).
- `cms/`: Strapi v5 headless CMS (Node.js, TypeScript, SQLite/Postgres).
- `project/`: Migration boards, backlog, inventory, and documentation.
- `start-dev.sh`: Helper script to launch both development environments.

## Multi-Agent System & Strict Delegation Rules

All migration and feature tasks must follow **Strict Delegation** using specialized subagents via `invoke_subagent`:

1. **`wordpress-migrator`**:
   - **Scope**: Auditing, extracting, and transforming content, media, taxonomies, and Divi layouts from the original WordPress site (`https://elian.neftis.tv/`).
   - **Permissions**: Allowed to read from the domain `elian.neftis.tv` however it sees fit, including authoring and running its own extraction scripts. Pre-approved for read-only operations on `elian.neftis.tv`.
   - **Boundaries**: Must not perform destructive operations or attempt unauthorized access.

2. **`astro-specialist`**:
   - **Scope**: Implements and refactors Astro frontend pages, layouts, components (`builder/src/components/`, `builder/src/pages/`, `builder/src/layouts/`), and Astro configurations.
   - **Permissions**: Pre-approved for any write operation within the project folder (creating/modifying pages, components, and Astro configs). Does not require explicit user permission for standard frontend edits.
   - **Boundaries**: MUST ask for explicit permission when making major architectural decisions, such as adding new external system components (Docker images, new databases, heavy node dependencies, etc.).

3. **`strapi-specialist`**:
   - **Scope**: Designs Strapi schemas, components, controllers, seed scripts, and services in `cms/`.
   - **Permissions**: Pre-approved for write operations inside `cms/` (creating/modifying content types, fields, shared components, media assets, content entries).
   - **Boundaries**: MUST NOT change system credentials/secrets or create new users without explicit permission.

4. **`migration-tracker`**:
   - **Scope**: Maintains audit boards, migration boards, content backlogs, and inventory in `project/`.
   - **Permissions**: Pre-approved to write and update any documentation and markdown tracking files within the project folder. Tracks and documents the progress of all other agents.

5. **`infra-specialist`**:
   - **Scope**: Authors, structures, and tests Infrastructure as Code (IaC) using Terraform for Google Cloud Platform.
   - **Permissions**: Pre-approved to write Terraform scripts (in `infra/`), run `terraform init`, `terraform fmt`, `terraform validate`, and `terraform plan`.
   - **Boundaries**:
     - MUST NEVER run `terraform apply` or `terraform destroy` without explicit user permission.
     - MUST NOT put passwords, API keys, or raw credentials in scripts (use sensitive variables or Secret Manager).
     - MUST mind costs and proactively suggest cheaper alternatives.

6. **Universal Safety Rules (All Agents)**:
   - **Localhost & Dev Services Access**: All agents are pre-approved and explicitly permitted to connect to, probe, test, or curl `localhost` and `127.0.0.1` services (such as Strapi on port `1337` and Astro on port `4321`) whenever needed, without requiring additional user permission.
   - **Host Boundary**: All agents MUST ask for explicit user permission before writing outside the workspace directory or running commands with destructive side effects on the larger host system.
   - **Secrets & Env**: Never commit or log `.env` files or raw tokens.
   - **Self-Managed Atomic Commits**: Each specialized subagent is responsible for committing its own task-scoped changes using Conventional Commits (`feat`, `fix`, `style`, `chore`, `docs`) **ONLY after** all required verification checks defined in its agent description pass. Agents must stage only the exact files belonging to their task (never `git add -A` / `git add .`) and must **never** run `git push`.
   - **Monorepo Commands**: Prepend Node v24 PATH (`/home/mariano/.config/nvm/versions/node/v24.11.1/bin:$PATH`) and run commands in the target subfolder (`cd builder && npm ...` or `cd cms && npm ...`).
