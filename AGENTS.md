# Path to Scrubs contributor instructions

This repository owns the PathToScrubs.com public website. Read [Architecture](docs/ARCHITECTURE.md), [Source review](docs/SOURCE_REVIEW.md), and [Deployment](docs/DEPLOYMENT.md) before changing the corresponding area. Preserve unrelated edits and other sessions' work.

## Product and content

- Keep ATI TEAS 7 as the first planned offering, followed by HESI A2 and NLN NEX in `data/exams.yaml`. The homepage's primary action is **Explore ATI TEAS 7** while practice is unavailable.
- Distinguish official exam facts, institution-specific requirements, and this product's actual availability. Link provider sources for factual exam claims and recheck current version/availability before substantive changes or launch. Store any downloaded official documents complete in `docs/sources/<exam>/official/`; do not create shortened substitutes.
- Publish counts, supported modules, question formats, prices, launch dates, testimonials, and app capabilities only when supported by actual reviewed delivery. Planned offerings remain visibly planned. Schools own their admissions policies; one school's scores or deadlines are not universal exam rules.
- The `teas`, `hesi`, and `nex` values are template keys, not canonical exam IDs. Website work starts no Growth loop, paid generation, QBank publication, or catalog admission. Those require a separately scoped task and the applicable shared workflow.
- Git tracks the verified live Flutter release in `static/app/`. This repository is public. Keep newer local builds out of website-only commits and uploads. Follow [Deployment](docs/DEPLOYMENT.md) to keep the reviewed bundle mounted in site releases. Native/web application builds and uploads remain separately authorized work.

## Scrubs Growth and Coverage

Use the [Scrubs queue policy](../tokenizer-db/docs/SCRUBS_QUEUE_POLICY.md) and the
[paired-site workflow](../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md) for a bound
Growth or Coverage visit. Start that lane in tokenizer-db. This checkout owns
the exam hubs, resource leaves, curated public samples and exact `/app/` handoffs.
Review the selected hub and leaves before submission. At delivery, check actual
timed practice and item-format claims, HESI module counts, and the website's
bank link against released inventory and behavior.
Complete the shared [live release checks](../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#release-publication-and-live-qa)
and [social-image delivery](../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#social-share-images).
The build generates a site card and a distinct card for every published exam
hub. Use `npm run check:social -- --build PATH` to verify metadata and inherited
resource-page cards; add `--base https://pathtoscrubs.com --output PATH` for live
evidence. Keep source, deployment and released-app checks separate.
Keep each exam hub at `/exams/<slug>/` as a Hugo branch bundle. Follow the
[resource roles and delivery checks](../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#website-review-for-a-selected-run)
and the [site's content structure](docs/ARCHITECTURE.md#content-and-routes).
Check the published hub-to-page navigation and open both Cheat Sheet downloads
from the built page when delivering that resource.

## Implementation and validation

- Reuse the pinned Hugo/HBStack/HugoMods pipeline. Keep scripts, fonts, and other required assets local. Apply the shared [Analytics rule](../MasteryExamPrep.com/docs/ANALYTICS_CONSENT.md) if a real measurement ID is later configured; do not invent an ID or add a custom Analytics consent gate.
- Preserve readable text, semantic headings, visible keyboard focus, mobile navigation, and native no-JavaScript content. Check meaningful interactions on desktop, narrow mobile, and enlarged text.
- Math uses explicit `\( … \)` and `\[ … \]` delimiters and local KaTeX with MathML. Keep ordinary dollar signs literal. Study diagrams follow the inherited hash-validated neutral SVG contract; an SVG edit needs a new content hash filename and reference. Verify embedded and raw diagrams.
- Keep the five-item checklist in memory only. Adding storage, forms, accounts, or other collection requires truthful privacy copy and explicit implementation scope.
- Run `npm ci` when dependency inputs change, `npm run build`, and the relevant browser checks. Inspect screenshots for visual changes. Record actual results and limitations in a durable `docs/qa/` receipt rather than claiming unperformed device or app testing.

## Workspace, Git, and release

- Follow [named QA workspaces](../tokenizer-db/docs/QA_WORKSPACE_POLICY.md) and [browser ownership and cleanup](../tokenizer-db/docs/BROWSER_QA_LIFECYCLE.md). Use task-owned temporary paths, close owned browsers and QA servers, preserve other sessions, and retain durable evidence before deleting your own disposable artifacts.
- Complete edits and QA before acquiring a short [Git claim](../tokenizer-db/docs/EXAM_QUEUE_WORKFLOW.md#local-claims-before-concurrent-work) with `--resource git --repo /Users/fe/Projects/flutter/PathToScrubs.com`. Inspect the working tree and staged diff, stage only task-owned paths/hunks, commit on `main`, perform a normal non-force push, and verify the remote commit. Release the claim before builds, external checks, or waits. Preserve and report a commit if pushing fails.
- Source push is not deployment. Cloudflare releases use this repository's `npm run deploy:site` and distinct `pathtoscrubs-com` service. Follow [Deployment](docs/DEPLOYMENT.md), commit/push the checked source before upload, and verify the actual domain after an authorized release.
- Final reports state changed behavior, actual validation, commit/push/deployment state, and the question-submission result. Website-only tasks report no QBank phase submission, with 0 questions, 0 replacements, and 0 additions.
