# ==============================================================================
# Cloud Build Service Account & Permissions for Deploying to Cloud Run
# ==============================================================================

data "google_project" "current" {
  project_id = var.project_id
}

# The default Cloud Build service account format: <PROJECT_NUMBER>@cloudbuild.gserviceaccount.com
locals {
  cloudbuild_sa = "${data.google_project.current.number}@cloudbuild.gserviceaccount.com"
}

# Allow Cloud Build to administer/update Cloud Run services
resource "google_project_iam_member" "cloudbuild_run_admin" {
  project = var.project_id
  role    = "roles/run.admin"
  member  = "serviceAccount:${local.cloudbuild_sa}"
}

# Allow Cloud Build to act as the Cloud Run runtime Service Account (builder_sa)
resource "google_service_account_iam_member" "cloudbuild_actas_builder_sa" {
  service_account_id = google_service_account.builder_sa.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${local.cloudbuild_sa}"
}

# Allow Cloud Build to push images to Artifact Registry
resource "google_artifact_registry_repository_iam_member" "cloudbuild_artifact_writer" {
  project    = var.project_id
  location   = var.region
  repository = google_artifact_registry_repository.docker_repo.name
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${local.cloudbuild_sa}"
}

# ==============================================================================
# Cloud Build Manual / On-Demand Trigger for Astro Builder
# ==============================================================================

resource "google_cloudbuild_trigger" "builder_on_demand" {
  depends_on = [
    google_project_service.enabled_apis,
    google_artifact_registry_repository.docker_repo,
    google_cloud_run_v2_service.builder
  ]

  name        = "${var.app_name}-builder-deploy"
  description = "On-demand trigger to build the Astro Builder Docker image and deploy to Cloud Run"
  location    = var.region

  service_account = "projects/${var.project_id}/serviceAccounts/${local.cloudbuild_sa}"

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
  }

  tags = ["astro", "builder", "frontend"]
}
