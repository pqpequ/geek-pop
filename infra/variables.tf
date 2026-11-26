variable "project_id" {
  description = "The Google Cloud Platform (GCP) Project ID where resources will be provisioned."
  type        = string
}

variable "region" {
  description = "The GCP region to deploy resources into (us-central1 is recommended for lowest cost and lowest latency)."
  type        = string
  default     = "us-central1"
}

variable "environment" {
  description = "Deployment environment name (e.g., production, staging, dev)."
  type        = string
  default     = "production"
}

variable "app_name" {
  description = "Application name prefix used for resource naming."
  type        = string
  default     = "geek-pop"
}

# ------------------------------------------------------------------------------
# Cloud SQL (PostgreSQL) Configuration
# ------------------------------------------------------------------------------

variable "db_tier" {
  description = "The machine type for the Cloud SQL PostgreSQL instance. Shared-core 'db-f1-micro' is selected for maximum cost-efficiency."
  type        = string
  default     = "db-f1-micro"
}

variable "db_disk_size_gb" {
  description = "Initial storage capacity in GB for the Cloud SQL PostgreSQL instance."
  type        = number
  default     = 10
}

variable "db_name" {
  description = "The name of the default PostgreSQL database for Strapi."
  type        = string
  default     = "strapi"
}

variable "db_user" {
  description = "The username for the Strapi database user."
  type        = string
  default     = "strapi"
}

variable "deletion_protection" {
  description = "Whether to prevent accidental deletion of the Cloud SQL instance. Recommended 'true' for production."
  type        = bool
  default     = false
}

# ------------------------------------------------------------------------------
# Container & Cloud Run Configuration
# ------------------------------------------------------------------------------

variable "cms_image" {
  description = "Container image URI for the Strapi CMS Cloud Run service (e.g., us-central1-docker.pkg.dev/<project_id>/geek-pop-repo/cms:latest)."
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "builder_image" {
  description = "Container image URI for the Astro Builder Cloud Run service (e.g., us-central1-docker.pkg.dev/<project_id>/geek-pop-repo/builder:latest)."
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "cms_min_instances" {
  description = "Minimum number of Strapi CMS Cloud Run instances (set to 0 for scale-to-zero cost savings)."
  type        = number
  default     = 0
}

variable "cms_max_instances" {
  description = "Maximum number of Strapi CMS Cloud Run instances."
  type        = number
  default     = 3
}

variable "cms_cpu" {
  description = "CPU limit allocated to the Strapi CMS Cloud Run service."
  type        = string
  default     = "1"
}

variable "cms_memory" {
  description = "Memory limit allocated to the Strapi CMS Cloud Run service."
  type        = string
  default     = "1Gi"
}

variable "builder_min_instances" {
  description = "Minimum number of Astro Builder Cloud Run instances (set to 0 for scale-to-zero cost savings)."
  type        = number
  default     = 0
}

variable "builder_max_instances" {
  description = "Maximum number of Astro Builder Cloud Run instances."
  type        = number
  default     = 5
}

variable "builder_cpu" {
  description = "CPU limit allocated to the Astro Builder Cloud Run service."
  type        = string
  default     = "1"
}

variable "builder_memory" {
  description = "Memory limit allocated to the Astro Builder Cloud Run service."
  type        = string
  default     = "512Mi"
}

variable "allow_unauthenticated_cms" {
  description = "Allow unauthenticated public access to the Strapi CMS service (needed for admin dashboard and public REST API)."
  type        = bool
  default     = true
}

variable "allow_unauthenticated_builder" {
  description = "Allow unauthenticated public access to the Astro Builder frontend website."
  type        = bool
  default     = true
}
