# Cloudflare website deployment

Path to Scrubs uses **Cloudflare Workers Static Assets** with a small HTTPS redirect Worker. `wrangler.jsonc` owns the separate `pathtoscrubs-com` service and the exact `pathtoscrubs.com` custom domain. Workers.dev and preview URLs are disabled. No `www` binding is configured.

The website is live at **https://pathtoscrubs.com/**. See the [December 5 release receipt](releases/2026-12-05-cloudflare/README.md) for the deployed source, version, and verification results.

The December 5 preflight verified the owner's active `pathtoscrubs.com` zone and found no matching Worker, Pages project, or Worker custom-domain binding. Existing Wrangler OAuth supplies deployment access. Credentials remain in the owner's private Wrangler configuration; never copy them into this repository. DNS-record listing is not available to that credential, so custom-domain provisioning uses the supported Worker operation and live DNS/HTTPS verification.

## Repeatable release

From this repository, install the pinned dependencies and run the focused checks:

```sh
npm ci
npm test
npm run build
```

Review relevant website changes through the documented browser runner. Complete source QA, acquire this checkout's short Git claim, commit only task-owned changes on `main`, push normally, verify the remote SHA, and release the Git claim before uploading.

```sh
npm run deploy:site
```

The script holds its own `.local-state/website-deploy.lock`, rebuilds `public/` with Hugo, then invokes the pinned Wrangler CLI. It releases that lock on exit. Reconcile an existing lock with its owner before retrying. The deployment uploads `public/` as assets and `worker/index.mjs` as the Worker; it does not publish the repository root, QA scratch, or private state.

The Worker preserves path/query strings when redirecting HTTP to HTTPS and delegates HTTPS requests to the assets binding. Static Assets uses directory-index URLs and the authored `404.html`. `static/_headers` provides cache and content-type protections; verify the actual responses after release.

## Live verification

Use ordinary DNS and certificate validation against the public domain:

```sh
node scripts/check-live.mjs --base https://pathtoscrubs.com --build public --output .local-qa/tasks/release/manual/owner/http
node scripts/check-browser.mjs --base https://pathtoscrubs.com --build public --output .local-qa/tasks/release/manual/owner/browser
```

Use a registered, task-owned workspace in real release work. The HTTP checker compares exact live/build bytes, canonical URLs, MIME types, local assets/fonts/SVGs, the app holding page, 404, and redirects. The browser runner verifies desktop/mobile layouts, keyboard use, checklist state, enlarged text, no-JavaScript access, and math/diagram rendering. It closes its own contexts and browser; live mode starts no local server.

Record the deployed source SHA, Cloudflare deployment/version and domain binding, DNS/HTTPS results, and browser evidence under `docs/releases/`. Source push alone is not live publication. Keep the exact generated build until readback is complete, then retain durable evidence before cleaning task-owned temporary files.

## Future Flutter app

The website and future single app share the domain, with Flutter intended under `/app/`. Hugo currently owns that path with a holding page. A separately authorized app release must replace or exclude the holding output, mount actual Flutter assets with the correct base path, and verify routing and service-worker scope.

Website deployment creates no app build, question bank, exam ID, account collection, payment integration, or Analytics property. The initial public offering remains planned.
