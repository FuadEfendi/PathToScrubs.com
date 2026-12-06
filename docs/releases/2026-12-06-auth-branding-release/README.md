# Path to Scrubs Web release — December 6, 2026

Published **0.1.0+20** to [Path to Scrubs](https://pathtoscrubs.com/app/). The normal production bundle is staged in this repository's ignored `static/app/` for subsequent website releases.

The release contains the shared original-sign-in-method recovery fix, injectable branded palettes, the shared paywall with its one-off library panel removed, and animated splash/welcome artwork with reduced-motion support. No native App Store or Google Play release was performed.

- Shared source: `c2683afb2406e7f7a7eb3db6544da70790a5d7ef` (auth fix), including earlier palette/panel/artwork commits.
- App release source: `1e60cfa9cf648376687998b14ab32c1fa127f2fb`.
- Website upload source: `0a20ab964da72c18d5bf17f08443cefb1da9a235`; source was clean and matched remote main before upload.
- Application JavaScript SHA-256: `b5684e6a3c7845a9bb0a5b94803eac2190a624f8dea132d4231ba855f7ae5069`.
- Worker version: `d31b0990-6fca-418e-93bb-784196752f84`.
- Exact HTTP checks: **93/93 passed**; see [readback](live-review.json), [upload log](deploy.log), [build log](build.log) and [release receipt](release.json).

Validation before release: 122 shared authentication tests, all14 Desk and14 Scrubs host tests; website tests15 Desk and2 Scrubs passed. Targeted source analysis had no errors/warnings; only SDK deprecation infos. The actual released login → reset → original-sign-in-choice route was checked in native Chrome for both domains, including focus returning to **Continue with Google** without invoking sign-in. Registration collision, rejected credentials, pending reset completion and nested-route recovery were covered by mocked tests; no real reset email, registered-account creation/link, password change, purchase or access grant was performed. Existing customer sessions and progress were preserved.

The user started interacting with the task-created Incognito window during QA, so it was retained at the Scrubs paywall. All preexisting user windows were preserved; no disposable QA servers were started. Isolated release worktrees are removed after committing this evidence. Private account readbacks remain outside Git. The owner's original failing authentication request was not captured, so this release does not claim to reproduce or resolve that exact account event.

No question-generation submission: **0 phases, 0 questions, 0 replacements, 0 additions**.

The [reviewed live paywall](scrubs-live-paywall.jpg) uses the shared offer layout and branded surfaces; the white library directory panel is absent.
