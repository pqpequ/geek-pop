# Geek-Pop Google Cloud Infrastructure (Terraform)

This directory contains the modular Infrastructure as Code (IaC) definitions using **Terraform** to provision and manage the **Geek-Pop** hybrid platform on **Google Cloud Platform (GCP)**.

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph Client["Users & Editors"]
        Visitor["Reader / Visitor"]
        Editor["Strapi Admin Editor"]
    end

    subgraph GCP["Google Cloud Platform (us-central1)"]
        subgraph GCS["Google Cloud Storage"]
            TFState["Terraform State Bucket<br/>(Encrypted, Versioned)"]
            MediaBucket["Media Uploads Bucket<br/>(Public Read, CORS)"]
        end

        subgraph GAR["Artifact Registry"]
            DockerRepo["Docker Repository<br/>(CMS & Builder Images)"]
        end

        subgraph SM["Google Secret Manager"]
            Secrets["DB Password<br/>Strapi Keys & Salts<br/>Frontend API Token"]
        end

        subgraph CloudRun["Cloud Run (Scale-to-Zero)"]
            AstroService["Astro Frontend (Hybrid SSR)<br/>1 vCPU | 512MiB | min:0, max:5"]
            StrapiService["Strapi Headless CMS<br/>1 vCPU | 1GiB | min:0, max:3"]
        end

        subgraph CloudSQL["Cloud SQL (PostgreSQL 16)"]
            Postgres["Instance: db-f1-micro<br/>Storage: 10GB SSD Auto-resize<br/>Single Zone (ZONAL)"]
        end
    end

    Visitor -->|HTTPS| AstroService
    Editor -->|HTTPS| StrapiService
    AstroService -->|SSR API Requests + Bearer Token| StrapiService
    StrapiService -->|Cloud SQL Unix Socket Proxy| Postgres
    StrapiService -->|Media Assets Upload| MediaBucket
    Visitor -->|Direct CDN Image Read| MediaBucket
    Secrets -.->|Secret Injection| StrapiService
    Secrets -.->|Secret Injection| AstroService
    DockerRepo -.->|Deploy Container Image| AstroService
    DockerRepo -.->|Deploy Container Image| StrapiService
```

---

## Module Files

| File | Purpose |
|---|---|
| `versions.tf` | Required Terraform CLI (>= 1.5.0) and providers (`google` ~> 5.30, `random` ~> 3.6). |
| `variables.tf` | Declarations for all environment variables with types, descriptions, and defaults. |
| `main.tf` | GCP API service enablement (`run`, `sqladmin`, `secretmanager`, etc.) and Artifact Registry. |
| `database.tf` | Cost-effective Cloud SQL PostgreSQL instance (`db-f1-micro`), database, and database user. |
| `storage.tf` | GCS remote state bucket and public media uploads bucket with CORS rules. |
| `secrets.tf` | Cryptographically secure random generators and Secret Manager resources. |
| `cloud_run.tf` | Cloud Run v2 services for Strapi CMS and Astro Builder with secret injection and socket mounts. |
| `iam.tf` | Least-privilege service accounts and IAM role bindings for Cloud Run and Storage. |
| `outputs.tf` | Exported endpoints, database connection strings, bucket names, and service account emails. |
| `terraform.tfvars.example` | Sample variable values template for easy setup without committing credentials. |
| `.gitignore` | Prevents committing `.tfstate`, local caches, and sensitive `.tfvars` files. |

---

## Estimated Monthly Cost Breakdown

| Resource | Configuration | Estimated Cost / Month |
|---|---|---|
| **Cloud SQL (PostgreSQL)** | `db-f1-micro` (0.614 GB RAM, shared core), single-zone | ~$7.67 |
| **Cloud SQL Storage** | 10 GB SSD auto-resize ($0.17/GB) + automated backups | ~$1.70 |
| **Cloud Run (Strapi CMS)** | 1 vCPU, 1GiB, scale-to-zero (`min_instance_count = 0`) | Free tier (up to 2M reqs) / ~$1.00 |
| **Cloud Run (Astro)** | 1 vCPU, 512MiB, scale-to-zero (`min_instance_count = 0`) | Free tier (up to 2M reqs) / ~$1.00 |
| **Cloud Storage (Media & State)** | ~5-10 GB Standard storage + Class A/B operations | ~$0.20 - $0.40 |
| **Artifact Registry** | ~2 container images (~1.5 GB total storage) | ~$0.15 |
| **Secret Manager** | 7 active secret versions (Free tier covers 6) | ~$0.06 |
| **Total Baseline Estimate** | | **~$10.50 – $12.00 / month** |

> [!TIP]
> **Cheaper Alternatives & Cost Considerations:**
> - `min_instance_count = 0` ensures compute costs drop to **$0.00** when there is no traffic.
> - Single zone (`ZONAL`) Cloud SQL is **50% cheaper** than High Availability (`REGIONAL`).
> - PostgreSQL `db-f1-micro` is the smallest viable managed relational instance on GCP.

---

## Deployment Instructions

### 1. Prerequisites
- Google Cloud SDK (`gcloud` CLI) installed and authenticated:
  ```bash
  gcloud auth login
  gcloud auth application-default login
  gcloud config set project <YOUR_GCP_PROJECT_ID>
  ```
- Terraform CLI (v1.5+) installed.

### 2. Configure Variables
Copy the example variables file:
```bash
cp terraform.tfvars.example terraform.tfvars
```
Edit `terraform.tfvars` with your GCP project ID:
```hcl
project_id = "your-gcp-project-id"
region     = "us-central1"
```

### 3. Initialize & Validate
```bash
terraform init
terraform fmt
terraform validate
```

### 4. Review Plan (Safe, Read-Only)
```bash
terraform plan
```

### 5. Apply (Requires Explicit User Approval)
```bash
terraform apply
```

### 6. Remote State Migration (Recommended)
After the first apply creates the state bucket (`<project_id>-geek-pop-tfstate`), uncomment the `backend "gcs"` block in `versions.tf` and run:
```bash
terraform init -migrate-state
```
