# ==============================================================================
# Cloud Run v2 Service: Strapi Headless CMS
# ==============================================================================

resource "google_cloud_run_v2_service" "strapi" {
  depends_on = [
    google_project_service.enabled_apis,
    google_project_iam_member.strapi_cloudsql_client,
    google_project_iam_member.strapi_secret_accessor
  ]

  name     = "${var.app_name}-cms"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.strapi_sa.email

    scaling {
      min_instance_count = var.cms_min_instances
      max_instance_count = var.cms_max_instances
    }

    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [google_sql_database_instance.postgres.connection_name]
      }
    }

    containers {
      image = var.cms_image

      ports {
        container_port = 1337
      }

      resources {
        limits = {
          cpu    = var.cms_cpu
          memory = var.cms_memory
        }
      }

      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }

      # Strapi Server & DB Configurations
      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "HOST"
        value = "0.0.0.0"
      }
      env {
        name  = "PORT"
        value = "1337"
      }
      env {
        name  = "DATABASE_CLIENT"
        value = "postgres"
      }
      env {
        name  = "DATABASE_HOST"
        value = "/cloudsql/${google_sql_database_instance.postgres.connection_name}"
      }
      env {
        name  = "DATABASE_PORT"
        value = "5432"
      }
      env {
        name  = "DATABASE_NAME"
        value = var.db_name
      }
      env {
        name  = "DATABASE_USERNAME"
        value = var.db_user
      }
      env {
        name  = "DATABASE_SSL"
        value = "false"
      }
      env {
        name  = "GCS_BUCKET"
        value = google_storage_bucket.media.name
      }

      # Secrets sourced securely from Google Secret Manager
      env {
        name = "DATABASE_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.db_password.secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "APP_KEYS"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_app_keys.secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "API_TOKEN_SALT"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_api_token_salt.secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "ADMIN_JWT_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_admin_jwt_secret.secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "TRANSFER_TOKEN_SALT"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_transfer_token_salt.secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "JWT_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_jwt_secret.secret_id
            version = "latest"
          }
        }
      }
    }
  }

  labels = {
    app         = var.app_name
    environment = var.environment
    component   = "cms"
  }
}

# ==============================================================================
# Cloud Run v2 Service: Astro Builder Frontend (Hybrid SSR)
# ==============================================================================

resource "google_cloud_run_v2_service" "builder" {
  depends_on = [
    google_project_service.enabled_apis,
    google_secret_manager_secret_iam_member.builder_api_token_accessor
  ]

  name     = "${var.app_name}-builder"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.builder_sa.email

    scaling {
      min_instance_count = var.builder_min_instances
      max_instance_count = var.builder_max_instances
    }

    containers {
      image = var.builder_image

      ports {
        container_port = 4321
      }

      resources {
        limits = {
          cpu    = var.builder_cpu
          memory = var.builder_memory
        }
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "HOST"
        value = "0.0.0.0"
      }
      env {
        name  = "PORT"
        value = "4321"
      }
      env {
        name  = "STRAPI_URL"
        value = google_cloud_run_v2_service.strapi.uri
      }

      # Strapi API token for authenticated queries during SSR
      env {
        name = "STRAPI_API_TOKEN"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.strapi_api_token.secret_id
            version = "latest"
          }
        }
      }
    }
  }

  labels = {
    app         = var.app_name
    environment = var.environment
    component   = "frontend"
  }
}
