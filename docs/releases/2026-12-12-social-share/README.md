# Social share image release

December 12, 2026. Published the reviewed website source
`363df0212fbb34122a37ea3b97e54d424f7b4009` to
[Path to Scrubs](https://pathtoscrubs.com/) from an isolated detached checkout.
The canonical checkout's concurrent CCMA and styling work was preserved and was
not included in this release. No application was built or changed.

Cloudflare Worker **pathtoscrubs-com** now serves version
`8b62b6c2-f782-4c55-af60-88c2c6aca652`, deployment
`1eda40be-b0e7-481b-b46a-81f5aafe0030`, on the existing exact custom domain.
The Worker code, compatibility settings, bindings and domain settings matched
the existing deployment; workers.dev and preview URLs remain disabled.

## Published artwork and palette

The site and each of its four public exam hubs have their own 1200 × 630 PNG.
Their resource pages inherit the owning exam card. All 36 website pages expose
one correct Open Graph image and large Twitter card. Content-hashed URLs and
image SHA-256 values are bound to canonical exam IDs in the source manifest.

The canvas is **`#eef5f6`**, exactly the live site's `--pts-mist` hero color.
The deep teal panel is **`#0a4b47`**, with the site's teal **`#12645e`** and
ink **`#172f3b`**. The reused original illustration has small warm accents.
The backgrounds are cool mist and teal. The owner palette review required no
Scrubs background replacement. See [the palette check](palette-review.json).

![Site share card](screenshots/social-site.png)

![ATI TEAS 7 share card](screenshots/social-ati-teas-7.png)

## Verification

- `npm ci`: pinned dependencies installed; no source/dependency changes.
- `npm test`: all **8** existing checks passed.
- Normal build, local social check and Wrangler dry run passed. The normal
  build automatically generated all five cards without source changes.
- Local and live browser reviews each passed **16** checks, covering desktop,
  tablet/mobile, keyboard, 200% text, diagrams/math, links and the app handoff.
- Live HTTP check passed **93/93** checks against the exact uploaded build.
- Live social check passed for **5 cards and 36 website pages**, including exact
  PNG bytes, HTTP/MIME, dimensions, canonical URLs and resource inheritance.
- Connected normal Chrome opened the released app Library and all four exam
  details. ATI TEAS 7, HESI A2, NLN NEX and Kaplan KNAT each displayed **300
  questions**, matching their released website claims. Existing saved practice
  was preserved; no practice session, purchase or account change was initiated.
- All **97** staged/copied/public application files retained exact hashes
  before and after release. Production `index.html`, `flutter_bootstrap.js`,
  `main.dart.js` and `version.json` matched the existing **0.1.0 (24)** bundle
  before upload and after release. This was a website-only deployment.
- The deployment script used the canonical checkout's shared lock, released it
  on exit, and rebuilt the same **301 actual files** already reviewed locally.

See [release summary and evidence hashes](release.json),
[live HTTP](live-http.json), [live browser](live-browser.json),
[live social cards](social-live.json), and
[released application observations](normal-browser-after.json).
Browser-runner JSON records all captured screenshot names; only the representative
desktop/mobile homepage screenshots and the reviewed card previews are retained
here. The remaining disposable screenshots were cleaned after evidence was saved.
No browser tab, isolated browser context or local QA server remains owned by this
release. The detached checkout was removed after readback.

No QBank or LinkedIn publication occurred. No question submission:
**0 phases, 0 questions, 0 replacements, 0 additions**.
