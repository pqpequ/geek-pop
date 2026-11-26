terraform {
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.30"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Uncomment the GCS backend configuration below once the remote state
  # bucket has been provisioned (or pre-created):
  #
  # backend "gcs" {
  #   bucket = "<PROJECT_ID>-geek-pop-tfstate"
  #   prefix = "terraform/state"
  # }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
