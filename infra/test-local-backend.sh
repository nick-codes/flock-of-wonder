#!/usr/bin/env bash
# Exercise the real Pulumi CLI with disposable LOCAL storage; no cloud credentials.
set -euo pipefail
umask 077
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d "$root/.local-cli-test.XXXXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/backend1" "$work/backend2" "$work/program"
export PULUMI_CONFIG_PASSPHRASE="disposable-test-passphrase"
export PULUMI_ENABLE_STREAMING_JSON_PREVIEW=true
export PULUMI_SKIP_UPDATE_CHECK=true
export PULUMI_BACKEND_URL="file://$work/backend1"
cd "$work/program"
printf 'name: fow-local-smoke\nruntime: nodejs\nmain: index.js\n' > Pulumi.yaml
printf 'exports.status = "local-only";\n' > index.js
pulumi stack init test --secrets-provider passphrase --non-interactive
pulumi preview --stack test --save-plan "$work/plan" --json --non-interactive > "$work/events"
node "$root/guard-plan.mjs" "$work/events"
pulumi up --stack test --plan "$work/plan" --yes --skip-preview --non-interactive
pulumi stack export --stack test --file "$work/before.json" --non-interactive
cp Pulumi.test.yaml "$work/settings.yaml"
export PULUMI_BACKEND_URL="file://$work/backend2"
pulumi stack init test --secrets-provider passphrase --non-interactive
cp "$work/settings.yaml" Pulumi.test.yaml
pulumi stack import --stack test --file "$work/before.json" --non-interactive
pulumi stack export --stack test --file "$work/after.json" --non-interactive
diff -u <(jq -S '[.deployment.resources[]?|{urn,id}]|sort_by(.urn)' "$work/before.json") <(jq -S '[.deployment.resources[]?|{urn,id}]|sort_by(.urn)' "$work/after.json")
test "$(pulumi stack output status --stack test --non-interactive)" = local-only
pulumi preview --stack test --refresh --save-plan "$work/plan2" --json --non-interactive > "$work/events2"
node "$root/guard-plan.mjs" "$work/events2"
echo "Local CLI preview, guarded plan apply and checkpoint migration passed"
# A real language-host failure must produce useful sanitized diagnostics.
printf 'throw new Error("fow intentional diagnostic regression");\n' > index.js
if pulumi preview --stack test --json --non-interactive > "$work/fail.json" 2> "$work/fail.stderr"; then
  echo "Expected preview to fail" >&2; exit 1
fi
node "$root/preview-diagnostics.mjs" "$work/fail.json" "$work/fail.stderr" 2> "$work/diagnostic"
grep -F 'fow intentional diagnostic regression' "$work/diagnostic" >/dev/null
echo "Real failed preview diagnostic reporting passed"
