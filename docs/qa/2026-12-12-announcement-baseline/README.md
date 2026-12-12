# Current-practice announcement baseline

December 12, 2026. This website-only release prepares four current-practice
updates and a website announcement for Path to Scrubs. It creates no new QBank
phase and makes no claim that the existing questions were generated today.

The frozen intake is ATI TEAS 7, HESI A2, NLN NEX and Kaplan KNAT, each with
300 currently published questions. NHA CCMA has no production questions,
catalog entry or serving index and remains an unpublished draft.

Each released hub gains an **Updates & Feedback** leaf with the stable
`update-2026-12-12-current-practice` anchor. The existing Study resources
navigation discovers the new page. Each first public sample heading gains its
actual question-ID anchor while retaining the generic `question-1` anchor.
No question text, answer, rationale, existing title or app bundle was changed.
The homepage description now names all four banks already represented in its
body. The existing cool mist/teal share cards are unchanged.

[announcement-manifest.json](announcement-manifest.json) binds the exact
exam IDs, counts, source/sample hashes, first-item URLs, cards and idempotency
keys. Its status distinguishes local source checks from verified live hosting.
The coordinating root owns primary sample review, released app checks and all
LinkedIn package creation/publication. This source task sends no LinkedIn post.

Local checks passed: the four update anchors, hub links, sample/legacy anchors,
count text and inherited exam cards; all 40 website pages' social metadata;
16 general website browser checks; and eight update/sample checks at desktop
and mobile widths. Browser runners closed their contexts and local servers.

The website-only deployment is **LIVE_VERIFIED** at source
`d0d4b9bbc880a1ee72a96646da1ee8bad44bedc8`, Worker version
`564f42e2-9c18-4e84-901e-e921cb5b1c69`, deployment
`f4dbc714-e9e6-4bf9-b728-557ad3cdf654`. Exact live verification passed for all
305 assembled files, 40 website pages and five PNG cards, 93 standard HTTP
checks, 16 general browser checks and eight update/sample browser checks.
All 97 application files remain the existing version 0.1.0 (24) bundle.

The [release receipt](release.json) binds sanitized raw proofs. The
[assembly reconciliation](reconciliation/preflight-reconciliation.json) verifies
the prior 301-file live release, the task's page changes and the inherited
committed note styling without a palette change. The earlier local guard
assumptions and their bounded correction are preserved separately. The CCMA
draft and its resources remain unpublished. The [cleanup receipt](cleanup.json)
verifies owned browser/context/server and detached-checkout cleanup; the named
workspace is cleaned only after this evidence is committed.

No question submission: **0 phases, 0 questions, 0 replacements, 0 additions**.
