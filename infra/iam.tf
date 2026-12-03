# ==============================================================================
# Service Account: Strapi CMS
# ==============================================================================

resource "google_service_account" "strapi_sa" {
  account_id   = "${var.app_name}-cms-sa"
  display_name = "Geek-Pop Strapi CMS Service Account"
  description  = "Dedicated service account for Strapi CMS Cloud Run service"
}

# Grant Cloud SQL Client permission to connect via Cloud SQL instance connection
resource "google_project_iam_member" "strapi_cloudsql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.strapi_sa.email}"
}

# Grant Secret Accessor to read database password and Strapi keys
resource "google_project_iam_member" "strapi_secret_accessor" {
  project = var.project_id
  role    = "roles/secretmanager.secretAccessor"
  member  = "serviceAccount:${google_service_account.strapi_sa.email}"
}

# Grant Storage Object User on the media uploads bucket
resource "google_storage_bucket_iam_member" "strapi_media_user" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.objectUser"
  member = "serviceAccount:${google_service_account.strapi_sa.email}"
}

# Grant Storage Legacy Bucket Reader on the media uploads bucket for storage.buckets.get
# Required by @strapi-community/strapi-provider-upload-google-cloud-storage; grants only
# bucket metadata read and object/multipart upload listing (zero bucket admin/delete rights)
resource "google_storage_bucket_iam_member" "strapi_media_bucket_reader" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.legacyBucketReader"
  member = "serviceAccount:${google_service_account.strapi_sa.email}"
}

# ==============================================================================
# Service Account: Astro Builder Frontend
# ==============================================================================

resource "google_service_account" "builder_sa" {
  account_id   = "${var.app_name}-builder-sa"
  display_name = "Geek-Pop Astro Builder Service Account"
  description  = "Dedicated service account for Astro Builder Cloud Run service"
}

# Grant least-privilege Secret Accessor strictly on the Strapi API token secret
resource "google_secret_manager_secret_iam_member" "builder_api_token_accessor" {
  secret_id = google_secret_manager_secret.strapi_api_token.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.builder_sa.email}"
}

# ==============================================================================
# Cloud Run Public Ingress / Invoker IAM
# ==============================================================================

resource "google_cloud_run_v2_service_iam_member" "strapi_public_invoker" {
  count = var.allow_unauthenticated_cms ? 1 : 0

  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.strapi.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_cloud_run_v2_service_iam_member" "builder_public_invoker" {
  count = var.allow_unauthenticated_builder ? 1 : 0

  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.builder.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
