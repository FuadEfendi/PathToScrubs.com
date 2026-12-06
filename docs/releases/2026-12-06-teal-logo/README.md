# Teal Scrubs Web logo and loading artwork

Published **0.1.0+24** at https://pathtoscrubs.com/app/ on December 6, 2026.

The app now uses the teal shirt logo in shared headers, splash and welcome. Browser, touch and install icons use the same reviewed design. The initial HTML loading illustration has a teal treatment before its first paint, followed by the existing teal animated splash artwork.

## Source and upload

- Shared branding injection: `cf880e7a9bde436a241938966456a59923764327`.
- Host/assets/source QA: `717f908b938b76cd6ccbce46ac8a079a488b545f`.
- Authorized production Web build: `71d193395f7e8ebf7ec55380747a843bc19fb458` (0.1.0+24).
- Website upload source: `60995c0ddf042fe81f53682a97fed433b8fe4aa2`, from an isolated worktree with the reviewed staged app mounted.
- Cloudflare Worker version: `cc12fd5e-2069-4aa0-9f74-2bd83fcc5f22`.
- All source commits were pushed normally and remote SHAs verified before upload. This receipt is committed afterward.

## Verification

- 41 shared branding regression tests and all 17 Scrubs host tests passed; host focused analysis passed. Original apps' default logo fallback and Scrubs native assets remain intact.
- Website tests: 2 passed.
- Exact domain readback: **93/93 passed**, including app HTML/bootstrap/application JavaScript. All 6 new logo/favicon/install PNGs additionally match source SHA-256 bytes over HTTPS.
- Normal Chrome: welcome and Library display the teal shirt mark. The Library accessibility tree identifies version 0.1.0 (24). Cropped screenshots preserve app evidence without browser history or account panels. Initial loading artwork was visually inspected in the source-only fixture documented in the [host QA receipt](../../../../mastery-scrubs/docs/qa/2026-12-06-teal-logo/README.md); live HTML bytes match the release build.
- A Python urllib request to the extra asset audit received 403. Node fetch and normal Chrome succeeded; this was a client-specific HTTP result, not an application or authentication failure.
- No physical-device or new installed-PWA upgrade check was performed. Existing installed shortcut icons may refresh on the browser's update cycle.

Two task tabs were closed and closure verified; the local source-preview server stopped. The detached deployment worktree and disposable QA directories are cleaned after this receipt is committed; no task-created browser resources are retained. Original user tabs, sessions and unrelated SwiftPM files remain untouched.

No QBank phase or question submissions: **0 questions, 0 replacements, 0 additions**.
