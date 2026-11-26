# Google Cloud Platform (GCP) Deployment Guide

This guide provides end-to-end instructions for deploying the **Cultura Geek & Pop** monorepo to Google Cloud Platform using **Option 2 (Hybrid Architecture)**:
- **Frontend**: Astro SSR / Hybrid container running on **Cloud Run** (`builder/` with `@astrojs/node` standalone server adapter).
- **Backend / Headless CMS**: Strapi v5 container running on **Cloud Run** (`cms/` with PostgreSQL driver).
- **Database**: Managed **Cloud SQL for PostgreSQL** instance.
- **Media Assets**: Google **Cloud Storage (GCS)** bucket for permanent media storage.

---

## 1. Cloud Architecture & Topology

```mermaid
flowchart TD
    subgraph Users ["Internet / Users"]
        ClientBrowser["Web Browser"]
    end

    subgraph GCP ["Google Cloud Platform Project"]
        subgraph Networking ["Domains & Routing"]
            DomainMap["Cloud Run Domain Mapping / Cloud Load Balancing"]
        end

        subgraph CloudRun ["Cloud Run (Fully Managed Containers)"]
            AstroService["Astro Frontend Service\n(Node.js Standalone SSR/Hybrid)\nPort: 8080 / 4321"]
            StrapiService["Strapi CMS Service\n(Headless API & Admin Panel)\nPort: 1337 / 8080"]
        end

        subgraph StorageLayer ["Managed Storage Services"]
            CloudSQL[("Cloud SQL\nPostgreSQL 16 Instance\n(Database: strapi)")]
            GCSBucket[("Cloud Storage Bucket\n(Media Assets: uploads)")]
        end
    end

    ClientBrowser -->|HTTPS elian.neftis.tv| DomainMap
    DomainMap -->|Default Traffic| AstroService
    DomainMap -->|API / Admin Traffic\ncms.elian.neftis.tv| StrapiService
    
    AstroService -->|Internal / REST API Queries| StrapiService
    AstroService -->|POST /api/contacto| StrapiService
    StrapiService -->|Unix Socket /cloudsql/...| CloudSQL
    StrapiService -->|Media Upload & Delivery| GCSBucket
    ClientBrowser -->|Direct CDN Media Fetch| GCSBucket
```

---

## 2. Prerequisites & Initial GCP Project Setup

### 2.1. Authenticate and Select Project
```bash
# Login to GCP CLI
gcloud auth login

# Set your active GCP project ID
export PROJECT_ID="geek-pop-production"
gcloud config set project ${PROJECT_ID}

# Set default region (e.g., us-central1 or us-east1)
export REGION="us-central1"
gcloud config set run/region ${REGION}
```

### 2.2. Enable Required Google Cloud APIs
```bash
gcloud services enable \
    run.googleapis.com \
    sqladmin.googleapis.com \
    storage.googleapis.com \
    cloudbuild.googleapis.com \
    artifactregistry.googleapis.com \
    secretmanager.googleapis.com
```

### 2.3. Create Artifact Registry Repository
Create a Docker repository to store built container images:
```bash
gcloud artifacts repositories create geek-pop-repo \
    --repository-format=docker \
    --location=${REGION} \
    --description="Docker repository for Geek-Pop Astro and Strapi"
```

---

## 3. Database: Cloud SQL (PostgreSQL)

Strapi v5 requires a persistent relational database. For production on GCP, use **Cloud SQL for PostgreSQL**.

### 3.1. Create Cloud SQL PostgreSQL Instance
```bash
# Create PostgreSQL instance (db-f1-micro for dev, db-custom-2-7680 for production)
gcloud sql instances create geek-pop-db \
    --database-version=POSTGRES_16 \
    --tier=db-custom-1-3840 \
    --region=${REGION} \
    --storage-type=SSD \
    --storage-size=20GB \
    --storage-auto-increase \
    --backup-start-time=03:00

# Create the Strapi application database
gcloud sql databases create strapi --instance=geek-pop-db

# Create Strapi database user
export DB_USER="strapi_user"
export DB_PASSWORD=$(openssl rand -base64 18)
gcloud sql users create ${DB_USER} \
    --instance=geek-pop-db \
    --password="${DB_PASSWORD}"

# Retrieve the instance connection name
export INSTANCE_CONNECTION_NAME=$(gcloud sql instances describe geek-pop-db --format="value(connectionName)")
echo "Instance Connection Name: ${INSTANCE_CONNECTION_NAME}"
# Output example: geek-pop-production:us-central1:geek-pop-db
```

> [!TIP]
> Cloud Run automatically mounts Cloud SQL unix sockets under `/cloudsql/${INSTANCE_CONNECTION_NAME}` when using the `--add-cloudsql-instances` flag.

---

## 4. Media Storage: Google Cloud Storage (GCS)

Since Cloud Run containers have an ephemeral file system, all Strapi media uploads (article covers, banners, PDFs) must be stored in a GCS bucket.

### 4.1. Create Bucket
```bash
export BUCKET_NAME="${PROJECT_ID}-media-assets"

gcloud storage buckets create gs://${BUCKET_NAME} \
    --location=${REGION} \
    --uniform-bucket-level-access

# Allow public read access to uploaded media files
gcloud storage buckets add-iam-policy-binding gs://${BUCKET_NAME} \
    --member="allUsers" \
    --role="roles/storage.objectViewer"
```

### 4.2. Configure Strapi Cloud Storage Provider
Install the official Strapi GCS upload provider in `cms/`:
```bash
cd cms && npm install @strapi/provider-upload-google-cloud-storage
```

Configure `cms/config/plugins.js` (or `cms/config/plugins.ts`):
```javascript
module.exports = ({ env }) => ({
  upload: {
    config: {
      provider: '@strapi/provider-upload-google-cloud-storage',
      providerOptions: {
        bucketName: env('GCS_BUCKET_NAME'),
        publicFiles: true,
        uniform: true,
        basePath: '',
      },
    },
  },
});
```

---

## 5. Dockerfiles Setup

### 5.1. Strapi Dockerfile (`cms/Dockerfile`)
```dockerfile
# Multi-stage build for Strapi v5
FROM node:24-alpine AS build

RUN apk update && apk add --no-cache build-base gcc autoconf automake zlib-dev libpng-dev vips-dev git > /dev/null 2>&1
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /opt/
COPY package.json package-lock.json ./
RUN npm install -g node-gyp
RUN npm config set fetch-retry-maxtimeout 600000 -g && npm ci --only=production
ENV PATH=/opt/node_modules/.bin:$PATH

WORKDIR /opt/app
COPY . .
RUN npm run build

# Production runtime image
FROM node:24-alpine
RUN apk add --no-cache vips-dev
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /opt/
COPY --from=build /opt/node_modules ./node_modules
ENV PATH=/opt/node_modules/.bin:$PATH

WORKDIR /opt/app
COPY --from=build /opt/app ./

EXPOSE 1337
CMD ["npm", "run", "start"]
```

### 5.2. Astro Dockerfile (`builder/Dockerfile`)
```dockerfile
# Build stage for Astro Standalone Node Hybrid Server
FROM node:24-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production runtime image
FROM node:24-alpine AS runtime

WORKDIR /app
ENV HOST=0.0.0.0
ENV PORT=8080
ENV NODE_ENV=production

COPY --from=build /app/package.json /app/package-lock.json ./
RUN npm ci --only=production

COPY --from=build /app/dist ./dist

EXPOSE 8080
CMD ["node", "./dist/server/entry.mjs"]
```

---

## 6. Build and Deploy Steps via Cloud Build & Cloud Run

### 6.1. Deploy Strapi CMS Service

#### Build Image:
```bash
gcloud builds submit cms/ \
    --tag ${REGION}-docker.pkg.dev/${PROJECT_ID}/geek-pop-repo/geek-pop-cms:latest
```

#### Deploy to Cloud Run:
```bash
gcloud run deploy geek-pop-cms \
    --image=${REGION}-docker.pkg.dev/${PROJECT_ID}/geek-pop-repo/geek-pop-cms:latest \
    --platform=managed \
    --region=${REGION} \
    --allow-unauthenticated \
    --port=1337 \
    --memory=1Gi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=3 \
    --add-cloudsql-instances=${INSTANCE_CONNECTION_NAME} \
    --set-env-vars="NODE_ENV=production" \
    --set-env-vars="DATABASE_CLIENT=postgres" \
    --set-env-vars="DATABASE_HOST=/cloudsql/${INSTANCE_CONNECTION_NAME}" \
    --set-env-vars="DATABASE_PORT=5432" \
    --set-env-vars="DATABASE_NAME=strapi" \
    --set-env-vars="DATABASE_USERNAME=${DB_USER}" \
    --set-env-vars="DATABASE_PASSWORD=${DB_PASSWORD}" \
    --set-env-vars="GCS_BUCKET_NAME=${BUCKET_NAME}" \
    --set-env-vars="APP_KEYS=$(openssl rand -base64 32),$(openssl rand -base64 32)" \
    --set-env-vars="API_TOKEN_SALT=$(openssl rand -base64 32)" \
    --set-env-vars="ADMIN_JWT_SECRET=$(openssl rand -base64 32)" \
    --set-env-vars="TRANSFER_TOKEN_SALT=$(openssl rand -base64 32)" \
    --set-env-vars="JWT_SECRET=$(openssl rand -base64 32)"
```

Retrieve the deployed Strapi service URL:
```bash
export STRAPI_URL=$(gcloud run services describe geek-pop-cms --platform=managed --region=${REGION} --format='value(status.url)')
echo "Strapi Cloud Run URL: ${STRAPI_URL}"
```

---

### 6.2. Deploy Astro Hybrid Frontend Service

#### Build Image:
```bash
gcloud builds submit builder/ \
    --tag ${REGION}-docker.pkg.dev/${PROJECT_ID}/geek-pop-repo/geek-pop-builder:latest
```

#### Deploy to Cloud Run:
```bash
gcloud run deploy geek-pop-builder \
    --image=${REGION}-docker.pkg.dev/${PROJECT_ID}/geek-pop-repo/geek-pop-builder:latest \
    --platform=managed \
    --region=${REGION} \
    --allow-unauthenticated \
    --port=8080 \
    --memory=512Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=5 \
    --set-env-vars="NODE_ENV=production" \
    --set-env-vars="HOST=0.0.0.0" \
    --set-env-vars="PORT=8080" \
    --set-env-vars="STRAPI_URL=${STRAPI_URL}" \
    --set-env-vars="PUBLIC_STRAPI_URL=${STRAPI_URL}"
```

Retrieve the Astro frontend Cloud Run URL:
```bash
export ASTRO_URL=$(gcloud run services describe geek-pop-builder --platform=managed --region=${REGION} --format='value(status.url)')
echo "Astro Frontend URL: ${ASTRO_URL}"
```

---

## 7. Environment Variables Reference

### 7.1. Astro Frontend (`builder/`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Runtime environment | `production` |
| `HOST` | Bind host address | `0.0.0.0` |
| `PORT` | Listening container port | `8080` |
| `STRAPI_URL` | Server-side internal API URL to Strapi | `https://geek-pop-cms-xyz.run.app` |
| `PUBLIC_STRAPI_URL` | Client-accessible URL for public assets/links | `https://cms.elian.neftis.tv` |
| `STRAPI_API_TOKEN` | Strapi API Token with read & submit permissions | *(Generated in Strapi Admin)* |

### 7.2. Strapi CMS (`cms/`)

| Variable | Description | Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Environment mode | `production` |
| `DATABASE_CLIENT` | Database dialect | `postgres` |
| `DATABASE_HOST` | Cloud SQL socket or host IP | `/cloudsql/PROJECT:REGION:INSTANCE` |
| `DATABASE_PORT` | Database port | `5432` |
| `DATABASE_NAME` | PostgreSQL database name | `strapi` |
| `DATABASE_USERNAME` | Database username | `strapi_user` |
| `DATABASE_PASSWORD` | Database user password | *(Strong Secret)* |
| `GCS_BUCKET_NAME` | Cloud Storage bucket name for uploads | `geek-pop-production-media-assets` |
| `APP_KEYS` | Cookie & session encryption keys | `key1,key2` |
| `API_TOKEN_SALT` | Salt for REST API tokens | `salt_value` |
| `ADMIN_JWT_SECRET` | Secret for Admin JWT | `jwt_secret` |
| `TRANSFER_TOKEN_SALT` | Salt for data transfer tokens | `transfer_salt` |
| `JWT_SECRET` | General auth JWT secret | `secret_value` |

---

## 8. Custom Domain & DNS Mapping

To bind custom domains (`elian.neftis.tv` for Astro frontend and `cms.elian.neftis.tv` for Strapi CMS):

### 8.1. Map Astro Frontend Domain
```bash
gcloud beta run domain-mappings create \
    --service=geek-pop-builder \
    --domain=elian.neftis.tv \
    --region=${REGION}
```

### 8.2. Map Strapi CMS Domain
```bash
gcloud beta run domain-mappings create \
    --service=geek-pop-cms \
    --domain=cms.elian.neftis.tv \
    --region=${REGION}
```

### 8.3. Configure DNS Records
Inspect DNS resource records generated by Google Cloud Run:
```bash
gcloud beta run domain-mappings describe --domain=elian.neftis.tv --region=${REGION}
gcloud beta run domain-mappings describe --domain=cms.elian.neftis.tv --region=${REGION}
```
Add the corresponding `CNAME` or `A` records into your DNS registrar / provider (e.g., Cloudflare, Route53, or cPanel). Google automatically provisions managed TLS/SSL certificates once DNS validation propagates.

---

## 9. Verification & Health Check Checklist

- [ ] Cloud SQL instance `geek-pop-db` is running and accepts connections.
- [ ] GCS bucket `gs://geek-pop-production-media-assets` has uniform bucket-level access enabled with public read policy.
- [ ] Strapi Admin panel is accessible at `https://cms.elian.neftis.tv/admin` (or Cloud Run direct URL).
- [ ] First Admin account created and permissions verified (`Public` role allowed for `article`, `category`, `author`, and `contact-submission.create`).
- [ ] Astro frontend loads correctly with server-rendered pages and hybrid dynamic routes (`/`, `/articulos`, `/contacto`, `/redes`).
- [ ] Contact form (`/contacto`) successfully posts to `/api/contacto`, persisting submissions into Strapi's `contact-submission` collection.
