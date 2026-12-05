# Path to Scrubs Cloudflare release

**Live and verified:** [https://pathtoscrubs.com/](https://pathtoscrubs.com/).

Deployed December 5, 2026 at **4:43 PM Toronto (EST)**. Source `dff9dc11fd3f4498575646dfd8dae05b6e95733b` was committed, pushed to `main`, and verified against the remote before upload. This receipt and subsequent README updates are documentation only and do not change the uploaded website.

## Deployment

- Cloudflare service: `pathtoscrubs-com`, Workers Static Assets.
- Deployment: `327f4d0a-0505-4638-b8fd-8ecfa0e52a23`.
- Version: `03a26f5f-ab5b-464f-81a6-427d670bf3c6`, serving 100% of production traffic.
- Exact custom domain: `pathtoscrubs.com`, enabled with an issued certificate. Workers.dev and preview URLs are disabled; no `www` binding was created.
- Active zone and absent prior matching Worker/Pages/custom-domain deployment were verified. The supported Worker custom-domain operation completed using existing Wrangler authorization; no credential scope was broadened. The DNS-record listing endpoint returned 403 and was not treated as a complete DNS inventory. Public/authoritative DNS and actual HTTPS were verified separately.
- Authoritative `joyce.ns.cloudflare.com` and public resolver `1.1.1.1` returned `172.64.80.1`. Normal DNS and TLS verification were used; no address override or certificate bypass.
- The deployment uploaded 84 unique static assets and a 0.34 KiB redirect/delegation Worker.

## Verification

- Hugo production build, two hosting tests, and Wrangler dry run passed. npm reported zero vulnerabilities. Existing upstream Sass deprecation warnings remain non-fatal.
- **84 of 84 live HTTP checks passed**, including exact SHA-256 comparison with the uploaded build, all nine public routes, canonical URLs, MIME types, local JS/CSS/fonts, the original hero SVG, study SVG, sitemap, and robots output.
- The missing-path response preserves the authored 404 and noindex. HTTP redirects preserve the path and query when upgrading to HTTPS. Response headers include `nosniff`, the intended referrer policy, and cache revalidation/no-transform.
- **13 of 13 live browser suites passed** against the public origin: widths 1280, 768, 390, and 320; keyboard navigation and focus; checklist check/reset/refresh; native disclosure controls; 200% text; no-JavaScript fallback; readable KaTeX/MathML; keyboard scrolling for equations, diagrams, and wide tables; and internal links.
- No browser errors, failed requests, HTTP resource failures, or external asset requests were observed. Live desktop home and mobile worked-example screenshots were visually reviewed and matched the accepted design.

## Scope and cleanup

All exam banks remain planned. `/app/` serves the future-app holding page. No Flutter app, login, checkout, QBank, or Analytics property was created or deployed.

The live browser runner closed all 12 owned contexts and its browser; live mode started no local server. The deployment script released its build/upload lock. No user browser sessions were modified. Task-owned scratch is removed after committing this durable receipt; installed development dependencies and small private workflow records remain available for the next release.

This is desktop Chromium with mobile viewport emulation, not physical-device, Safari, or screen-reader certification. Source push, Cloudflare upload, and live readback are evidenced separately.

`release.json` records the sanitized deployment/domain state; `live-http.json` and `live-browser.json` contain completed checks; `deploy.log` preserves the raw CLI output, including its table whitespace. Four representative screenshots are retained under `screenshots/`.

No QBank phase submitted: **0 questions, 0 replacements, 0 additions**.
