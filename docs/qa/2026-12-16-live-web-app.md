# Path to Scrubs Web App release snapshot

On December 16, 2026 (Toronto), [the live app](https://pathtoscrubs.com/app/) served
`2.7.10+73`. Direct HTTPS requests returned 200 and matched all
96 files (50,082,863 bytes) in the existing production output.
The check used `/app/` for `index.html`, compared decompressed bytes and
rechecked `version.json` and `main.dart.js` after the full readback.

The isolated website build passed `npm run build -- --require-app`. All
96 generated app files matched production byte for byte. All 19
tests passed with `npm test`. The existing HBStack Sass imports emitted deprecation warnings.
The newer local client stayed outside this snapshot. This check ran no
Flutter build, browser session or deployment.

| Verification | Result |
| --- | --- |
| HTTP readback (UTC) | 2026-12-17T04:07:43+00:00 to 2026-12-17T04:07:44+00:00 |
| SHA-256 of `main.dart.js` | `cf79b4a93ce5ab626a6aacf4e5ffeab3476f241c66a67685e87639953ff1ad9e` |
| SHA-256 of the file inventory | `681bc4caaba98c95aa9dd37720e8591ee3d9483a8d96a34a921f95f3274c6164` |

The inventory sorts paths relative to `static/app/` in ascending order.
Each UTF-8 line contains the lowercase SHA-256 of the file, two spaces,
the relative path and a line feed.
