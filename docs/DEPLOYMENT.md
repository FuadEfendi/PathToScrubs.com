# Cloudflare website deployment

Path to Scrubs uses **Cloudflare Workers Static Assets** with a small HTTPS redirect Worker. `wrangler.jsonc` owns the separate `pathtoscrubs-com` service and the exact `pathtoscrubs.com` custom domain. Workers.dev and preview URLs are disabled. No `www` binding is configured.

The website is live at **https://pathtoscrubs.com/**. See the [December 5 release receipt](releases/2026-12-05-cloudflare/README.md) for the deployed source, version, and verification results.

The December 5 preflight verified the owner's active `pathtoscrubs.com` zone and found no matching Worker, Pages project, or Worker custom-domain binding. Existing Wrangler OAuth supplies deployment access. Credentials remain in the owner's private Wrangler configuration; never copy them into this repository. DNS-record listing is not available to that credential, so custom-domain provisioning uses the supported Worker operation and live DNS/HTTPS verification.

## Repeatable release

Git tracks the complete, verified live Flutter release in `static/app/`. A fresh
checkout includes the client for `/app/`. This repository is public, so a push exposes any included client files immediately.

For a website-only release, check `git status --short --untracked-files=all -- static/app/`
and compare the tracked version and file hashes with production. The site build
uses the files on disk. If the owner has staged a newer client, preserve it and
use a separate clean checkout with the verified live bundle for the website
release. Stage only the intended website paths.

The owner runs `../mastery-scrubs/build_web.sh` for a new app release. Once the
authorized client is live, verify its complete file list and bytes against
production. Commit that exact release together under `static/app/`, including
file removals. Keep generated `public/` output outside Git.

Install the pinned dependencies in the website checkout and run the focused checks.

```sh
npm ci
npm test
npm run build -- --require-app
npm run check:social -- --build public
```

Review relevant website changes through the documented browser runner. Complete source QA, acquire this checkout's short Git claim, commit only task-owned changes on `main`, push normally, verify the remote SHA, and release the Git claim before uploading.

```sh
npm run deploy:site
```

The script holds its own `.local-state/website-deploy.lock`, rebuilds `public/` with Hugo, mounts the Flutter bundle, then invokes the pinned Wrangler CLI. It releases that lock on exit. Reconcile an existing lock with its owner before retrying. The deployment uploads `public/` as assets and `worker/index.mjs` as the Worker.

The Worker preserves path/query strings when redirecting HTTP to HTTPS and delegates HTTPS requests to the assets binding. Static Assets uses directory-index URLs and the authored `404.html`. `static/_headers` provides cache and content-type protections; verify the actual responses after release.

## Live verification

Use ordinary DNS and certificate validation against the public domain:

```sh
node scripts/check-live.mjs --base https://pathtoscrubs.com --build public --output .local-qa/tasks/release/manual/owner/http
node scripts/check-browser.mjs --base https://pathtoscrubs.com --build public --output .local-qa/tasks/release/manual/owner/browser
npm run check:social -- --build public --base https://pathtoscrubs.com --output .local-qa/tasks/release/manual/owner/social.json
```

Use a registered, task-owned workspace in real release work. The HTTP checker compares exact live/build bytes, including the Flutter entry, bootstrap and application JavaScript. It checks canonical URLs, MIME types, local fonts and SVGs, 404s, and redirects. The browser runner verifies desktop and mobile layouts, keyboard use, the checklist, enlarged text, no-JavaScript access, math/diagram rendering, and navigation to the Flutter entry with its bootstrap paused. Verify the running Flutter app separately in a browser.

Record the deployed source SHA, Cloudflare deployment/version and domain binding, DNS/HTTPS results, and browser evidence under `docs/releases/`. Source push alone is not live publication. Keep the exact generated build until readback is complete, then retain durable evidence before cleaning task-owned temporary files.

Growth and Coverage complete the shared [release/public-app QA](../../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#release-publication-and-live-qa)
and [social-image checks](../../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#social-share-images)
for their selected exam. The normal build refreshes cards from published hubs
before Hugo renders metadata; [social-image tooling](SOCIAL_SHARE_IMAGES.md)
documents the source manifest and commands. Inspect changed images before the
source commit. Use the existing reviewed Flutter bundle for content releases.

## Flutter bundle

Both the release build and the deployment require a complete Flutter bundle, since deploying a site-only build would overwrite the live app route. A local `npm run build` without a staged bundle still renders the holding page. The mounted Flutter app uses its `/app/` base path and fragment routing. The public website continues to use its authored 404 for unknown paths.

App builds and practice bank releases have their own authorization. The shared Library reads the Path to Scrubs catalog while the practice banks are in development.
