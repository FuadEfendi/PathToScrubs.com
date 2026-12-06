# Site architecture

## Scope and build

Path to Scrubs is a public website for nursing entrance preparation. It has exam overviews and a school-requirements checklist. Releases that include the Flutter bundle also serve the Mastery Library at `/app/`, where the app starts a Firebase guest session. Practice banks are in development. The main homepage action is **Explore ATI TEAS 7**.

The site uses the same dependency baseline as Save Me a Desk:

| Dependency | Version | Role |
| --- | --- | --- |
| Hugo Extended | 0.158.0 | Tested build-tool baseline |
| `github.com/hbstack/base` | v0.6.2 | Base layouts and module hooks |
| `github.com/hbstack/bootstrap` | v0.2.2 | Theme styling pipeline |
| `github.com/hugomods/katex` | v0.3.6 | Local math assets |
| `github.com/hugomods/images` | v0.12.3 | Markdown image support |
| `github.com/twbs/bootstrap` | v5.3.9+incompatible | Indirect dependency |
| npm `katex` | 0.19.1 | Locally served renderer and fonts |
| npm `postcss-cli` | 11.0.1 | CSS processing |
| npm `autoprefixer` | 10.4.21 | CSS compatibility processing |

Hugo is an installed tool rather than a repository-managed binary. Go module versions and npm dependency trees are pinned by their lock files. The build also requires Go 1.23.4 or later and Dart Sass. HBStack supplies the base pipeline; local overrides own the visual composition, header, and footer. The design uses system sans-serif body text, Georgia headings, deep blue/teal, pale blue backgrounds, and restrained coral accents.

## Content and routes

The main public routes are:

| Route | Purpose |
| --- | --- |
| `/` | Introduce the project and lead to ATI TEAS 7 |
| `/exams/` | Compare the three planned offerings |
| `/exams/ati-teas-7/` | Official overview and planned first offering |
| `/exams/hesi-a2/` | Module-aware overview and planned second offering |
| `/exams/nln-nex/` | Separate NEX overview and planned third offering |
| `/getting-started/` | School-requirements checklist and worked study example |
| `/about/` | Purpose and ownership |
| `/privacy/` | Current handling of visits and the checklist |
| `/app/` | Flutter app, with a holding page in local builds without a bundle |

`content/` owns the routes and page copy. `data/exams.yaml` owns planned offering order, titles, links, subject lists, and status labels. `layout: exam` pages select that data through `exam_key`. Values `teas`, `hesi`, and `nex` are local template selectors only; they are not QBank IDs, catalog admission, or live app routing contracts.

At a verified practice launch, set `practice_available: true` on that exam in `data/exams.yaml`, update its public `status` and `focus`, and revise the exam’s own Markdown with its verified access details. The hub and comparison page use that flag independently for each bank. Check site-wide launch copy, including the homepage and app holding page, when the first bank becomes available. A published study resource alone does not change bank availability.

Each exam hub uses `content/exams/<slug>/_index.md`. Its `exam_id` identifies the bank in the Scrubs queue. Create each applicable resource as a child page, such as `cheat-sheet/index.md`, and place its downloadable files in that page bundle. Link the reviewed full article PDF and printable reference-sheet PDF from the Cheat Sheet itself. The hub lists published child pages by Hugo weight under **Study resources**. Each child links back to the exam. Leave resources in draft until their content and promised downloads are ready.

`layouts/home.html` builds the homepage. The exam and comparison templates read the shared offering data. General content uses the single/list templates. Page metadata includes canonicals and Open Graph fields; the 404 page is marked `noindex`.

## Interactions and progressive enhancement

`assets/js/site.js` enhances the mobile menu and checklist. On compact layouts the menu button reports its expanded state; Escape closes an open menu and returns focus to the button. Without JavaScript, navigation remains available.

The five checklist items use native checkboxes, a fieldset, and a legend. JavaScript updates an announced progress count and exposes a reset button. Checkmarks exist only in the current page; there are no cookies, local storage, account records, or submissions. `pageshow` clears browser-restored form state. The controls remain usable without JavaScript, with a note explaining that the counter/reset need it.

Homepage FAQ and diagram descriptions use native `details`/`summary` elements. There is no fake email-signup form, checkout, or practice-start button.

## Math and diagrams

The explicit-delimiter KaTeX initialization and hash-validated SVG renderer come from MasteryExamPrep's tested approach, reused through the Save Me a Desk foundation. HugoMods' automatic math hooks are disabled to avoid duplicate rendering; math-enabled pages load local CSS, renderer, and initializer through the site hook.

Math uses `\( … \)` and `\[ … \]`, leaves currency dollar signs untouched, avoids code/pre blocks, disables trusted commands, and emits HTML plus MathML. Wide display equations keep their type size and become keyboard-scrollable when needed.

The getting-started page demonstrates **1.25 hours × 60 minutes per hour = 75 minutes**. This is an original worked study example, not an exam question or recommended test pace. A text explanation accompanies the equation and SVG so the lesson remains understandable without JavaScript.

Study diagrams are page-bundle resources with SHA-256 filenames. The inherited partial validates the exact bytes and neutral static SVG contract, rejects executable/external content, adapts the embedded palette, and provides a complete text alternative and raw full-size link. Changing a diagram requires a new hash filename and an updated page reference. Test both representations at narrow widths and enlarged text.

`static/images/next-chapter.svg` and the brand mark are original decorative/brand illustrations, separate from the study-diagram contract.

## Expansion and app

A future offering needs reviewed official scope, truthful availability, a content page, and consistent display data. This expands the website only. Bank configuration, generation, QA, catalog publication, and app integration remain separate authorized tasks.

The Flutter app belongs under `/app/`. `scripts/build_site.sh` checks the generated Flutter bootstrap and base path in `static/app/`, lets Hugo copy its static assets, and replaces the generated holding page with the exact Flutter entry file. Releases containing a bundle link to **Open web app** in the header and footer. Flutter uses fragment routing under the `/app/` prefix. Generated Flutter bundles are excluded from Git.

## Verification and hosting

Use the build and browser commands in the [README](../README.md). The browser runner owns its server and isolated contexts, records screenshots/results, and closes resources. Local browser evidence does not establish physical-device, screen-reader, Safari, or released-app verification.

Cloudflare uses a distinct `pathtoscrubs-com` Worker with Static Assets and the `pathtoscrubs.com` custom domain, as described in [Deployment](DEPLOYMENT.md). The Worker redirects HTTP to HTTPS and delegates the original HTTPS request to the assets binding. The authored 404 and path prefixes remain intact. See dated release receipts for actual live publication evidence.
