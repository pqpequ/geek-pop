# Migration Progress Overview

Executive status dashboard tracking the transition from WordPress (Divi) to Strapi v5 & Astro.

| Metric | Development Tasks | Content Backlog Items | Total |
| :--- | :--- | :--- | :--- |
| **TODO** | 5 | 7 | 12 |
| **IN-PROGRESS** | 0 | 0 | 0 |
| **DONE** | 26 | 14 | 40 |
| **BLOCKED** | 0 | 0 | 0 |
| **CANCELED** | 0 | 0 | 0 |

---

## Content Migration Workstreams (Independent from Engineering)

> **Note**: Bulk content migration trackers are maintained strictly independently from the engineering [Development Board](./development-board.md) so feature/infrastructure work and article-by-article content ingestion never mix.

- **[Cine Content Migration Tracker (`cine/[slug]`)](./content-migration-cine.md)**: Complete batch-by-batch ledger for all **329** `cine/[slug]` WordPress articles (**160 `DONE` / 48.6%** — Batches 0–10 `VERIFIED`, Batches 11–15 `PENDING_BUILD_CHECK`; **169 `TODO`** staged across Batches 16–32). Re-rendered deterministically from [`cms/data/cine-inventory.json`](../cms/data/cine-inventory.json).

---

## Migration Workstreams

1. **[Development Board](./development-board.md)**: Engineering tasks (Strapi schema updates, shared components, Astro pages, layouts, styles, migration scripts).
2. **[Content Backlog](./content-backlog.md)**: Catalog of copy, images, and entries to be ingested into the target Strapi instance upon confirmation.
3. **[Cine Content Migration Tracker](./content-migration-cine.md)**: Dedicated batch ledger for the 329 `cine/[slug]` articles (maintained separately from engineering tasks).
4. **[Pages Inventory](./pages-inventory.md)**: Mapping matrix of legacy WordPress/Divi URLs to destination Astro routes.
5. **[Site Map & URL Architecture](./sitemap.md)**: Master routing reference, URL patterns, taxonomies, and 301 redirect matrix.
6. **[Routes Simplification Proposal](./routes-proposal.csv)**: Proposed streamlined Spanish routing architecture removing hybrid/English prefixes and unifying taxonomy/author namespaces.
7. **[GCP Deployment Guide](./gcp-deployment-guide.md)**: Cloud Run architecture, Cloud SQL (PostgreSQL), Cloud Storage, container Dockerfiles, build commands, and environment configuration.
8. **[Terraform Infrastructure (GCP)](../infra/README.md)**: Complete modular HCL IaC for GCP Option 2 (Cloud Run v2, Cloud SQL, Cloud Storage, Secret Manager, Artifact Registry, IAM).
