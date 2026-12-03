#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Deploy Strapi CMS (cms/) to Google Cloud Run via Cloud Build + Artifact Registry
#
# Usage:
#   ./deploy_strapi.sh                 # Build & deploy using current git short SHA (+ update :latest)
#   ./deploy_strapi.sh --tag v1.2.3    # Build & deploy with a custom tag (+ update :latest)
#   ./deploy_strapi.sh --dry-run       # Print commands without executing
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CMS_DIR="${SCRIPT_DIR}/cms"

PROJECT_ID="${GCP_PROJECT_ID:-neftis-515917}"
REGION="${GCP_REGION:-us-central1}"
REPO_NAME="${GCP_ARTIFACT_REPO:-geek-pop-repo}"
SERVICE_NAME="${GCP_CMS_SERVICE:-geek-pop-cms}"
IMAGE_BASE="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/cms"

TAG=""
DRY_RUN=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag)
      TAG="${2:-}"
      if [[ -z "${TAG}" ]]; then
        echo "Error: --tag requires a value" >&2
        exit 1
      fi
      shift 2
      ;;
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    -h|--help)
      sed -n '4,12p' "$0"
      exit 0
      ;;
    *)
      echo "Error: unknown argument '$1'" >&2
      exit 1
      ;;
  esac
done

if [[ -z "${TAG}" ]]; then
  if git -C "${SCRIPT_DIR}" rev-parse --short HEAD >/dev/null 2>&1; then
    TAG="$(git -C "${SCRIPT_DIR}" rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)"
  else
    TAG="$(date +%Y%m%d%H%M%S)"
  fi
fi

IMAGE_TAGGED="${IMAGE_BASE}:${TAG}"
IMAGE_LATEST="${IMAGE_BASE}:latest"

echo "============================================================"
echo " Strapi CMS Deployment -> Google Cloud Run"
echo "============================================================"
echo " Project:       ${PROJECT_ID}"
echo " Region:        ${REGION}"
echo " Service:       ${SERVICE_NAME}"
echo " Source Dir:    ${CMS_DIR}"
echo " Tagged Image:  ${IMAGE_TAGGED}"
echo " Latest Alias:  ${IMAGE_LATEST}"
echo "============================================================"

if [[ ! -f "${CMS_DIR}/Dockerfile" ]]; then
  echo "Error: ${CMS_DIR}/Dockerfile not found." >&2
  exit 1
fi

run_cmd() {
  echo ""
  echo "+ $*"
  if [[ "${DRY_RUN}" == "false" ]]; then
    "$@"
  fi
}

echo ""
echo "[1/3] Building and pushing Strapi CMS Docker image via Cloud Build..."
run_cmd gcloud builds submit "${CMS_DIR}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --tag="${IMAGE_TAGGED}"

echo ""
echo "[2/3] Tagging image as :latest in Artifact Registry..."
run_cmd gcloud artifacts docker tags add \
  "${IMAGE_TAGGED}" \
  "${IMAGE_LATEST}" \
  --quiet

echo ""
echo "[3/3] Deploying new revision to Cloud Run service (${SERVICE_NAME})..."
run_cmd gcloud run services update "${SERVICE_NAME}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --image="${IMAGE_TAGGED}"

if [[ "${DRY_RUN}" == "false" ]]; then
  SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --format="value(status.url)")"
  echo ""
  echo "============================================================"
  echo " Deployment complete!"
  echo " Service URL: ${SERVICE_URL}"
  echo " Image:       ${IMAGE_TAGGED}"
  echo "============================================================"
fi
