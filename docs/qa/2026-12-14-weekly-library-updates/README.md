# Weekly library-update copy — December 14, 2026

Added the owner-approved wording to the homepage FAQ and replaced the weaker future-bank inclusion wording in About:

> We improve our question banks every week and regularly add new exams. All updates and new exams are included at no extra cost while your access is active.

The new FAQ is **Are updates and new exams included?** and links to the current access terms. Existing prices, periods, renewal rules, free allowances, exam content and dated histories are unchanged. The Terms’ absence of a promised publication date for a particular future bank remains consistent with this general cadence statement.

Validation: all 15 existing Node tests and all 17 existing browser-runner checks pass. An isolated Hugo production build passes with existing upstream Sass deprecation warnings. The exact paragraph appears once on each rendered route. Three focused browser cases verify the new FAQ at 1280px, 390px and 320px/200% text; screenshots were inspected. All task-created browser contexts and servers closed.

See `qa.json`, `browser-review.json`, `focused-copy-browser.json`, `rendered-copy.json` and the three screenshots for durable evidence. A first isolated-build command used the unsupported `--resourceDir` flag and exited before building; the completed build uses `HUGO_RESOURCEDIR` instead.

No app build, staged-bundle change, commit, push or deployment was run. The parent task owns source integration and release. The normal release mechanism is `npm run deploy:site` to the distinct `pathtoscrubs-com` Cloudflare Worker after required source commit/push and release checks.

No question submission: 0 phases, 0 questions, 0 replacements, 0 additions.
