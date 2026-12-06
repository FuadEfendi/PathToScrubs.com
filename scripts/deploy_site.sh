#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/node_modules/.bin:$PATH"

# Keep one local owner for the public/ build and its Cloudflare upload.
release_lock="$PWD/.local-state/website-deploy.lock"
mkdir -p -- "$(dirname -- "$release_lock")"
if ! mkdir -- "$release_lock" 2>/dev/null; then
  echo "A website deployment already holds $release_lock" >&2
  exit 1
fi
trap 'rm -f -- "$release_lock/owner"; rmdir -- "$release_lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
printf 'pid=%s started=%s\n' "$$" "$(date -u +%FT%TZ)" > "$release_lock/owner"

bash scripts/build_site.sh --require-app
wrangler deploy
