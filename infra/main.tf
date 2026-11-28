# ==============================================================================
# Google Cloud APIs Enablement
# ==============================================================================

locals {
  services = [
    "run.googleapis.com",              # Cloud Run Admin API
    "sqladmin.googleapis.com",         # Cloud SQL Admin API
    "secretmanager.googleapis.com",    # Secret Manager API
    "artifactregistry.googleapis.com", # Artifact Registry API
    "storage.googleapis.com",          # Cloud Storage API
    "iam.googleapis.com",              # Identity and Access Management API
    "cloudbuild.googleapis.com"        # Cloud Build API
  ]
}

resource "google_project_service" "enabled_apis" {
  for_each = toset(local.services)

  project            = var.project_id
  service            = each.key
  disable_on_destroy = false
}

# ==============================================================================
# Google Artifact Registry (Docker Container Images)
# ==============================================================================

resource "google_artifact_registry_repository" "docker_repo" {
  depends_on = [google_project_service.enabled_apis]

  project       = var.project_id
  location      = var.region
  repository_id = "${var.app_name}-repo"
  description   = "Docker container repository for Geek-Pop Strapi CMS and Astro Builder"
  format        = "DOCKER"

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}
