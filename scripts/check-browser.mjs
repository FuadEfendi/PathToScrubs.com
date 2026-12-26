#!/usr/bin/env node
// Exercise only the public website in isolated, task-owned browser contexts.
// This runner never opens user browser profiles, sends forms, or creates accounts.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, realpath, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { websiteAnalyticsLoader } from './website-analytics.mjs';

const options = {};
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index += 2) {
  const key = args[index];
  if (!['--build', '--output', '--base', '--math'].includes(key) || !args[index + 1] || args[index + 1].startsWith('--')) {
    throw new Error('Usage: node scripts/check-browser.mjs --build DIRECTORY --output DIRECTORY [--base HTTPS_ORIGIN] [--math required|optional]');
  }
  options[key.slice(2)] = args[index + 1];
}
assert(options.build && options.output, '--build and --output are required.');
options.math ??= 'required';
assert(['required', 'optional'].includes(options.math), '--math must be required or optional.');
if (options.base) {
  const url = new URL(options.base);
  assert(url.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password,
    '--base must be an HTTPS origin without a path, query or credentials.');
  options.base = url.origin;
}
const build = await realpath(path.resolve(options.build));
assert((await stat(path.join(build, 'index.html'))).isFile(), 'Build Hugo before running browser checks.');
const appPreview = (await readFile(path.join(build, 'app', 'index.html'), 'utf8')).includes('<base href="/app/">');
const analyticsLoader = websiteAnalyticsLoader(await readFile(path.join(build, 'index.html'), 'utf8'));
const output = path.resolve(options.output);
await mkdir(output, { recursive: true });
let playwright;
try { playwright = await import('playwright'); }
catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
  playwright = await import(pathToFileURL('/opt/homebrew/lib/node_modules/playwright/index.mjs').href);
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.xml': 'application/xml',
};
const server = createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
    const url = new URL(request.url, 'http://localhost');
    let filename = path.resolve(build, `.${decodeURIComponent(url.pathname)}`);
    if (filename !== build && !filename.startsWith(`${build}${path.sep}`)) { response.writeHead(403); response.end(); return; }
    const info = await stat(filename);
    if (info.isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        response.writeHead(301, { Location: `${url.pathname}/${url.search}` }); response.end(); return;
      }
      filename = path.join(filename, 'index.html');
    }
    const resolved = await realpath(filename);
    if (!resolved.startsWith(`${build}${path.sep}`) || !(await stat(resolved)).isFile()) {
      response.writeHead(403); response.end(); return;
    }
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filename)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : await readFile(filename));
  } catch (error) {
    const missing = ['ENOENT', 'ENOTDIR'].includes(error.code);
    response.writeHead(missing ? 404 : 500, { 'Content-Type': 'text/html; charset=utf-8' });
    const body = missing ? await readFile(path.join(build, '404.html')).catch(() => 'Not found') : 'Local QA resource unavailable';
    response.end(request.method === 'HEAD' ? undefined : body);
  }
});

const routes = [
  ['home', '/'], ['exams', '/exams/'], ['teas', '/exams/ati-teas-7/'],
  ['hesi', '/exams/hesi-a2/'], ['nex', '/exams/nln-nex/'],
  ['getting-started', '/getting-started/'], ['about', '/about/'], ['privacy', '/privacy/'],
  ...(!appPreview ? [['app', '/app/']] : []),
];
const report = {
  generatedAt: new Date().toISOString(), build, target: options.base ?? 'local build',
  browser: 'isolated Playwright Chromium',
  scope: appPreview
    ? 'Public website, checklist, and handoff to the Flutter app document. App runtime is checked separately.'
    : 'Public website, checklist, and /app/ holding page.',
  checks: [], screenshots: [], errors: [], externalRequests: [], failedRequests: [], httpFailures: [],
  stubbedAnalyticsRequests: 0,
  stubbedRatingRequests: 0,
  ratingScope: 'The optional public ratings feed is stubbed as unavailable (204); this runner checks its hidden fallback, not live rating values.',
  cleanup: { contextsClosed: 0, browserClosed: false, serverStarted: !options.base, serverClosed: false },
};
let browser;
let baseURL;
let activePage;
const contexts = new Set();
const localLinks = new Set();
const fonts = new Set();

async function screenshot(page, name, { fullPage = true } = {}) {
  const file = `${name}.png`;
  await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  await page.screenshot({ path: path.join(output, file), fullPage, animations: 'disabled' });
  report.screenshots.push(file);
}
async function check(name, action) {
  process.stdout.write(`Checking ${name}\n`);
  try {
    const details = await action();
    report.checks.push({ name, status: 'pass', ...(details ? { details } : {}) });
  } catch (error) {
    report.checks.push({ name, status: 'fail', error: error.message });
    if (activePage && !activePage.isClosed()) await screenshot(activePage, `failure-${report.checks.length}`).catch(() => {});
  }
}
async function makeContext(width, { javaScriptEnabled = true } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: width >= 768 ? 900 : 844 }, deviceScaleFactor: 1,
    isMobile: width < 768, hasTouch: width < 768, javaScriptEnabled,
    reducedMotion: 'reduce', colorScheme: 'light',
  });
  contexts.add(context);
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.href === analyticsLoader && route.request().resourceType() === 'script') {
      report.stubbedAnalyticsRequests += 1;
      await route.fulfill({ contentType: 'text/javascript', body: '' });
      return;
    }
    if (url.href === 'https://masteryexamprep.com/api/rating-summary?app=scrubs'
        && route.request().method() === 'GET' && route.request().resourceType() === 'fetch') {
      // Keep isolated layout checks deterministic and exercise the optional
      // badge's unavailable-data path. No rating values are invented or sent.
      report.stubbedRatingRequests += 1;
      await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': baseURL }, body: '' });
      return;
    }
    if (appPreview && url.origin === baseURL && url.pathname === '/app/flutter_bootstrap.js') {
      // Check the navigation and splash without starting the app runtime.
      await route.fulfill({ contentType: 'text/javascript', body: '' });
      return;
    }
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== baseURL) {
      report.externalRequests.push({ url: url.href, resourceType: route.request().resourceType() });
      await route.abort('blockedbyclient');
    } else await route.continue();
  });
  context.on('page', (page) => {
    page.setDefaultTimeout(options.base ? 15000 : 7000);
    page.on('pageerror', (error) => report.errors.push({ type: 'pageerror', message: error.message, page: page.url() }));
    page.on('console', (message) => {
      if (message.type() === 'error') report.errors.push({ type: 'console', message: message.text() });
    });
    page.on('requestfailed', (request) => {
      const error = request.failure()?.errorText ?? '';
      if (!error.includes('ERR_ABORTED')) report.failedRequests.push({ url: request.url(), error });
    });
    page.on('response', (response) => {
      if (response.status() >= 400) report.httpFailures.push({ url: response.url(), status: response.status() });
      if (/\.(?:woff2?|ttf)(?:\?|$)/i.test(response.url())) fonts.add(response.url());
    });
  });
  return context;
}
async function closeContext(context) {
  await context.close(); contexts.delete(context); report.cleanup.contextsClosed += 1;
}
async function usePage(width, action, config = {}) {
  const context = await makeContext(width, config);
  const page = await context.newPage(); activePage = page;
  try { return await action(page); }
  catch (error) { await screenshot(page, `${width}-failure-${report.checks.length + 1}`).catch(() => {}); throw error; }
  finally { await closeContext(context); activePage = undefined; }
}
async function ready(page, route) {
  const response = await page.goto(new URL(route, baseURL).href, { waitUntil: 'load' });
  assert(response?.ok(), `${route} did not load successfully`);
  await page.evaluate(() => document.fonts?.ready);
}
async function noOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }));
  assert(metrics.page <= metrics.viewport + 2, `${label}: horizontal page overflow (${metrics.page}px > ${metrics.viewport}px)`);
}
async function focused(locator, label) {
  assert(await locator.evaluate((element) => document.activeElement === element), `${label}: expected keyboard focus`);
}
async function activate(locator) { await locator.focus(); await locator.press('Enter'); }
async function collectLinks(page) {
  for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.href))) {
    const url = new URL(href);
    if (url.origin === baseURL) localLinks.add(`${url.pathname}${url.search}${url.hash}`);
  }
}
async function metadata(page, route) {
  assert.equal(await page.locator('main').count(), 1, `${route}: one main landmark`);
  assert.equal(await page.locator('h1').count(), 1, `${route}: one page heading`);
  assert((await page.locator('h1').innerText()).trim().length > 3, `${route}: meaningful heading`);
  assert((await page.title()).includes('Path to Scrubs'), `${route}: branded document title`);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), `https://pathtoscrubs.com${route}`, `${route}: canonical`);
  assert((await page.locator('meta[name="description"]').getAttribute('content'))?.trim().length > 20, `${route}: description`);
  assert.equal(await page.locator('#main-content').count(), 1);
}
async function math(page) {
  const count = await page.locator('.katex').count();
  if (!count && options.math === 'optional') return { checked: false, reason: 'No math demonstration is present.' };
  assert(count > 0, 'The study illustration needs rendered equations');
  assert.equal(await page.locator('.katex-error').count(), 0, 'KaTeX has no error placeholders');
  assert.equal(await page.locator('.katex .katex-mathml math').count(), count, 'Every equation provides MathML');
  for (const display of await page.locator('.katex-display:visible').all()) {
    const metrics = await display.evaluate((element) => ({ width: element.clientWidth, scroll: element.scrollWidth, overflow: getComputedStyle(element).overflowX }));
    if (metrics.scroll > metrics.width + 2) {
      assert(['auto', 'scroll'].includes(metrics.overflow), 'Wide math needs contained horizontal scrolling');
      await page.waitForFunction((element) => element.tabIndex >= 0, await display.elementHandle());
      await display.focus(); await display.press('ArrowRight');
      await page.waitForFunction((element) => element.scrollLeft > 0, await display.elementHandle());
      await display.evaluate((element) => element.scrollTo({ left: 0, behavior: 'instant' }));
    }
  }
  return { checked: true, equations: count };
}

function computedColor(value) {
  const channels = value.match(/[\d.]+/g)?.map(Number);
  assert(channels?.length >= 3, `Expected a computed RGB color, received ${value}`);
  return { rgb: channels.slice(0, 3), alpha: channels[3] ?? 1 };
}
function contrastRatio(first, second) {
  const luminance = (value) => computedColor(value).rgb.map((channel) => {
    const normalized = channel / 255;
    return normalized <= .04045 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4;
  }).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + .05) / (values[1] + .05);
}

try {
  if (options.base) baseURL = options.base;
  else {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    baseURL = `http://127.0.0.1:${server.address().port}`;
  }
  browser = await playwright.chromium.launch({ headless: true });
  report.browserVersion = browser.version();
  if (appPreview) for (const width of [1280, 390, 320]) await check(`Exam practice links at ${width}px`, async () => {
    const context = await makeContext(width, { javaScriptEnabled: width !== 320 });
    try {
      const page = await context.newPage();
      const hub = '/exams/ati-teas-7/';
      for (const route of [hub, hub + 'cheat-sheet/']) {
        await ready(page, route + '?utm_source=fixture&landing_exam_id=wrong');
        await noOverflow(page, route);
        for (const selector of ['.pts-header__practice', '.pts-practice-strip a']) {
          const link = page.locator(selector);
          assert(await link.isVisible(), selector + ' is visible without opening a menu');
          const target = new URL(await link.getAttribute('href'), baseURL);
          assert.equal(target.pathname, '/app/');
          assert.equal(target.hash, '#/topic-selection/ati-teas-7?autoFavorite=1');
          assert.equal(target.searchParams.get('landing_exam_id'), 'ati-teas-7');
          assert.equal(target.searchParams.get('landing_app_family'), 'scrubs');
          assert.equal(target.searchParams.get('landing_page'), route);
          if (width !== 320) assert.equal(target.searchParams.get('utm_source'), 'fixture');
        }
        assert.match(await page.locator('.pts-header__practice').innerText(), /Practice by topic.*Favorites/s);
        assert.match(await page.locator('.pts-practice-strip').innerText(), /Practice ATI TEAS 7.*Favorites/s);
        if (route === hub) await screenshot(page, `${width}-practice-link`, { fullPage: false });
      }
      await ready(page, '/exams/');
      assert.equal(await page.locator('.pts-header__practice').getAttribute('href'), '/app/');
      assert.equal(await page.locator('.pts-practice-strip a').getAttribute('href'), '/app/');
    } finally { await closeContext(context); }
  });


  for (const width of [1280, 768, 390, 320]) await check(`All website routes at ${width}px`, () => usePage(width, async (page) => {
    for (const [name, route] of routes) {
      await ready(page, route);
      await metadata(page, route); await noOverflow(page, `${width}px ${route}`); await collectLinks(page);
      await screenshot(page, `${width}-${name}`);
    }
    return { width, routes: routes.map(([, route]) => route) };
  }));

  for (const width of [1280, 390, 320]) await check(`Homepage directory at ${width}px`, () => usePage(width, async (page) => {
    await ready(page, '/#directory');
    const response = await page.request.get(new URL('/exam-directory.json', baseURL).href);
    assert(response.ok(), 'Generated directory model is accessible');
    const model = await response.json();
    const cards = model.groups.flatMap((group) => group.exams);
    assert.equal(model.examCount, cards.length);
    assert.equal(model.providerCount, model.groups.length);
    assert.equal(new Set(cards.map((card) => card.id)).size, cards.length);
    const directory = page.locator('#directory');
    const visible = () => directory.locator('[data-exam-id]:visible').evaluateAll((elements) => elements.map((element) => element.dataset.examId));
    assert.deepEqual(await visible(), cards.map((card) => card.id));
    for (const group of model.groups) {
      const section = directory.locator(`[data-provider-group="${group.id}"]`);
      assert.equal(await section.locator('[data-provider-count]').innerText(), `${group.exams.length} exam${group.exams.length === 1 ? '' : 's'}`);
      if (group.href) assert.equal(await section.locator('h3 > a').getAttribute('href'), group.href);
      for (const offering of group.exams) {
        const card = section.locator(`[data-exam-id="${offering.id}"]`);
        assert.equal(await card.locator('h4 > a').getAttribute('href'), offering.hub);
        assert.equal(await card.locator('h4 > a').innerText(), offering.name);
        assert.equal(await card.locator('.pts-directory__description').innerText(), offering.description);
        assert.equal(await card.locator('[data-bank-id]').count(), offering.formats.length);
        for (const format of offering.formats) {
          const item = card.locator(`[data-bank-id="${format.id}"]`);
          assert.equal(await item.getAttribute('data-practice-count'), String(format.count));
          assert.equal(await item.getAttribute('data-practice-unit'), format.unit);
          assert.equal(await item.getAttribute('data-attached-question-count'), format.attachedQuestionCount == null ? null : String(format.attachedQuestionCount));
          if (format.attachedQuestionCount) {
            assert(await item.getByText(`${format.attachedQuestionCount.toLocaleString('en-US')} attached questions`, { exact: true }).isVisible());
          }
          if (format.action) {
            const authored = new URL(format.action, baseURL);
            const target = new URL(await item.locator('a').getAttribute('href'), baseURL);
            assert.equal(target.pathname, authored.pathname);
            assert.equal(target.hash, authored.hash);
            assert.equal(target.searchParams.get('landing_exam_id'), format.id);
            assert.equal(target.searchParams.get('landing_app_family'), 'scrubs');
            assert.equal(target.searchParams.get('landing_page'), '/');
            const disclosure = item.locator('small').last();
            if (authored.hash.includes('?autoFavorite=1')) assert.match(await disclosure.innerText(), /adds this exam to Favorites/);
            else assert.match(await disclosure.innerText(), /fresh app session may add this exam to Favorites/);
          } else assert.equal(await item.locator('a').count(), 0);
        }
        const resources = await card.locator('details a').evaluateAll((links) => links.map((link) => ({ href: link.getAttribute('href'), label: link.textContent, kind: link.getAttribute('data-pdf-kind') })));
        assert.deepEqual(resources, offering.resources.map((resource) => ({ href: resource.href, label: resource.label, kind: resource.kind ?? null })));
      }
    }
    assert.equal(await page.locator('#primary-navigation a[href="/#directory"]').count(), 1);
    const provider = directory.locator('#directory-provider');
    const query = directory.locator('#directory-query');
    const count = directory.locator('[data-directory-count]');
    await provider.selectOption('nha');
    const nha = model.groups.find((group) => group.id === 'nha');
    assert.deepEqual(await visible(), nha.exams.map((card) => card.id));
    assert.match(await count.innerText(), new RegExp(`Showing ${nha.exams.length} of ${cards.length} exams across 1 provider`));
    await query.fill('Electrocardiography');
    assert.deepEqual(await visible(), ['nha-cet']);
    await query.fill('ECG');
    assert.deepEqual(await visible(), ['nha-cet']);
    await query.fill('CPCTA');
    assert.deepEqual(await visible(), ['nha-cpct-a']);
    await query.fill('not-an-offering-123');
    assert.equal((await visible()).length, 0);
    assert(await directory.locator('[data-directory-empty]').isVisible());
    await activate(directory.locator('[data-directory-clear]'));
    await focused(query, 'Clear filters returns to search');
    assert.deepEqual(await visible(), cards.map((card) => card.id));
    const study = directory.locator('[data-exam-id="nha-cet"] details');
    await activate(study.locator('summary'));
    assert(await study.evaluate((element) => element.open));
    await study.locator('summary').press('Space');
    assert(!(await study.evaluate((element) => element.open)));
    await noOverflow(page, `${width}px homepage directory`);
    const screenshotFile = `${width}-homepage-directory.png`;
    await directory.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector('#directory').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: path.join(output, screenshotFile), animations: 'disabled' });
    report.screenshots.push(screenshotFile);
    return { exams: cards.length, providers: model.groups.length, formats: cards.reduce((sum, card) => sum + card.formats.length, 0), modelAndMarkupMatch: true, aliases: ['Electrocardiography', 'ECG', 'CPCTA'], providerFilter: true, nativeStudyMaterials: true, emptyAndClear: true };
  }));

  await check('Homepage directory links and native materials without JavaScript', () => usePage(390, async (page) => {
    await ready(page, '/#directory');
    const directory = page.locator('#directory');
    assert.equal(await directory.locator('[data-exam-id]:visible').count(), await directory.locator('[data-exam-id]').count());
    assert(await directory.locator('[data-directory-filters]').isHidden());
    const response = await page.request.get(new URL('/exam-directory.json', baseURL).href);
    const model = await response.json();
    for (const format of model.groups.flatMap((group) => group.exams.flatMap((card) => card.formats))) {
      if (format.action) assert.equal(await directory.locator(`[data-bank-id="${format.id}"] a`).getAttribute('href'), format.action);
    }
    const card = directory.locator('[data-exam-id="nha-cet"]');
    await activate(card.locator('details summary'));
    assert(await card.locator('details').evaluate((element) => element.open));
    await activate(card.locator('details a[href="/exams/nha-cet/cheat-sheet/"]'));
    await page.waitForURL('**/exams/nha-cet/cheat-sheet/');
    await ready(page, '/#directory');
    await activate(card.locator('h4 a'));
    await page.waitForURL('**/exams/nha-cet/');
    return { allCardsVisible: true, filtersProgressive: true, guide: '/exams/nha-cet/', materials: '/exams/nha-cet/cheat-sheet/' };
  }, { javaScriptEnabled: false }));

  for (const width of [1280, 390]) await check(`Keyboard navigation and FAQ at ${width}px`, () => usePage(width, async (page) => {
    await ready(page, '/');
    await page.keyboard.press('Tab');
    const skip = page.locator('a[href="#main-content"]').first();
    await focused(skip, 'First-tab skip link');
    await skip.press('Enter');
    assert.equal(new URL(page.url()).hash, '#main-content');
    await page.keyboard.press('Tab');
    const primary = page.locator('#main-content a[href="/exams/ati-teas-7/"]').first();
    await focused(primary, 'First content action after skip');
    await primary.press('Enter'); await page.waitForURL('**/exams/ati-teas-7/');
    await ready(page, '/');
    const menu = page.locator('[data-menu-toggle]');
    let mobileMenuChecked = false;
    if (await menu.isVisible()) {
      mobileMenuChecked = true;
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      await activate(menu);
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      const links = page.locator('#primary-navigation a');
      assert(await links.count() > 0);
      assert(await links.first().isVisible(), 'Expanded menu exposes navigation');
      await menu.press('Tab'); await focused(links.first(), 'Tab enters expanded menu');
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      await focused(menu, 'Escape returns focus to menu toggle');
      assert(await links.first().isHidden(), 'Closed mobile menu does not leave hidden links focusable');
      await activate(menu); await activate(links.first());
      assert.equal(new URL(page.url()).hash, '#directory', 'Find an exam navigates to the homepage directory');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false', 'Selecting a same-page link closes the menu');
      await ready(page, '/');
    }
    const faq = page.locator('.pts-faq details').first();
    assert(await faq.count() > 0, 'Home includes a native FAQ disclosure');
    const summary = faq.locator('summary');
    await activate(summary); assert(await faq.evaluate((node) => node.open), 'Enter expands the FAQ');
    await summary.press('Space'); assert(!(await faq.evaluate((node) => node.open)), 'Space collapses the FAQ');
    await noOverflow(page, `${width}px keyboard navigation`);
    return { width, mobileMenuChecked, skipLink: true, mainAction: true, faq: true };
  }));

  await check('School checklist works with keyboard and resets on refresh', () => usePage(390, async (page) => {
    await ready(page, '/getting-started/');
    const boxes = page.locator('[data-checklist] input[type="checkbox"]');
    const progress = page.locator('[data-checklist-progress]');
    assert.equal(await boxes.count(), 5, 'Five school-requirement items');
    assert.match(await progress.innerText(), /\b0\s+of\s+5\b/);
    for (const box of await boxes.all()) assert(await box.isVisible(), 'Each checklist item is visible');
    assert(await progress.getAttribute('aria-live') || await progress.getAttribute('role') === 'status', 'Checklist progress is announced');
    for (let index = 0; index < 5; index += 1) {
      const box = boxes.nth(index); await box.focus(); await box.press('Space');
      assert(await box.isChecked(), 'Space checks an item');
      assert.match(await progress.innerText(), new RegExp(`\\b${index + 1}\\s+of\\s+5\\b`));
    }
    await screenshot(page, '390-checklist-complete');
    await activate(page.locator('[data-checklist-reset]'));
    assert.equal(await page.locator('[data-checklist] input:checked').count(), 0);
    assert.match(await progress.innerText(), /\b0\s+of\s+5\b/);
    await focused(boxes.first(), 'Reset returns focus to first item');
    await boxes.first().press('Space');
    await page.reload({ waitUntil: 'load' });
    assert.equal(await page.locator('[data-checklist] input:checked').count(), 0, 'Checklist state is not retained across refresh');
    assert.match(await progress.innerText(), /\b0\s+of\s+5\b/);
    const mathResult = await math(page);
    await noOverflow(page, '390px checklist and math');
    return { items: 5, keyboard: true, reset: true, refreshReset: true, math: mathResult };
  }));

  await check('Worked example and neutral SVG are readable and keyboard-scrollable', () => usePage(390, async (page) => {
    await ready(page, '/getting-started/');
    const example = page.locator('.pts-study-example');
    await math(page);
    assert.match(await example.innerText(), /75\s*minutes/, 'The worked example exposes its 75-minute result');
    const figure = example.locator('.mastery-public-question-diagram');
    assert.equal(await figure.count(), 1, 'The worked example contains one diagram');
    const viewport = figure.locator('.mastery-public-question-diagram__viewport[role="img"]');
    const label = await viewport.getAttribute('aria-label');
    assert(label?.length > 30 && /1\.25.*60.*75 minutes/.test(label), 'Diagram text alternative explains the complete conversion');
    assert.equal(await viewport.getAttribute('tabindex'), '0', 'The diagram scroll container is keyboard reachable');
    const svg = viewport.locator('svg[data-diagram-style="neutral-white-v1"]');
    assert.equal(await svg.count(), 1, 'The embedded SVG retains its neutral renderer contract');
    assert.equal(await svg.getAttribute('aria-hidden'), 'true', 'Avoid duplicate diagram announcements inside the labeled wrapper');
    const metrics = await viewport.evaluate((element) => {
      const svg = element.querySelector('svg');
      const bounds = svg.getBoundingClientRect();
      return {
        width: element.clientWidth, scrollWidth: element.scrollWidth,
        svgWidth: bounds.width, intrinsicWidth: svg.viewBox.baseVal.width,
        labels: [...svg.querySelectorAll('text')].map((text) => {
          const rect = text.getBoundingClientRect();
          return { text: text.textContent, size: Number.parseFloat(getComputedStyle(text).fontSize),
            inside: rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1 };
        }),
      };
    });
    assert(metrics.labels.length > 0 && metrics.labels.every((item) => item.size >= 16 && item.inside), 'Diagram labels remain readable inside the SVG');
    assert(metrics.svgWidth >= metrics.intrinsicWidth - 1, 'Mobile preserves the intrinsic diagram size');
    assert(metrics.scrollWidth > metrics.width + 2, 'The wide study diagram scrolls inside its mobile viewport');
    await viewport.evaluate((element) => element.scrollTo({ left: 0, behavior: 'instant' }));
    await viewport.focus(); await viewport.press('ArrowRight');
    await page.waitForFunction((element) => element.scrollLeft > 0, await viewport.elementHandle());
    await viewport.evaluate((element) => element.scrollTo({ left: 0, behavior: 'instant' }));
    const details = figure.locator('details');
    await activate(details.locator('summary')); assert(await details.evaluate((element) => element.open));
    assert.match(await details.innerText(), /75 minutes/);
    await noOverflow(page, '390px worked example with diagram');
    await screenshot(page, '390-worked-example');
    const href = await figure.locator('a[href$=".svg"]').getAttribute('href');
    assert(href?.startsWith('/'), 'The full-size SVG is local');
    const response = await fetch(new URL(href, baseURL));
    assert.equal(response.status, 200, 'The raw SVG returns HTTP 200');
    assert.match(response.headers.get('content-type') ?? '', /image\/svg\+xml/);
    const raw = await response.text();
    assert.match(raw, /data-diagram-style="neutral-white-v1"/);
    assert.match(raw, /<title\b[^>]*>[^<]+<\/title>/i, 'The raw SVG has a title');
    assert(!/<[!?]|<\s*(script|style|foreignObject|image|use|a)\b|\s(on[a-z]+|[a-z]+:href|href)\s*=|url\s*\(/i.test(raw), 'The raw SVG contains no scripts, external references, or dynamic markup');
    await ready(page, href);
    // An SVG document has no HTML body; use its viewport instead of an HTML
    // full-page animation pass, which Chromium can leave pending indefinitely.
    await page.screenshot({ path: path.join(output, 'worked-example-raw-svg.png'), fullPage: false, timeout: 15000 });
    report.screenshots.push('worked-example-raw-svg.png');
    return { mathResult: '75 minutes', rawSVG: href, keyboardScroll: true, metrics };
  }));

  await check('Dark diagram labels contrast with opaque nodes and the transparent canvas surface', () => usePage(320, async (page) => {
    await ready(page, '/getting-started/');
    const bodyBackgroundBefore = await page.locator('body').evaluate((element) => getComputedStyle(element).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => { document.documentElement.dataset.bsTheme = 'dark'; });
    const figure = page.locator('.pts-study-example .mastery-public-question-diagram');
    await figure.locator('details').evaluate((element) => { element.open = true; });
    const paints = await figure.evaluate((element) => {
      const svg = element.querySelector('svg');
      const canvas = [...svg.querySelectorAll('rect')].find((node) =>
        Number(node.getAttribute('width')) === svg.viewBox.baseVal.width &&
        Number(node.getAttribute('height')) === svg.viewBox.baseVal.height);
      const nodes = [...svg.querySelectorAll('rect, polygon, path')].filter((node) =>
        `${node.getAttribute('fill')} ${node.getAttribute('style')}`.includes('--mastery-diagram-fill'));
      return {
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        surface: getComputedStyle(element).backgroundColor,
        svgBackground: getComputedStyle(svg).backgroundColor,
        canvasFill: canvas ? getComputedStyle(canvas).fill : null,
        nodeFills: nodes.map((node) => getComputedStyle(node).fill),
        labels: [...svg.querySelectorAll('text')].map((node) => ({ text: node.textContent, fill: getComputedStyle(node).fill })),
        supportingText: [...element.querySelectorAll('figcaption p, summary, a')].map((node) => ({ text: node.textContent, color: getComputedStyle(node).color })),
      };
    });
    assert.equal(computedColor(paints.surface).alpha, 1, 'Dark component provides an opaque surface independently of the page');
    assert.equal(computedColor(paints.svgBackground).alpha, 0, 'Embedded SVG background stays transparent');
    assert(paints.canvasFill, 'Generated study SVG has a full-size canvas rectangle');
    assert.equal(computedColor(paints.canvasFill).alpha, 0, 'Generated SVG canvas reveals the component surface');
    assert(paints.nodeFills.length > 0, 'Exercise actual generated opaque diagram nodes');
    assert(paints.nodeFills.every((fill) => computedColor(fill).alpha === 1), 'Diagram nodes remain opaque');
    assert(paints.labels.length > 0, 'Exercise rendered diagram labels');
    const labelContrasts = paints.labels.map((label) => ({
      text: label.text,
      surface: contrastRatio(label.fill, paints.surface),
      nodes: paints.nodeFills.map((fill) => contrastRatio(label.fill, fill)),
    }));
    assert(labelContrasts.every((item) => item.surface >= 4.5 && item.nodes.every((ratio) => ratio >= 4.5)),
      'Every diagram label meets 4.5:1 against both the component surface and opaque nodes');
    assert(paints.supportingText.every((item) => contrastRatio(item.color, paints.surface) >= 4.5),
      'Caption, expanded description, summary and links contrast with the component surface');
    assert.equal(paints.bodyBackground, bodyBackgroundBefore, 'The component repair preserves the surrounding page background');
    await noOverflow(page, '320px dark diagram component');
    await screenshot(page, '320-dark-worked-example');
    return { paints, labelContrasts, minimumTextContrast: 4.5, pageThemeUnchanged: true };
  }));

  for (const width of [1280, 390]) await check(`Practice app link at ${width}px`, () => usePage(width, async (page) => {
    await ready(page, '/');
    const footerLink = page.locator('footer a[href="/app/"]');
    assert.match(await footerLink.innerText(), appPreview ? /^Open web app$/ : /^Practice app status$/);
    if (appPreview) {
      const headerLink = page.locator('.pts-header__practice[href="/app/"]');
      assert(await headerLink.isVisible(), 'Header app link is visible');
      assert.equal(await headerLink.innerText(), 'Start practicing');
      await activate(headerLink);
      await page.waitForURL('**/app/');
      await ready(page, '/');
    }
    await activate(footerLink);
    await page.waitForURL('**/app/');
    if (appPreview) {
      assert.equal(await page.locator('base').getAttribute('href'), '/app/');
      assert.equal(await page.locator('script[src="flutter_bootstrap.js"]').count(), 1);
      await screenshot(page, `${width}-app-entry`);
    } else {
      const content = await page.locator('main').innerText();
      assert.match(content, /Your nursing entrance practice Library/i);
      assert.equal(await page.locator('main a[href="/exams/"]').count(), 1);
      assert.equal(await page.locator('main a[href="/getting-started/"]').count(), 1);
      const nativeEntry = page.locator(
        'meta[name="apple-itunes-app"], [data-ios-exam], a[data-ios-destination], ' +
        'a[href^="https://open.pathtoscrubs.com/"], a[href^="ca.tokenizer.mastery.scrubs:"]');
      assert.equal(await nativeEntry.count(), 0,
        'The Library holding page has no exam-specific Smart App Banner or native link');
      assert.equal(await page.locator('main form, main input[type="email"], main input[type="password"]').count(), 0, 'The holding page collects no account or purchase details');
      assert.equal(await page.getByRole('button', { name: /buy|purchase|checkout|subscribe|start trial/i }).count(), 0, 'No active checkout button');
      assert.equal(await page.getByRole('link', { name: /buy now|purchase|checkout|subscribe|start trial/i }).count(), 0, 'No active checkout link');
    }
    return { width, appPreview, keyboard: true };
  }));

  await check('Missing pages use the authored recovery response', () => usePage(1280, async (page) => {
    const missingPath = '/qa-this-page-does-not-exist/';
    const response = await fetch(new URL(missingPath, baseURL));
    assert.equal(response.status, 404, 'An unknown route must return HTTP 404');
    const html = await response.text();
    const missing = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      return { robots: doc.querySelector('meta[name="robots"]')?.content ?? '', heading: doc.querySelector('h1')?.textContent ?? '', home: !!doc.querySelector('main a[href="/"]') };
    }, html);
    assert.match(missing.robots, /\bnoindex\b/i, 'The 404 page is marked noindex');
    assert(missing.heading.trim() && missing.home, 'The 404 response contains the authored recovery page');
    return { missingPageStatus: response.status, robots: missing.robots };
  }));

  await check('Mobile pages support 200% text resize', () => usePage(390, async (page) => {
    for (const [name, route] of routes) {
      await ready(page, route);
      const sizes = await page.evaluate(() => {
        const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        const body = Number.parseFloat(getComputedStyle(document.body).fontSize);
        document.documentElement.style.fontSize = `${root * 2}px`;
        document.body.style.fontSize = `${body * 2}px`;
        return { root, after: Number.parseFloat(getComputedStyle(document.documentElement).fontSize) };
      });
      assert(sizes.after >= sizes.root * 1.99, 'Root font size doubled');
      await noOverflow(page, `390px 200% text ${route}`);
      for (const table of await page.locator('.table-responsive').all()) {
        if (await table.evaluate((element) => element.scrollWidth > element.clientWidth + 2)) {
          await page.waitForFunction((element) => element.tabIndex === 0, await table.elementHandle());
          await table.focus(); await table.press('ArrowRight');
          await page.waitForFunction((element) => element.scrollLeft > 0, await table.elementHandle());
          await table.evaluate((element) => element.scrollTo({ left: 0, behavior: 'instant' }));
        }
      }
      if (route === '/getting-started/') await math(page);
      if (['home', 'getting-started', 'teas'].includes(name)) await screenshot(page, `390-text-200-${name}`);
    }
    return { viewport: 390, textScale: 2, routes: routes.length };
  }));

  await check('No-JavaScript navigation, checklist and content remain usable', () => usePage(390, async (page) => {
    await ready(page, '/');
    const nav = page.locator('#primary-navigation');
    assert(await nav.isVisible(), 'Navigation stays visible without JavaScript');
    const links = nav.locator('a');
    assert(await links.count() > 0);
    for (const link of await links.all()) assert(await link.isVisible(), 'All navigation links remain visible without JavaScript');
    const faq = page.locator('.pts-faq details').first();
    await activate(faq.locator('summary'));
    assert(await faq.evaluate((node) => node.open), 'Native FAQ does not require JavaScript');
    await noOverflow(page, 'No-JavaScript home');
    await screenshot(page, '390-no-javascript-home');
    await ready(page, '/getting-started/');
    const boxes = page.locator('[data-checklist] input[type="checkbox"]');
    assert.equal(await boxes.count(), 5);
    for (const box of await boxes.all()) assert(await box.isVisible(), 'Checklist remains readable without JavaScript');
    await boxes.first().focus(); await boxes.first().press('Space'); assert(await boxes.first().isChecked());
    await noOverflow(page, 'No-JavaScript checklist');
    await screenshot(page, '390-no-javascript-checklist');
    return { visibleNavigation: true, nativeFAQ: true, usableChecklist: true };
  }, { javaScriptEnabled: false }));

  if (appPreview && analyticsLoader) await check('Campaign attribution from study pages to the matching app quiz', () => usePage(390, async (page) => {
    const catalog = JSON.parse(await readFile(new URL('../data/social_share.json', import.meta.url), 'utf8'));
    const expected = { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'scrubs_qa', gclid: 'fixture-id' };
    const params = new URLSearchParams({ ...expected, attemptId: 'private', email: 'private', answer: 'private',
      landing_exam_id: 'incorrect', landing_page: 'private', utm_term: 'private@example.org' });
    const results = [];
    for (const { examId, route } of Object.values(catalog.exams)) {
      const sample = route + 'free-practice-exam/';
      if (!await stat(path.join(build, sample, 'index.html')).catch(() => null)) continue;
      await ready(page, route + 'cheat-sheet/?' + params + '#private');
      for (const destination of [route, sample, '/app/']) {
        const source = new URL(page.url()).pathname;
        const config = await page.evaluate(() => window.dataLayer.map(entry => [...entry]));
        const commands = config.filter(([event]) => event === 'config');
        assert.equal(commands.length, 1);
        const [, id, settings] = commands[0];
        assert.equal(id, new URL(analyticsLoader).searchParams.get('id'));
        const tracked = new URL(settings.page_location);
        assert.equal(tracked.origin, 'https://pathtoscrubs.com');
        assert.equal(tracked.pathname, source);
        assert.equal(tracked.hash, '');
        assert.deepEqual(Object.fromEntries(tracked.searchParams), expected);
        assert(!settings.page_referrer.includes('private'));
        assert.equal(settings.allow_google_signals, false);
        assert.equal(settings.allow_ad_personalization_signals, false);
        assert.deepEqual(config.find(([event]) => event === 'consent')[2], {
          analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
        });
        // A local #fragment keeps the current address without leaving the page.
        const links = await page.locator('a[href]:not([href^="#"])').evaluateAll(items => items.map(item => item.href));
        for (const link of links) {
          const url = new URL(link);
          if (url.origin === baseURL && url.pathname === '/app/' && !url.hash) {
            assert.equal(url.searchParams.get('landing_exam_id'), examId);
            assert.equal(url.searchParams.get('landing_page'), source);
          }
          assert(!url.search.includes('private') && !url.search.includes('incorrect'), 'Private query propagated to ' + url.pathname);
          if (url.origin !== baseURL || url.pathname.endsWith('.pdf')) assert(!url.search.includes('scrubs_qa'));
        }
        const target = links.map(h => new URL(h)).find(url => url.origin === baseURL && url.pathname === destination &&
          (destination === '/app/'
            ? ['#/quiz-setup/' + examId, '#/topic-selection/' + examId].includes(url.hash)
            : !url.hash));
        assert(target, source + ' must link to ' + destination);
        assert.deepEqual(Object.fromEntries(target.searchParams), destination === '/app/'
          ? { ...expected, landing_app_family: 'scrubs', landing_exam_id: examId, landing_page: sample } : expected);
        await page.goto(target.href, { waitUntil: 'load' });
        assert.equal(page.url(), target.href);
      }
      results.push({ examId, source: sample, route: new URL(page.url()).hash });
    }
    assert(results.length > 0);
    return { results, analyticsStubbed: true, flutterBootstrapPaused: true };
  }));

  await check('Every internal link and fragment resolves', () => usePage(1280, async (page) => {
    const paths = [...localLinks].sort();
    assert(paths.includes('/exams/') && paths.includes('/getting-started/') && paths.includes('/app/'));
    const checkedPages = new Map();
    for (const href of paths) {
      const url = new URL(href, baseURL);
      assert.equal(url.origin, baseURL);
      const resource = `${url.origin}${url.pathname}${url.search}`;
      if (!checkedPages.has(resource)) {
        const response = await fetch(resource); assert(response.ok, `Broken internal link: ${href} (${response.status})`);
        checkedPages.set(resource, response.headers.get('content-type') ?? '');
      }
      // Flutter fragment routes are checked in the running app, not as HTML IDs.
      if (url.hash && !(url.pathname === '/app/' && url.hash.startsWith('#/')) && checkedPages.get(resource).includes('text/html')) {
        await ready(page, `${url.pathname}${url.search}`);
        const id = decodeURIComponent(url.hash.slice(1));
        assert(await page.evaluate((value) => !!document.getElementById(value) || [...document.getElementsByName(value)].some((node) => node.tagName === 'A'), id), `Missing fragment: ${href}`);
      }
    }
    return { links: paths, pages: checkedPages.size };
  }));

  await check('Assets stay local with no browser or network errors', async () => {
    if (options.math === 'required') {
      assert([...fonts].some((url) => /katex/i.test(url)), 'Rendered equations load local KaTeX fonts');
    }
    assert([...fonts].every((url) => new URL(url).origin === baseURL));
    assert.equal(report.externalRequests.length, 0, 'Unexpected external asset requests');
    assert.equal(report.errors.length, 0, 'Console or JavaScript errors');
    assert.equal(report.failedRequests.length, 0, 'Failed resource requests');
    if (analyticsLoader) assert(report.stubbedAnalyticsRequests > 0, 'Expected the configured website Analytics loader');
    assert.equal(report.httpFailures.length, 0, 'HTTP resource failures');
    return { localFontFiles: fonts.size, externalRequests: 0, browserErrors: 0,
      optionalRatingUnavailableResponses: report.stubbedRatingRequests };
  });
} catch (error) {
  report.checks.push({ name: 'Browser verification setup', status: 'fail', error: error.message });
} finally {
  for (const context of contexts) {
    try { await closeContext(context); } catch (error) { report.errors.push({ type: 'cleanup', message: error.message }); }
  }
  if (browser) {
    try { await browser.close(); report.cleanup.browserClosed = !browser.isConnected(); }
    catch (error) { report.errors.push({ type: 'cleanup', message: error.message }); }
  }
  if (server.listening) { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); }
  report.cleanup.serverClosed = !server.listening;
  report.status = report.checks.every((item) => item.status === 'pass') && report.errors.length === 0
    && report.cleanup.browserClosed && report.cleanup.serverClosed ? 'pass' : 'fail';
  await writeFile(path.join(output, 'browser-review.json'), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`Browser review: ${report.status.toUpperCase()} (${path.join(output, 'browser-review.json')})\n`);
  process.exitCode = report.status === 'pass' ? 0 : 1;
}
