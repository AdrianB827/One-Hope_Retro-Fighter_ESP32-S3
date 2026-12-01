#!/usr/bin/env bash
# Deploy the One Hope server to Cloud Run. Google builds the image itself (no flaky uploads from Cloud Shell).
# One-time first: bash tools/cloudrun-setup.sh      Usage: bash tools/cloudrun.sh [PROJECT_ID]
set -e
PROJECT="${1:-dsproject-508818}"; REGION=us-central1
gcloud config set project "$PROJECT" >/dev/null 2>&1
echo "Building in Google Cloud + deploying (2-4 min) ..."
gcloud run deploy one-hope --source . --region "$REGION" --allow-unauthenticated \
  --max-instances 1 --min-instances 0 --session-affinity --timeout 3600 --cpu 1 --memory 512Mi --quiet 2>&1 | grep -vE '^\s*$|Uploading|Creating Container|Validating|Building Container|Setting IAM|Creating Revision|Routing' | tail -6
echo "URL: $(gcloud run services describe one-hope --region "$REGION" --format='value(status.url)')"
