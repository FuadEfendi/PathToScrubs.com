#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/node_modules/.bin:$PATH"

# Refresh original site/exam share cards from Hugo's published hub metadata.
# This runs before the source QA/commit and is deterministic on this toolchain.
python3 scripts/social_share.py

require_app="${1:-}"
if (( $# > 1 )) || [[ -n "$require_app" && "$require_app" != "--require-app" ]]; then
  echo "Usage: bash scripts/build_site.sh [--require-app]" >&2
  exit 2
fi

bundle=static/app
has_app=false
if [[ -e "$bundle" || -L "$bundle" ]]; then
  for asset in index.html flutter_bootstrap.js main.dart.js; do
    if [[ ! -s "$bundle/$asset" ]]; then
      echo "Incomplete Flutter bundle: missing $bundle/$asset" >&2
      exit 1
    fi
  done
  app_html=$(<"$bundle/index.html")
  if [[ "$app_html" != *'<base href="/app/">'* || "$app_html" != *'src="flutter_bootstrap.js"'* ]]; then
    echo 'Build the Flutter bundle with base /app/ and its local bootstrap script.' >&2
    exit 1
  fi
  has_app=true
elif [[ "$require_app" == "--require-app" ]]; then
  echo 'Build the Flutter web release first. The deployment includes the app under /app/.' >&2
  exit 1
fi

HUGO_PARAMS_FLUTTERPREVIEW="$has_app" hugo --minify --gc --cleanDestinationDir
if [[ "$has_app" == true ]]; then
  # Hugo copies the static assets, then renders the holding page at the same path.
  cp -- "$bundle/index.html" public/app/index.html
  echo 'Mounted the Flutter web release at /app/.'
fi
