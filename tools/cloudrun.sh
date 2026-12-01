#!/usr/bin/env bash
# Build the One Hope server image in Cloud Shell and deploy it to Cloud Run (no Cloud Build IAM needed).
# Usage (in Cloud Shell, inside the repo):  bash tools/cloudrun.sh [PROJECT_ID]
set -e
PROJECT="${1:-dsproject-508818}"; REGION=us-central1
IMG="$REGION-docker.pkg.dev/$PROJECT/onehope/server:$(git rev-parse --short HEAD)"
gcloud config set project "$PROJECT" >/dev/null 2>&1
gcloud artifacts repositories describe onehope --location "$REGION" >/dev/null 2>&1 || \
  gcloud artifacts repositories create onehope --repository-format=docker --location="$REGION" --quiet
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet >/dev/null 2>&1
echo "Building $IMG ..."; docker build -t "$IMG" . > ~/onehope-build.log 2>&1 || { tail -20 ~/onehope-build.log; exit 1; }
echo "Pushing ..."
# Cloud Shell's connection to Artifact Registry is flaky; keep retrying (layers already uploaded are skipped).
ok=0; for i in $(seq 1 10); do docker push "$IMG" >> ~/onehope-build.log 2>&1 && { ok=1; break; } || { echo "push failed, retry $i/10"; sleep 8; }; done
[ "$ok" = 1 ] || { echo "Push kept failing; the live site is unchanged. Run this script again in a minute."; exit 1; }
echo "Deploying ..."
gcloud run deploy one-hope --image "$IMG" --region "$REGION" --allow-unauthenticated \
  --max-instances 1 --min-instances 0 --session-affinity --timeout 3600 --cpu 1 --memory 512Mi --quiet 2>&1 | tail -4
echo "URL: $(gcloud run services describe one-hope --region "$REGION" --format='value(status.url)')"
