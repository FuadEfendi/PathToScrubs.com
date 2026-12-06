# Path to Scrubs website Analytics preparation

Local verification on December 5, 2026 used an isolated measurement-ID fixture.
The existing public website and its app entry remained separate in the test
build. The production tag takes its measurement ID from `params.website_ga4`.

- Hugo generated both the configured and unconfigured builds. The configured
  home, getting-started checklist, and Privacy pages each contained one Google tag. The
  unconfigured homepage, Flutter entry, and authored 404 contained none.
- The generated Analytics initialization ran with storage enabled in five
  simulated browser states. Those covered a fresh visitor, old Allow and
  Decline values, unavailable local storage, and Global Privacy Control.
  Advertising storage, user data, and personalization stayed disabled. Page
  URLs used the canonical route, and referrers used the originating site.
- 2 unit tests and 15 local browser checks passed. The browser
  intercepted 63 attempts to load the configured Google script and served
  an empty response. It recorded no other external requests or browser errors.
  All 14 task-owned contexts, Chromium, and the local server closed.
- At preparation time the staged Flutter entry, bootstrap, and main JavaScript
  matched the bytes served by the live app.

## Property configuration

- The web stream reuses the existing Mastery Exam Prep `home` exact-address
  definition. The property's Internal Traffic exclusion is Active.
- Google Analytics property `567553233`, web stream `16488268674`, measurement ID
  `G-0B4YPQ6YBM`. Form interactions and site search were disabled on creation.
- Google Search Console verified the `sc-domain:pathtoscrubs.com` property by DNS
  and recorded submission of `https://pathtoscrubs.com/sitemap.xml`.
- The exact-ID candidate build had one `G-0B4YPQ6YBM` tag on each of its eight public
  Hugo pages. The app entry and authored 404 carried neither website's tag.
  The isolated browser rerun passed all 15 checks with 63 Google loader stubs,
  zero other external requests or errors, and all resources closed.

Live deployment and production Analytics readback belong to the site release.
