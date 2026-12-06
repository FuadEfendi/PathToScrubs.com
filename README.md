# Path to Scrubs

Live website: **[pathtoscrubs.com](https://pathtoscrubs.com/)**. The [Flutter preview release](docs/releases/2026-12-05-flutter-preview/README.md) records the current app mount and live checks. The [first Cloudflare release](docs/releases/2026-12-05-cloudflare/README.md) records the initial site deployment.

An initial Hugo/HBStack website for people preparing to apply to nursing programs. The homepage action is **Explore ATI TEAS 7**. HESI A2 and NLN NEX follow as planned offerings, with useful exam overviews and a school-requirements checklist available now.

The Flutter app preview shares the domain at `/app/` and points to the exam overviews and checklist. Its source lives in the sibling `mastery-scrubs` repository. Exam banks, learner accounts, payments, and Analytics are unavailable in the preview. [Deployment notes](docs/DEPLOYMENT.md) describe the Cloudflare configuration and release verification.

## Local development

Use Hugo **Extended 0.158.0** as the tested baseline, Go **1.23.4 or later**, Node.js/npm, and Dart Sass. The `hugo` and `sass` executables must be on `PATH`.

```sh
npm ci
npm run dev
```

The development server binds to `127.0.0.1`; follow its printed URL and stop it with `Ctrl+C` when finished. To create a static production build:

```sh
npm run build
```

The build writes to `public/` and includes any complete Flutter bundle staged under `static/app/`. Without a bundle, the local site renders its holding page at `/app/`. Building does not publish the site. Module and npm dependencies are pinned in `go.mod`, `go.sum`, and `package-lock.json`; review upgrades deliberately.

## Browser verification

Build first, then run the browser check against the generated site:

```sh
npm run check:browser -- --build public --output .local-qa/tasks/website/foundation/manual/browser
```

Use a named, task-owned QA workspace for concurrent work. The runner requires Playwright and its Chromium browser. It supports either a resolvable `playwright` installation or the existing local installation at `/opt/homebrew/lib/node_modules/playwright`.

The script starts its own isolated localhost server and browser, checks the public routes and interactions, saves screenshots and a JSON report, and closes its resources. Checks cover responsive layouts, keyboard use, the checklist, math and SVG rendering, no-JavaScript fallback, internal links, and navigation to `/app/`. For an assembled release, it verifies the Flutter entry document with the bootstrap paused. Review screenshots and the report.

The [December 5 foundation review](docs/qa/2026-12-05-foundation/README.md) records 13 passing browser suites, source hashes, and desktop/mobile screenshots.

## Source map

- `content/`: nine public page routes and their copy.
- `data/exams.yaml`: planned offering order and display metadata. Its keys are template selectors, not QBank or app exam IDs.
- `layouts/`: homepage, exam pages, checklist, holding page, header, and footer.
- `assets/`: responsive styling, mobile navigation, checklist enhancement, and local KaTeX initialization.
- `static/images/next-chapter.svg`: original homepage illustration.
- [Architecture](docs/ARCHITECTURE.md): rendering, interaction, and app mounting.
- [Source review](docs/SOURCE_REVIEW.md): verified provider references and school-specific evidence.

The worked 1.25-hour conversion on the getting-started page is a study example, not an exam question or score assessment. Future question banks require their own authorized creation and release work.
