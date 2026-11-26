# ==============================================================================
# GCS Bucket: Terraform Remote State Storage
# ==============================================================================

resource "google_storage_bucket" "tf_state" {
  depends_on = [google_project_service.enabled_apis]

  name                        = "${var.project_id}-${var.app_name}-tfstate"
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  lifecycle_rule {
    action {
      type = "Delete"
    }
    condition {
      num_newer_versions = 5
      with_state         = "ARCHIVED"
    }
  }

  labels = {
    app         = var.app_name
    environment = var.environment
    managed_by  = "terraform"
  }
}

# ==============================================================================
# GCS Bucket: Strapi Media Uploads
# ==============================================================================

resource "google_storage_bucket" "media" {
  depends_on = [google_project_service.enabled_apis]

  name                        = "${var.project_id}-${var.app_name}-media"
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "inherited" # Allows public object read
  force_destroy               = false

  cors {
    origin          = ["*"]
    method          = ["GET", "HEAD"]
    response_header = ["*"]
    max_age_seconds = 3600
  }

  lifecycle_rule {
    action {
      type = "AbortIncompleteMultipartUpload"
    }
    condition {
      age = 7
    }
  }

  labels = {
    app         = var.app_name
    environment = var.environment
    purpose     = "media-uploads"
  }
}

# Allow public unauthenticated read access to media assets in the bucket
resource "google_storage_bucket_iam_member" "media_public_read" {
  bucket = google_storage_bucket.media.name
  role   = "roles/storage.objectViewer"
  member = "allUsers"
}
