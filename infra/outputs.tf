# ==============================================================================
# Outputs: Container Registry & Buckets
# ==============================================================================

output "artifact_registry_repository" {
  description = "Docker repository URI in Artifact Registry for building and pushing images."
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.docker_repo.name}"
}

output "terraform_state_bucket" {
  description = "Google Cloud Storage bucket name for Terraform remote state backend."
  value       = google_storage_bucket.tf_state.name
}

output "media_storage_bucket" {
  description = "Google Cloud Storage bucket name for Strapi media uploads."
  value       = google_storage_bucket.media.name
}

output "media_storage_public_url" {
  description = "Public base URL for Strapi uploaded assets in GCS."
  value       = "https://storage.googleapis.com/${google_storage_bucket.media.name}"
}

# ==============================================================================
# Outputs: Cloud SQL Database
# ==============================================================================

output "cloud_sql_instance_connection_name" {
  description = "The Cloud SQL instance connection name used by Cloud Run."
  value       = google_sql_database_instance.postgres.connection_name
}

output "cloud_sql_database_name" {
  description = "The database name created for Strapi."
  value       = google_sql_database.strapi.name
}

output "cloud_sql_user" {
  description = "The database user created for Strapi."
  value       = google_sql_user.strapi.name
}

# ==============================================================================
# Outputs: Cloud Run Services
# ==============================================================================

output "strapi_cms_url" {
  description = "The public URL of the deployed Strapi CMS service."
  value       = google_cloud_run_v2_service.strapi.uri
}

output "builder_frontend_url" {
  description = "The public URL of the deployed Astro Builder frontend service."
  value       = google_cloud_run_v2_service.builder.uri
}

# ==============================================================================
# Outputs: Service Accounts & Secrets
# ==============================================================================

output "strapi_service_account" {
  description = "The service account email running Strapi CMS."
  value       = google_service_account.strapi_sa.email
}

output "builder_service_account" {
  description = "The service account email running Astro Builder."
  value       = google_service_account.builder_sa.email
}

output "cloudbuild_service_account" {
  description = "The dedicated user-managed service account executing Cloud Build triggers."
  value       = google_service_account.cloudbuild_sa.email
}

output "secret_manager_secret_ids" {
  description = "Secret Manager secret IDs storing the credentials."
  value = {
    db_password           = google_secret_manager_secret.db_password.secret_id
    strapi_app_keys       = google_secret_manager_secret.strapi_app_keys.secret_id
    strapi_api_token_salt = google_secret_manager_secret.strapi_api_token_salt.secret_id
    strapi_admin_jwt      = google_secret_manager_secret.strapi_admin_jwt_secret.secret_id
    strapi_transfer_token = google_secret_manager_secret.strapi_transfer_token_salt.secret_id
    strapi_jwt_secret     = google_secret_manager_secret.strapi_jwt_secret.secret_id
    strapi_api_token      = google_secret_manager_secret.strapi_api_token.secret_id
  }
}
