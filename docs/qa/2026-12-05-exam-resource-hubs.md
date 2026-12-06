# Exam hub and resource navigation

An isolated Hugo production build preserved the canonical ATI TEAS 7, HESI A2 and NLN NEX hub routes, page titles and exam overviews. Each hub uses a branch bundle with its queue's exam ID. The checked source contains no exam resource children yet, so the three hubs render without a resource navigation block.

The website-only build passed both hosting tests and all 15 existing browser checks. The browser runner closed its 14 contexts, Chromium and the local server.

A separate disposable Hugo build exercised future resources. Each of the three exam folders contained a published Cheat Sheet fixture with two local test PDFs and a draft sibling. At 390 and 1280 pixels, with JavaScript disabled, each hub linked only its published child. Each child had its own canonical URL, page heading, working exam breadcrumb and expandable note. Both PDF links returned PDF bytes and the draft route returned HTTP 404. The resource links were legible at both widths. Both additional browser contexts, Chromium and the fixture server closed.

These changes prepare the website source for future resource releases. This check deployed no website or app and submitted no QBank phase. Question counts were zero submissions, replacements and additions.
