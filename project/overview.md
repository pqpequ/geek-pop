# Migration Progress Overview

Executive status dashboard tracking the transition from WordPress (Divi) to Strapi v5 & Astro.

| Metric | Development Tasks | Content Backlog Items | Total |
| :--- | :--- | :--- | :--- |
| **TODO** | 5 | 7 | 12 |
| **IN-PROGRESS** | 0 | 0 | 0 |
| **DONE** | 25 | 14 | 39 |
| **BLOCKED** | 0 | 0 | 0 |
| **CANCELED** | 0 | 0 | 0 |

---

## Migration Workstreams

1. **[Development Board](./development-board.md)**: Engineering tasks (Strapi schema updates, shared components, Astro pages, layouts, styles, migration scripts).
2. **[Content Backlog](./content-backlog.md)**: Catalog of copy, images, and entries to be ingested into the target Strapi instance upon confirmation.
3. **[Pages Inventory](./pages-inventory.md)**: Mapping matrix of legacy WordPress/Divi URLs to destination Astro routes.
4. **[Site Map & URL Architecture](./sitemap.md)**: Master routing reference, URL patterns, taxonomies, and 301 redirect matrix.
5. **[Routes Simplification Proposal](./routes-proposal.csv)**: Proposed streamlined Spanish routing architecture removing hybrid/English prefixes and unifying taxonomy/author namespaces.
6. **[GCP Deployment Guide](./gcp-deployment-guide.md)**: Cloud Run architecture, Cloud SQL (PostgreSQL), Cloud Storage, container Dockerfiles, build commands, and environment configuration.
7. **[Terraform Infrastructure (GCP)](../infra/README.md)**: Complete modular HCL IaC for GCP Option 2 (Cloud Run v2, Cloud SQL, Cloud Storage, Secret Manager, Artifact Registry, IAM).
