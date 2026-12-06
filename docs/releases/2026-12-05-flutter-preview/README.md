# Path to Scrubs Flutter preview release

The [Path to Scrubs preview](https://pathtoscrubs.com/app/) went live on
December 5, 2026 at **7:03 PM EST**. It opens with the new scrub-top logo and
launch artwork, then links to the exam overviews and school checklist.

| Release item | Verified value |
| --- | --- |
| Website source | `550fca3ee3d59fa5f41d131e69051ea92de467b1` |
| Flutter source | `1178c0018fd788589037b9a23799536cbdc448d8` |
| Flutter version | `0.1.0+4` |
| Cloudflare Worker | `pathtoscrubs-com` |
| Worker deployment | `2cbd6ce3-ab24-48e8-a91f-4ffc18f85d6b` |
| Worker version, 100% of traffic | `16f240f3-ff39-4e7f-b610-974de66414e6` |
| Provider deployment time | `2026-12-06T00:03:10.249505Z` |

Both source commits were verified on their remotes before upload. The deploy
assembled 215 local files and uploaded 96 new or modified static assets.
Cloudflare confirmed the custom domain, and a normal DNS/TLS check returned
HTTP 200 for `/app/` with the expected cache and response headers. The
live app version file confirmed `0.1.0+4`.

- All 91 live HTTP checks passed, including exact uploaded bytes and MIME
  types for the app entry, bootstrap, application JavaScript, startup script,
  manifest, icons, and artwork. The check also verified public pages, website
  assets, redirect preservation, and the authored 404.
- All 15 live website browser suites passed in Chromium. The check covered
  desktop and mobile-width layouts, navigation by keyboard, checklist state,
  200% text, KaTeX and diagrams, and the path from the site to the app.
  The bootstrap stayed paused during these website checks.
  The browser closed all 14 isolated contexts and started no local server.
- The live Flutter app passed desktop keyboard and mobile pointer checks at
  1320 and 360 CSS pixels with reduced motion. Artwork loaded, Flutter removed
  the splash on its first rendered frame, and the checklist link opened the
  website. The manifest scoped the standalone app to `/app/`. There were no
  uncaught page errors. See the [desktop app](scrubs-app-desktop.png) and
  [mobile splash](scrubs-app-splash-360.png).

[HTTP readback](live-http.json) and [website browser readback](live-browser.json)
contain the individual results. For assembly preflight evidence, see the
[local build review](../../qa/2026-12-05-app-mount.md).

The app is a public preview with links to informational resources. Practice
banks, sign-in, and checkout are unavailable. No QBank phase was submitted.
Zero questions were added or replaced.
