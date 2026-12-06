#!/usr/bin/env bash
# One-time owner bootstrap; explicit commands only. Never run in public CI.
set -euo pipefail
umask 077
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mode="${1:-}"
project="${2:-}"
location="${3:-us-central1}"
[[ "$mode" =~ ^(preview|apply|migrate|remote-preview|configure-github)$ && "$project" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || { echo "Usage: infra/bootstrap.sh {preview|apply|migrate|remote-preview|configure-github} PROJECT [LOCATION]" >&2; exit 2; }
for c in gcloud pulumi jq npm; do command -v "$c" >/dev/null || { echo "Missing $c" >&2; exit 2; }; done
: "${PULUMI_CONFIG_PASSPHRASE:?Set a strong bootstrap passphrase locally (store in a password manager)}"
export PULUMI_CONFIG_PASSPHRASE
work="${FOW_BOOTSTRAP_DIR:-$HOME/.local/share/fow-bootstrap/$project}"
mkdir -p "$work/local"
chmod 700 "$work" "$work/local"
local_backend="file://$work/local"
remote_backend="gs://$project-fow-state-bootstrap"
config="$root/bootstrap/Pulumi.bootstrap.yaml"
repo=nick-codes/flock-of-wonder
# The bootstrap stack has no Cloudflare secrets. Keep the stack settings and encrypted
# export outside Git. Only an administrator runs these commands.
run() { local backend="$1"; shift; PULUMI_BACKEND_URL="$backend" pulumi -C "$root/bootstrap" "$@" --non-interactive; }
select_stack() { run "$1" stack select bootstrap; }
identity() { jq -S '[.deployment.resources[]? | {urn,id}]|sort_by(.urn)' "$1"; }
if [[ "$mode" == preview || "$mode" == apply ]]; then
  [[ ! -f "$work/migrated" && ! -f "$work/bootstrap.state.json" ]] || { echo "Migration started/completed; use remote-preview or resume migration. Never reapply the local copy." >&2; exit 1; }
  if [[ "$mode" == apply ]]; then
    # The owner must have reviewed preview first. Enable prerequisite APIs separately
    # as documented; do not silently change project/billing configuration.
    [[ -f "$work/bootstrap.plan" ]] || { echo "Run preview first" >&2; exit 1; }
  fi
  (cd "$root" && npm ci)
  project_number="$(gcloud projects describe "$project" --format='value(projectNumber)')"
  [[ "$project_number" =~ ^[0-9]+$ ]] || exit 1
  if ! select_stack "$local_backend"; then run "$local_backend" stack init bootstrap --secrets-provider passphrase; fi
  run "$local_backend" config set project "$project" --stack bootstrap
  run "$local_backend" config set projectNumber "$project_number" --stack bootstrap
  run "$local_backend" config set location "$location" --stack bootstrap
  run "$local_backend" config set repository "$repo" --stack bootstrap
  run "$local_backend" config set repositoryId 1484755198 --stack bootstrap
  run "$local_backend" config set ownerId 14146925 --stack bootstrap
  cp "$config" "$work/Pulumi.bootstrap.yaml"
  if [[ "$mode" == preview ]]; then
    rm -f "$work/bootstrap.plan"
    run "$local_backend" preview --stack bootstrap --diff --save-plan "$work/bootstrap.plan"
    echo "Review this plan; apply only if intended."
  else
    if ! run "$local_backend" up --stack bootstrap --plan "$work/bootstrap.plan" --yes --skip-preview; then
      rm -f "$work/bootstrap.plan"
      echo "Apply failed; successful resources remain in local state. Fix the error, then run preview again before apply. Do not delete the backend." >&2
      exit 1
    fi
    rm -f "$work/bootstrap.plan"
    run "$local_backend" stack output --stack bootstrap
    echo "Apply succeeded. Run migrate before configuring CI."
  fi
elif [[ "$mode" == migrate ]]; then
  [[ ! -f "$work/migrated" ]] || { echo "Migration already verified; use remote-preview."; exit 0; }
  [[ -f "$work/Pulumi.bootstrap.yaml" ]] || { echo "Missing secure bootstrap settings backup" >&2; exit 1; }
  cp "$work/Pulumi.bootstrap.yaml" "$config"
  if [[ ! -f "$work/bootstrap.state.json" ]]; then
    select_stack "$local_backend"
    run "$local_backend" stack export --stack bootstrap --file "$work/bootstrap.state.tmp"
    jq -e '[.deployment.resources[]? | select(.type=="gcp:storage/bucket:Bucket")]|length==3' "$work/bootstrap.state.tmp" >/dev/null
    mv "$work/bootstrap.state.tmp" "$work/bootstrap.state.json"
  fi
  # Refuse to overwrite an unrelated nonempty remote stack. A failed import can
  # safely be resumed only when remote state is empty or already identical.
  if ! select_stack "$remote_backend"; then run "$remote_backend" stack init bootstrap --secrets-provider passphrase; fi
  cp "$work/Pulumi.bootstrap.yaml" "$config"
  run "$remote_backend" stack export --stack bootstrap --file "$work/remote.state.json"
  if ! diff -q <(identity "$work/bootstrap.state.json") <(identity "$work/remote.state.json") >/dev/null; then
    jq -e '[.deployment.resources[]? | select(.type!="pulumi:pulumi:Stack")]|length==0' "$work/remote.state.json" >/dev/null || { echo "Nonempty remote state differs. Stop and recover manually." >&2; exit 1; }
    run "$remote_backend" stack import --stack bootstrap --file "$work/bootstrap.state.json"
  fi
  run "$remote_backend" stack export --stack bootstrap --file "$work/remote.state.json"
  diff -u <(identity "$work/bootstrap.state.json") <(identity "$work/remote.state.json")
  run "$remote_backend" stack output --stack bootstrap --json > "$work/outputs.json"
  jq -e '.environments.staging.GCP_WIF_PROVIDER and .environments.production.GCP_WIF_PROVIDER' "$work/outputs.json" >/dev/null
  touch "$work/migrated"
  echo "Remote resource identities verified. Keep encrypted recovery copies and passphrase securely; do not reapply local state."
elif [[ "$mode" == remote-preview ]]; then
  [[ -f "$work/migrated" ]] || { echo "Migrate first" >&2; exit 1; }
  cp "$work/Pulumi.bootstrap.yaml" "$config"
  (cd "$root" && npm ci)
  run "$remote_backend" preview --stack bootstrap --diff
else
  [[ -f "$work/migrated" && -f "$work/outputs.json" ]] || { echo "Migrate first" >&2; exit 1; }
  command -v gh >/dev/null
  # Only nonsecret values; command is explicitly invoked by owner.
  for environment in staging production; do
    while IFS=$'\t' read -r name value; do
      gh variable set "$name" --repo "$repo" --env "$environment" --body "$value"
    done < <(jq -r --arg env "$environment" '.environments[$env]|to_entries[]|[.key,.value]|@tsv' "$work/outputs.json")
  done
  echo "Backend variables set. Configure Cloudflare and environment protection per infra/README.md."
fi
