# Path to Scrubs social-image source QA

December 12, 2026. Added an original site-wide share card and separate cards for
the four public exam hubs: ATI TEAS 7, HESI A2, NLN NEX and Kaplan KNAT. The draft
NHA CCMA hub is excluded by Hugo’s publication rules. Existing titles, QBank
content, unrelated changes and the staged Flutter bundle were preserved.

The normal build generates 1200 × 630 SVG/PNG pairs from published hub metadata,
then Hugo emits one Open Graph image and a large Twitter card per page. Resource
children inherit their exact exam card; general pages use the site card.
`data/social_share.json` binds the canonical exam IDs/routes, dimensions and
content hashes. Card copy contains no prices or changing question totals.

All five final PNGs were visually inspected. Their compact exam labels,
illustration, subtitle and domain fit without clipping or overlap. Full page
titles remain in metadata and image descriptions. Repeated generation produced
byte-identical manifest and PNG hashes on the recorded local toolchain.

## Checks performed

- `npm test`: all eight existing hosting/diagram checks passed.
- Focused Hugo production build into the task-owned QA directory: passed, with
  existing upstream Dart Sass deprecation warnings. The shared `public/` tree
  was not used for this check.
- `npm run check:social -- --build PATH --output PATH`: verified five source
  cards and correct unique canonical/Open Graph/Twitter metadata plus exact
  PNG bytes on **36 built website pages**. See [the report](social-build.json).
- Deliberately assigning the site card to the KNAT Cheat Sheet failed the
  checker as expected. The local fixture was restored and the complete positive
  check passed again. See [negative evidence](wrong-child-image-rejection.json)
  and [determinism/restore checks](determinism-and-negative.json).
- `git diff --check`: passed. No dependencies were added to npm.

Generation uses the existing local Hugo and `rsvg-convert`; checks otherwise
use Python’s standard library. The [checkpoint](checkpoint.json) records exact
source hashes, tool versions, read-only staged-app hashes and ownership.

## Publication handoff

The coordinating parent owns source commit/push and the overall workflow
handoff. This child task has **not** deployed the site, tested live social
metadata, run the Flutter application, built an app or created a LinkedIn post.
After an authorized source release, use:

```sh
npm run check:social -- --build public --base https://pathtoscrubs.com --output PATH/social-live.json
```

The running app and actual QBank inventory/discovery retain their separate
release checks under the paired workflow. No browser or QA server was opened.
The task-owned workspace is retained until its durable checkpoint is committed;
only that workspace is eligible for the named cleanup command.

No question submission: **0 phases, 0 questions, 0 replacements, 0 additions**.
