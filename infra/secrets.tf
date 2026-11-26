# ==============================================================================
# Random Secret Generators
# ==============================================================================

resource "random_password" "db_password" {
  length  = 24
  special = false
}

resource "random_password" "app_key_1" {
  length  = 32
  special = false
}

resource "random_password" "app_key_2" {
  length  = 32
  special = false
}

resource "random_password" "api_token_salt" {
  length  = 32
  special = false
}

resource "random_password" "admin_jwt_secret" {
  length  = 32
  special = false
}

resource "random_password" "transfer_token_salt" {
  length  = 32
  special = false
}

resource "random_password" "jwt_secret" {
  length  = 32
  special = false
}

resource "random_password" "strapi_api_token" {
  length  = 64
  special = false
}

# ==============================================================================
# Secret Manager: Database Password
# ==============================================================================

resource "google_secret_manager_secret" "db_password" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-db-password"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = random_password.db_password.result
}

# ==============================================================================
# Secret Manager: Strapi CMS Secrets
# ==============================================================================

resource "google_secret_manager_secret" "strapi_app_keys" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-app-keys"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_app_keys" {
  secret      = google_secret_manager_secret.strapi_app_keys.id
  secret_data = "${random_password.app_key_1.result},${random_password.app_key_2.result}"
}

resource "google_secret_manager_secret" "strapi_api_token_salt" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-api-token-salt"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_api_token_salt" {
  secret      = google_secret_manager_secret.strapi_api_token_salt.id
  secret_data = random_password.api_token_salt.result
}

resource "google_secret_manager_secret" "strapi_admin_jwt_secret" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-admin-jwt-secret"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_admin_jwt_secret" {
  secret      = google_secret_manager_secret.strapi_admin_jwt_secret.id
  secret_data = random_password.admin_jwt_secret.result
}

resource "google_secret_manager_secret" "strapi_transfer_token_salt" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-transfer-token-salt"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_transfer_token_salt" {
  secret      = google_secret_manager_secret.strapi_transfer_token_salt.id
  secret_data = random_password.transfer_token_salt.result
}

resource "google_secret_manager_secret" "strapi_jwt_secret" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-jwt-secret"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_jwt_secret" {
  secret      = google_secret_manager_secret.strapi_jwt_secret.id
  secret_data = random_password.jwt_secret.result
}

# ==============================================================================
# Secret Manager: Frontend Strapi API Token
# ==============================================================================

resource "google_secret_manager_secret" "strapi_api_token" {
  depends_on = [google_project_service.enabled_apis]

  secret_id = "${var.app_name}-strapi-api-token"

  replication {
    auto {}
  }

  labels = {
    app         = var.app_name
    environment = var.environment
  }
}

resource "google_secret_manager_secret_version" "strapi_api_token" {
  secret      = google_secret_manager_secret.strapi_api_token.id
  secret_data = random_password.strapi_api_token.result
}
