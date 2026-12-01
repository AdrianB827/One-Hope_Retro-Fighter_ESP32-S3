#!/usr/bin/env bash
# One-time: let Google's build account build Cloud Run images in this project (fixes "missing required IAM permissions").
set -e
PROJECT="${1:-dsproject-508818}"
NUM=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
SA="$NUM-compute@developer.gserviceaccount.com"
echo "Granting roles/run.builder to $SA ..."
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="roles/run.builder" --condition=None --quiet --format='value(etag)' >/dev/null
echo "Done. Wait ~1 minute, then run: bash tools/cloudrun.sh"
