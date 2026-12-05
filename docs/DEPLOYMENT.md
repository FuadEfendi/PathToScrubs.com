# Deployment status and future Cloudflare setup

**The initial Path to Scrubs design has not been deployed.** This repository currently contains a static Hugo site only. It has no configured Cloudflare Worker, account binding, domain route, Wrangler dependency, deployment script, or production release receipt. A source commit/push does not establish publication.

The preceding Save Me a Desk release supplies a tested hosting pattern, not a Path to Scrubs deployment. Its account credentials, Worker name, domain bindings, release IDs, and generated output must not be copied as this site's identity.

## Local build

From this repository:

```sh
npm ci
npm run build
```

The build writes static output to `public/`. Run the browser checks documented in the [README](../README.md), inspect screenshots, and commit/push the task-owned source after validation. These commands do not deploy anything.

## When Cloudflare deployment is authorized

1. Inspect the owner's current Cloudflare account and the `pathtoscrubs.com` zone. Reconcile any existing site, Worker, domain binding, or DNS records before making changes. Keep credentials private and preserve unrelated services and records.
2. Create this repository's own hosting configuration with a distinct Worker/service identity and the exact `pathtoscrubs.com` custom domain. Use Workers Static Assets for the Hugo output if the sibling pattern still fits. Explicitly configure any additional hostname rather than assuming `www` exists.
3. Use the tested HTTP-to-HTTPS redirect and static-asset delegation pattern from Save Me a Desk after review. Preserve path/query strings, authored 404 behavior, and normal directory URLs. The existing `static/_headers` provides intended response headers; verify them in the selected hosting mode.
4. Pin the necessary deployment tooling, document the new commands and safe serialization, run a dry run and hosting checks, and commit/push the exact source before upload. Do not run a sibling's deployment script from its checkout.
5. Deploy the validated site, record the returned service/version and domain state, then verify normal DNS, HTTPS, key pages, canonical URLs, fingerprinted assets, raw SVGs, fonts, redirects, and missing-path responses.
6. Run public browser checks on the real origin, including narrow layouts, keyboard navigation, checklist behavior, no-JavaScript content, math, and the `/app/` holding page. Save durable source/deployment/QA evidence, update this status, and close task-owned browsers and servers.

Until that work is authorized and completed, no production URL should be reported as live.

## Future Flutter app

The public website and the future single app are intended to share the domain, with Flutter under `/app/`. Hugo currently owns that path with a holding page. A separately authorized application release must replace or exclude the holding output, mount the actual Flutter assets with the correct base path, and verify its routing and service-worker scope.

Website deployment alone must not create an app build, invent exam IDs, redirect to an unrelated Mastery app, enable payments, or claim that practice is available. The source skeleton has no active Analytics measurement ID; any later measurement configuration must use the owner's actual property and the shared Analytics rule.
