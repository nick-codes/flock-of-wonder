#!/usr/bin/env bash
# Owner-only setup for the GCP project; Pulumi owns resources after this step.
set -euo pipefail
project=flock-of-wonder-infra
billing=""
organization=""
folder=""
login=false
usage() {
  cat <<'EOF'
Usage: bash infra/bootstrap-setup.sh [--billing-account ID]
       [--organization ID | --folder ID] [--login]

Creates/reuses flock-of-wonder-infra, enables billing (explicit account if
not already linked), enables required APIs, sets the gcloud default project,
and configures the local Application Default Credentials quota project.
--login performs interactive gcloud and ADC login first.
Existing project billing is never changed to a different account.
No project deletion or Pulumi resource creation is performed.
EOF
}
while [[ $# -gt 0 ]]; do
  case "$1" in
    --billing-account|--organization|--folder)
      [[ $# -ge 2 && "$2" != --* && -n "$2" ]] || { usage >&2; exit 2; }
      case "$1" in
        --billing-account) billing="$2";;
        --organization) organization="$2";;
        --folder) folder="$2";;
      esac
      shift 2;;
    --login) login=true; shift;;
    --help|-h) usage; exit 0;;
    *) usage >&2; exit 2;;
  esac
done
[[ -z "$organization" || -z "$folder" ]] || { echo "Choose either an organization or a folder." >&2; exit 2; }
[[ -z "$organization" || "$organization" =~ ^[0-9]+$ ]] || exit 2
[[ -z "$folder" || "$folder" =~ ^[0-9]+$ ]] || exit 2
[[ -z "$billing" || "$billing" =~ ^[A-Za-z0-9]{6}-[A-Za-z0-9]{6}-[A-Za-z0-9]{6}$ ]] || { echo "Invalid billing account ID." >&2; exit 2; }
command -v gcloud >/dev/null || { echo "Install the Google Cloud CLI first." >&2; exit 1; }
if "$login"; then
  gcloud auth login
  gcloud auth application-default login
fi
gcloud auth print-access-token >/dev/null || { echo "Run with --login to authenticate gcloud." >&2; exit 1; }
gcloud auth application-default print-access-token >/dev/null || { echo "Run gcloud auth application-default login, then retry." >&2; exit 1; }
# Check billing before creating a project so missing account selection does not
# leave a needless new project. A failed describe may also indicate no access;
# create is explicit and GCP rejects any collision with an existing ID.
if ! gcloud projects describe "$project" --format='value(projectId)' >/dev/null 2>&1; then
  if [[ -z "$billing" ]]; then
    echo "Select a billing account and rerun with --billing-account ID."
    gcloud billing accounts list --filter='open=true'
    exit 2
  fi
  parent=()
  if [[ -n "$organization" ]]; then parent+=(--organization="$organization"); fi
  if [[ -n "$folder" ]]; then parent+=(--folder="$folder"); fi
  echo "Creating project $project"
  if [[ ${#parent[@]} -gt 0 ]]; then
    gcloud projects create "$project" --name="Flock of Wonder Infrastructure" "${parent[@]}"
  else
    gcloud projects create "$project" --name="Flock of Wonder Infrastructure"
  fi
else
  echo "Reusing project $project"
  # Validate an explicitly requested parent rather than silently using the wrong project.
  if [[ -n "$organization" ]]; then
    [[ "$(gcloud projects describe "$project" --format='value(parent.type,parent.id)' | tr '\t' ' ')" == "organization $organization" ]] || { echo "Existing project organization differs." >&2; exit 1; }
  fi
  if [[ -n "$folder" ]]; then
    [[ "$(gcloud projects describe "$project" --format='value(parent.type,parent.id)' | tr '\t' ' ')" == "folder $folder" ]] || { echo "Existing project folder differs." >&2; exit 1; }
  fi
fi
# A newly created project may need a moment before billing metadata is visible.
# Retry reads only, never silently swallow a billing failure.
enabled=""
for attempt in 1 2 3 4 5; do
  if enabled="$(gcloud billing projects describe "$project" --format='value(billingEnabled)')"; then break; fi
  if [[ "$attempt" == 5 ]]; then exit 1; fi
  sleep 2
done
case "$enabled" in
  True|true)
    linked="$(gcloud billing projects describe "$project" --format='value(billingAccountName)')"
    [[ -z "$billing" || "$linked" == "billingAccounts/$billing" ]] || { echo "Project already has a different billing account; refusing to relink." >&2; exit 1; }
    echo "Billing already enabled."
    ;;
  False|false|"")
    if [[ -z "$billing" ]]; then
      echo "Select a billing account and rerun with --billing-account ID."
      gcloud billing accounts list --filter='open=true'
      exit 2
    fi
    gcloud billing projects link "$project" --billing-account="$billing"
    ;;
  *) echo "Unexpected billing status: $enabled" >&2; exit 1;;
esac
gcloud config set project "$project"
gcloud services enable \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  sts.googleapis.com \
  storage.googleapis.com \
  cloudkms.googleapis.com \
  cloudresourcemanager.googleapis.com \
  --project="$project"
gcloud auth application-default set-quota-project "$project"
cat <<'EOF'

Project setup complete. Pulumi has not yet provisioned resources.
Set PULUMI_CONFIG_PASSPHRASE locally (retain it securely), then run:
  bash infra/bootstrap.sh preview flock-of-wonder-infra us-central1
  bash infra/bootstrap.sh apply flock-of-wonder-infra us-central1
  bash infra/bootstrap.sh migrate flock-of-wonder-infra
  bash infra/bootstrap.sh remote-preview flock-of-wonder-infra
  bash infra/bootstrap.sh configure-github flock-of-wonder-infra
Review preview before apply. Do not reuse an old project's local backend.
EOF
