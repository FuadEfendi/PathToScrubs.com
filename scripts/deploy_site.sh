#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 0 ]]; then
  echo "Usage: bash scripts/deploy_site.sh" >&2
  exit 2
fi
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

# The app publisher has already built and tested an isolated production checkout.
# Recheck it against Cloudflare while holding this site's usual release lock.
if [[ -n "${MASTERY_WEB_RELEASE_DIR:-}" ]]; then
  if [[ -z "${MASTERY_WEB_OUTPUT_HASH:-}" || -z "${MASTERY_WEB_RELEASE_SHA:-}" || -z "${MASTERY_WEB_EXPECTED_DEPLOYMENT:-}" ]]; then
    echo "Missing release verification metadata." >&2
    exit 1
  fi
  python3 -B "$PWD/../tokenizer-prep-firebase/scripts/publish_web.py" --before-upload \
    "$PWD" "$MASTERY_WEB_RELEASE_DIR" "${MASTERY_WEB_EXPECTED_DEPLOYMENT:?}" "${MASTERY_WEB_RELEASE_SHA:?}" "${MASTERY_WEB_OUTPUT_HASH:?}"
  cd -- "$MASTERY_WEB_RELEASE_DIR"
else
  bash scripts/build_site.sh --require-app
  # A newer app may have shipped independently of this website checkout.
  if [[ $# -eq 0 && -n "$(git tag --list 'web-release/*')" ]]; then
    python3 -B "$PWD/../tokenizer-prep-firebase/scripts/publish_web.py" --guard-website "$PWD"
  fi
fi
# Only identify a clean source tree as a reproducible production revision.
if [[ -n "${MASTERY_WEB_RELEASE_DIR:-}" ]]; then
  set -- "$@" --message "website-git:$MASTERY_WEB_RELEASE_SHA"
elif [[ -z "$(git status --porcelain -- . ':!docs' ':!scripts/__pycache__')" ]]; then
  set -- "$@" --message "website-git:$(git rev-parse HEAD)"
fi
wrangler deploy "$@"
