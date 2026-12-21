# Path to Scrubs Web 2.8.0+89

Verified on 2026-12-21 18:48:54 UTC at [PathToScrubs.com/app/](https://pathtoscrubs.com/app/).

## Release record

| Item | Value |
| --- | --- |
| Previous build | 2.8.0+86 |
| App build commit | `21d0e95d822a51571baeb20358b58216cc7d6cd0` |
| Shared Flutter rating change | `e81fa1c4` |
| Website release commit | `31f14f9daf22243887c566725c0bf4b7fd8d9e99` |
| Website production source retained | `6c235ffd19decfd7f9f9bc76ab58613fd292a947` |
| Cloudflare Worker version | `fea12f46-f6fc-4c3a-8898-da441e06c51c` |
| App files checked | 96 |
| Runtime SHA-256 | `74673468099bc70a074ee3ce5e5af95c45713821cb47c7fb5d85d2ab29c20bcf` |
| Launcher SHA-256 | `e4971c205c1e565f6d002af8c9123d444016f1405511c757766348dd4e088575` |
| Bootstrap SHA-256 | `19dbcead5015e767ecc53cd942694c4a71ab0ca399dd68432510271226c568cd` |
| Version SHA-256 | `a60d500228d68de72e7216fe5de4df9d649a5111136b0950163f6973b8c9b445` |

## Verification

The app's release script compiled the shared invitation change against its local
Flutter package. The production RevenueCat Web key set matched the preceding
live runtime. The website upload used an isolated copy of its production
source with only `static/app/` replaced. Cloudflare identified the expected
release. The custom domain served all 96 files with matching SHA-256
digests and its original sitemap. The website HTTP and social card checks also passed. The generated CSS source map contained local build paths. The final upload omitted it and /css/hb.css.map returned HTTP 404.

The released JavaScript contains the invitation display, defer and dismissal
events plus the form open, submit and failure events. Google Chrome used
a dedicated normal profile, rendered the first frame, Library
and closed the owned pages and browser. No quiz, public rating, payment
or learner account change was part of these checks. A real submission
and Analytics delivery remain separate from this release verification.
