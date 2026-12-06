# Path to Scrubs shared Mastery app release

The [Path to Scrubs web app](https://pathtoscrubs.com/app/) went live on
December 5, 2026 at **7:59 PM EST** with the shared Mastery startup, welcome,
and Library. The Path to Scrubs artwork and logo appear in the new app.
**Open web app** is available in the website header and footer.

| Release item | Verified value |
| --- | --- |
| Website source | `907df6e814f84a63aff2b6e824b58d2d68190777` |
| Flutter source | `a298a1d51875c751a68c2a797389fbeb7095e64a` |
| Flutter version | `0.1.0+11` |
| Cloudflare Worker | `pathtoscrubs-com` |
| Worker deployment | `6fd348f6-5dba-4716-8461-6290d6451b69` |
| Worker version, 100% of traffic | `3155b092-0738-4d5e-9b12-42d23ae98c6e` |
| Provider deployment time | `2026-12-06T00:59:08.669642Z` |
| Firebase project and app source | `tokenizer-mastery-scrubs`, `d9b28d666bf98adfc12f42329a77da2b5abb352e` |
| Shared account functions source | `mastery-backend` `394442d93c35fa94d5cc9f2dce7f88d5986a07bc` |
| Firestore ruleset | `ba48ee78-8f26-4540-a7c0-a5166153bf73` |

Both source commits were verified on their remotes before Cloudflare upload.
The deployment assembled 218 files and uploaded 21 new or modified assets.
Cloudflare confirmed the custom domain. The assembled Flutter entry,
bootstrap, application JavaScript and version file matched the staged bytes.
Public HTTPS returned HTTP 200 for the app and its version file, which reported
`0.1.0+11` with revalidation headers.

- All 93 [live HTTP checks](live-http.json) passed. These covered exact
  app and site bytes, MIME types, canonical URLs, redirects, and the authored 404.
- All 15 [live website browser suites](live-browser.json) passed in Chromium.
  Desktop and mobile keyboard checks reached the Flutter entry from both app
  links. The suites also covered the exam links, admissions checklist,
  enlarged text, KaTeX, and the worked SVG. Flutter startup was paused for
  these website checks. The browser closed all 14 owned contexts and
  started no local server.
- Separate [live Flutter checks](live-flutter.json) passed at desktop
  1320×860 and mobile 360×640. Both loaded the live guest session, app
  icons, shared splash, welcome, and Library tab with the published
  Nursing Entrance category. Selecting that category showed the empty
  catalog message with zero uncaught page errors. See the [mobile
  splash](mobile-splash.png), [desktop Library](desktop-library.png), and
  [mobile Library](mobile-library.png).
- Firebase readback confirmed the authorized domain, anonymous, Google and
  email authentication settings, one category, three collections and zero
  exams. The three shared account callables and existing RevenueCat webhook
  were active. The active Firestore rules matched the committed source by
  SHA-256 `386367f248875cd2285c9936b4455eeab355e4f49dffaf605fdc91248460a068`.

No QBank phase was submitted. Zero questions were added or replaced.
