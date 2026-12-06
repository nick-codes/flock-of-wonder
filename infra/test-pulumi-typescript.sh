#!/usr/bin/env bash
# Run the real Pulumi Node/TS language host against copies of both projects.
# Only resource registration is mocked; no cloud credentials or live state.
set -euo pipefail
umask 077
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d "$root/.language-host-test.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
unset GOOGLE_APPLICATION_CREDENTIALS CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE CLOUDFLARE_API_TOKEN PULUMI_ACCESS_TOKEN
export PULUMI_CONFIG_PASSPHRASE=disposable-language-host-test
export PULUMI_BACKEND_URL="file://$work/backend"
export PULUMI_SKIP_UPDATE_CHECK=true PULUMI_ENABLE_STREAMING_JSON_PREVIEW=true
mkdir -p "$work/backend" "$work/bootstrap" "$work/dns"
# Match project layout and nearest tsconfig discovery without copying any stack settings.
cp "$root/tsconfig.json" "$work/tsconfig.json"
for project in bootstrap dns; do
  cp "$root/$project/"*.ts "$root/$project/Pulumi.yaml" "$root/$project/tsconfig.json" "$work/$project/"
done
# Node resolves dependencies from the actual infra node_modules directory.
export CLOUDFLARE_NICK_CODES_ZONE_ID=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
export CLOUDFLARE_ORG_ZONE_ID=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
export CLOUDFLARE_COM_ZONE_ID=cccccccccccccccccccccccccccccccc
export ENABLE_STAGING_ALIAS=true
run_preview() {
  local directory="$1" stack="$2" expected="$3"
  export FOW_TEST_PROJECT="flock-of-wonder-$directory" FOW_TEST_STACK="$stack" FOW_TEST_TRACE="$work/$directory-$stack.trace"
  # Pulumi itself launches the real index.ts with the project tsconfig. Preload
  # mocks inside its Node process; do not use ts-node CLI or compiled JS here.
  if ! NODE_OPTIONS="--require=$root/test/language-host-mocks.cjs" pulumi -C "$work/$directory" preview --stack "$stack" --json --non-interactive >"$work/events" 2>"$work/stderr"; then
    node "$root/preview-diagnostics.mjs" "$work/events" "$work/stderr"
    exit 1
  fi
  test -s "$FOW_TEST_TRACE"
  grep -F "$expected" "$FOW_TEST_TRACE" >/dev/null
  echo "Pulumi TypeScript language host passed: $directory/$stack"
}
pulumi -C "$work/bootstrap" stack init bootstrap --secrets-provider passphrase --non-interactive
for kv in project=fow-test-project projectNumber=123456 location=us-central1 repository=nick-codes/flock-of-wonder repositoryId=1484755198 ownerId=14146925; do
  pulumi -C "$work/bootstrap" config set "${kv%%=*}" "${kv#*=}" --stack bootstrap --non-interactive
done
run_preview bootstrap bootstrap 'github-production'
for stack in staging production; do
  pulumi -C "$work/dns" stack init "$stack" --secrets-provider passphrase --non-interactive
  if [[ "$stack" == staging ]]; then
    run_preview dns "$stack" 'staging-cname'
  else
    run_preview dns "$stack" 'com-redirect'
  fi
done
