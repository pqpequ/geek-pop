# ==============================================================================
# Cloud SQL PostgreSQL Instance & Database
# ==============================================================================

resource "random_id" "db_suffix" {
  byte_length = 4
}

resource "google_sql_database_instance" "postgres" {
  depends_on = [google_project_service.enabled_apis]

  name             = "${var.app_name}-pg-${var.environment}-${random_id.db_suffix.hex}"
  database_version = "POSTGRES_16"
  region           = var.region

  # Protection against accidental deletion
  deletion_protection = var.deletion_protection

  settings {
    tier                  = var.db_tier
    availability_type     = "ZONAL" # Single zone for minimal cost (50% cheaper than REGIONAL)
    disk_type             = "PD_SSD"
    disk_size             = var.db_disk_size_gb
    disk_autoresize       = true
    disk_autoresize_limit = 50

    backup_configuration {
      enabled                        = true
      start_time                     = "03:00"
      point_in_time_recovery_enabled = false # Keeps storage cost minimal
      transaction_log_retention_days = 1
      backup_retention_settings {
        retained_backups = 7
      }
    }

    ip_configuration {
      ipv4_enabled = true # Required for Cloud Run Cloud SQL instance connection proxy
    }

    user_labels = {
      app         = var.app_name
      environment = var.environment
    }
  }
}

# Default database for Strapi
resource "google_sql_database" "strapi" {
  name     = var.db_name
  instance = google_sql_database_instance.postgres.name
}

# Dedicated database user for Strapi
resource "google_sql_user" "strapi" {
  name     = var.db_user
  instance = google_sql_database_instance.postgres.name
  password = random_password.db_password.result
}
