#!/usr/bin/env bash
# Synchronize by content, not timestamp/size. Preserve prior hashed assets
# for cached HTML; all current build files must match byte-for-byte.
set -euo pipefail
src="${1:?build directory required}"
dst="${2:?publish directory required}"
test -f "$src/version.json"
test -f "$dst/.git/HEAD"
# Exclude the previous immutable asset directory from deletion, while still
# transferring every current asset and checking its bytes.
rsync -a --checksum --delete --exclude='/.git/' --filter='P /assets/***' "$src/" "$dst/"
# A second content-based dry run must be empty, including unexpected files
# outside assets. This is stronger than testing just version.json.
delta="$(rsync -a --checksum --delete --exclude='/.git/' --filter='P /assets/***' --dry-run --itemize-changes --omit-dir-times "$src/" "$dst/")"
if [[ -n "$delta" ]]; then
  printf 'Publish tree differs from build:\n%s\n' "$delta" >&2
  exit 1
fi
node "$(dirname "${BASH_SOURCE[0]}")/verify-tree.mjs" "$src" "$dst"
