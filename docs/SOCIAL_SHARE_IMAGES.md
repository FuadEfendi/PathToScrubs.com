# Social share images

The normal website build runs `scripts/social_share.py` before Hugo. It discovers
published exam hubs through Hugo's own publication rules and canonical `exam_id`.
Draft hubs do not acquire public release claims. Every public hub gets its own
1200 × 630 PNG, alongside a site-wide card. The original SVG source is retained.

Cards reuse the site's teal, ink and coral palette and its original scrub-top
and notebook illustration. Images use evergreen copy without prices or question
counts. A hub's compact `linkTitle` supplies its card label when present;
otherwise a long title with a recognized parenthesized acronym uses that acronym
and its leading provider abbreviation. Its full title remains unchanged in page
metadata and the image description. Inspect each new or changed label/artwork.

`data/social_share.json` binds exact exam IDs, canonical routes, image paths,
dimensions and SHA-256 hashes. Content-hashed asset URLs avoid silently replacing
an image cached by a social platform. Existing hashed assets remain available
for older links. Resource pages inherit the nearest ancestor exam's card, even
through nested sections. A release/update page outside the hub uses its own
canonical `exam_id` to select that exam's card. General pages use the site card.

```sh
npm run social:generate
npm run social:check
npm run check:social -- --build public --output PATH/social-build.json
npm run check:social -- --build public --base https://pathtoscrubs.com --output PATH/social-live.json
```

Generation needs the existing local Hugo and `rsvg-convert` tools. Source/build
checks use Python's standard library and Hugo, with no new npm dependencies.
The optional live check verifies HTTP/MIME, canonical and Open Graph/Twitter
metadata, and exact public PNG bytes. It does not exercise the running Flutter
application or establish a completed external post.

Follow the shared [social-image release contract](../../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#social-share-images)
and [live release QA](../../tokenizer-db/docs/DESK_SCRUBS_LOOPS.md#release-publication-and-live-qa).
Review changed artwork before committing, then use this site's deployment
procedure and save the actual readback receipt.
