# Homepage exam directory QA

The catalog was reconciled against the published exam guides and existing reviewed offering data on December 26, 2026, before the CPT Coverage count update. This local build used the tracked 2.8.0 (91) Flutter app mount.

- 14 eligible canonical exam guide cards across 10 providers, 15 practice formats, 4,500 standalone questions, 300 linked CPNRE cases and 1,200 attached case questions. The attached questions are separately labeled.
- 94 study page links and 28 downloadable PDFs with byte-for-byte source and build hashes. The Alberta AHRE draft is excluded. The hub set has no omission or duplication.
- The home navigation and guide, practice and Study materials links are server-rendered. The browser verified provider and alias filtering, clearing and keyboard controls at 1280, 390 and 320 pixels. It also opened the CET guide and Cheat Sheet at 390 pixels with scripts disabled. The CET metadata includes Electrocardiography and ECG as reviewed search aliases.
- All 24 local browser checks passed, including the site's 200% enlarged-text check and every collected internal link and fragment. All 23 contexts, the isolated browser and the local QA server closed. The existing 19 Node tests passed.

The direct linked-case route remains `/app/#/topic-selection/cpnre-vignette`. The previously verified released-client behavior can add this exam to Favorites during startup, and the companion action discloses this possibility. The [linked-case release evidence](../../releases/2026-12-26-cpnre-linked-cases/app-browser.json) records its automatic favorite behavior. The separate attached-question count is supported by the [release inventory](../../releases/2026-12-26-cpnre-linked-cases/backend-inventory.json), the offering description and the linked-case guide.

## Evidence

- [Static source and built directory reconciliation](pre-cpt-sync-static.json)
- [Browser review](pre-cpt-sync-browser.json)
- [Desktop](desktop.png) and [mobile](mobile.png) directory views.

The first browser receipt is the local directory validation before CPT count synchronization. The Coverage owner will reconcile its updated source counts, rerun the checks and verify the released website separately. Local QA used the task-owned `homepage-directory/scrubs-catalog-20261226/metadata-review-homepage` workspace. The browser report records its broader set of screenshots, which are disposable local QA evidence. The task workspace is retained for the owning Coverage session's final checks and cleanup.

No QBank phase was submitted by this website implementation. It added or replaced zero questions. This checkpoint involved local source changes and QA only.
