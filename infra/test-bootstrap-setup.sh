#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
export PATH="$work:$PATH" TEST_WORK="$work"
cat > "$work/gcloud" <<'STUB'
#!/usr/bin/env bash
set -eu
echo "$*" >> "$TEST_WORK/calls"
case "$*" in
  "projects describe "*"value(projectId)") [[ -f "$TEST_WORK/project" ]] ;;
  "projects create flock-of-wonder-infra"*) touch "$TEST_WORK/project";;
  "billing projects describe "*"value(billingEnabled)") if [[ -f "$TEST_WORK/billing" ]]; then echo True; else echo False; fi;;
  "billing projects describe "*"value(billingAccountName)") cat "$TEST_WORK/billing";;
  "billing projects link flock-of-wonder-infra --billing-account="*) echo "billingAccounts/${2:-}" >/dev/null; echo "billingAccounts/${*: -1}" | sed 's/--billing-account=//' > "$TEST_WORK/billing";;
  "auth "*|"billing accounts list "*|"config set project "*|"services enable "*) ;;
  *) echo "Unexpected gcloud command $*" >&2; exit 1;;
esac
STUB
chmod +x "$work/gcloud"
setup="$root/bootstrap-setup.sh"
if bash "$setup" >/dev/null; then echo "Should require billing selection" >&2; exit 1; fi
[[ ! -f "$work/project" ]]
bash "$setup" --billing-account ABCDEF-123456-ABCDEF >/dev/null
test -f "$work/project"
grep -F 'services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com storage.googleapis.com cloudkms.googleapis.com cloudresourcemanager.googleapis.com --project=flock-of-wonder-infra' "$work/calls"
grep -F 'auth application-default set-quota-project flock-of-wonder-infra' "$work/calls"
bash "$setup" >/dev/null
[[ "$(grep -c '^projects create ' "$work/calls")" == 1 ]]
[[ "$(grep -c '^billing projects link ' "$work/calls")" == 1 ]]
if bash "$setup" --billing-account 123456-123456-123456 >/dev/null 2>&1; then echo "Should refuse relinking" >&2; exit 1; fi
if bash "$setup" --organization 123 --folder 456 >/dev/null 2>&1; then exit 1; fi
if grep -q 'projects delete' "$work/calls"; then exit 1; fi
echo "Bootstrap setup: creation, billing, idempotency, and refusal tests passed"
