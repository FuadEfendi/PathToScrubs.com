# Shared app handoff QA

December 5, 2026, Toronto. The Hugo release build mounted the staged Flutter
build `0.1.0+9` at `/app/`. The entry HTML, Flutter bootstrap and app JavaScript
matched the staged files byte for byte. Website QA left those files untouched.

Both Worker tests and all 15 website browser suites passed. Keyboard
activation of **Open web app** in both header and footer reached the Flutter
entry at desktop 1280 pixels and mobile 390 pixels. The mobile check opened the
navigation menu first. Visual inspection confirmed the desktop app link, the
mobile navigation, and **Explore ATI TEAS 7** as the main homepage action.
The other suites checked narrow layouts, checklist behavior, enlarged text,
KaTeX and the worked diagram, internal links, and the authored 404.

Flutter bootstrap was paused during website browser checks. The browser
closed all 14 owned contexts, and the local QA server stopped. Flutter
runtime QA and Cloudflare publication have separate release evidence.

No QBank phase was submitted. Zero questions were added or replaced.
