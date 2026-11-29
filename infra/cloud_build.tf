# ==============================================================================
# User-Managed Service Account for Cloud Build
# (Google Cloud now requires user-managed service accounts for Build triggers)
# ==============================================================================

resource "google_service_account" "cloudbuild_sa" {
  account_id   = "${var.app_name}-cloudbuild-sa"
  display_name = "Geek-Pop Cloud Build Service Account"
  description  = "Dedicated user-managed service account for Cloud Build triggers to build and deploy to Cloud Run"
}

# 1. Logging permissions: Write logs to Google Cloud Logging
resource "google_project_iam_member" "cloudbuild_log_writer" {
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.cloudbuild_sa.email}"
}

# 2. Cloud Build Builder permission: Execute Cloud Build workflows
resource "google_project_iam_member" "cloudbuild_build_worker" {
  project = var.project_id
  role    = "roles/cloudbuild.builds.builder"
  member  = "serviceAccount:${google_service_account.cloudbuild_sa.email}"
}

# 3. Artifact Registry: Read & write Docker images
resource "google_artifact_registry_repository_iam_member" "cloudbuild_artifact_writer" {
  project    = var.project_id
  location   = var.region
  repository = google_artifact_registry_repository.docker_repo.name
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.cloudbuild_sa.email}"
}

# 4. Cloud Run Admin: Deploy and update Cloud Run services
resource "google_project_iam_member" "cloudbuild_run_admin" {
  project = var.project_id
  role    = "roles/run.admin"
  member  = "serviceAccount:${google_service_account.cloudbuild_sa.email}"
}

# 5. Service Account User (actAs): Act as the runtime service account (builder_sa)
resource "google_service_account_iam_member" "cloudbuild_actas_builder_sa" {
  service_account_id = google_service_account.builder_sa.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.cloudbuild_sa.email}"
}

# ==============================================================================
# Cloud Build Manual / On-Demand Trigger for Astro Builder
# ==============================================================================

resource "google_cloudbuild_trigger" "builder_on_demand" {
  depends_on = [
    google_project_service.enabled_apis,
    google_artifact_registry_repository.docker_repo,
    google_cloud_run_v2_service.builder,
    google_project_iam_member.cloudbuild_log_writer,
    google_project_iam_member.cloudbuild_run_admin,
    google_service_account_iam_member.cloudbuild_actas_builder_sa,
    google_artifact_registry_repository_iam_member.cloudbuild_artifact_writer
  ]

  name        = "${var.app_name}-builder-deploy"
  description = "On-demand trigger to build the Astro Builder Docker image and deploy to Cloud Run"
  location    = var.region

  service_account = google_service_account.cloudbuild_sa.id

  source_to_build {
    uri       = "https://github.com/pqpequ/geek-pop"
    ref       = "refs/heads/main"
    repo_type = "GITHUB"
  }

  git_file_source {
    path      = "cloudbuild-builder.yaml"
    uri       = "https://github.com/pqpequ/geek-pop"
    revision  = "refs/heads/main"
    repo_type = "GITHUB"
  }

  substitutions = {
    _REGION       = var.region
    _REPO_NAME    = google_artifact_registry_repository.docker_repo.name
    _SERVICE_NAME = google_cloud_run_v2_service.builder.name
    _STRAPI_URL   = google_cloud_run_v2_service.strapi.uri
  }

  tags = ["astro", "builder", "frontend"]
}
