#!/usr/bin/env node
// Read-only live readback of an exact local Hugo build. Never follows off-site URLs.
import assert from 'node:assert/strict';
import { readFile, realpath, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { websiteAnalyticsLoader } from './website-analytics.mjs';

const args = process.argv.slice(2), options = {};
for (let i = 0; i < args.length; i += 2) {
  assert(['--base', '--build', '--output'].includes(args[i]) && args[i + 1] && !args[i + 1].startsWith('--'),
    'Usage: node scripts/check-live.mjs --base https://pathtoscrubs.com --build PATH --output PATH');
  options[args[i].slice(2)] = args[i + 1];
}
assert(options.base && options.build && options.output, 'All three arguments are required.');
const base = new URL(options.base);
assert(base.protocol === 'https:' && !base.username && !base.password && base.pathname === '/' && !base.search && !base.hash,
  'Use an HTTPS origin without credentials, path, query or fragment.');
const build = await realpath(path.resolve(options.build)), output = path.resolve(options.output);
const analyticsLoader = websiteAnalyticsLoader(await readFile(path.join(build, 'index.html'), 'utf8'));
await mkdir(output, { recursive: true });
const report = { checkedAt: new Date().toISOString(), base: base.origin, checks: [], errors: [], status: 'pending' };
const assets = new Set(), visited = new Set();
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const decode = (text) => text
  .replace(/&#x([0-9a-f]+);/gi, (_, value) => String.fromCodePoint(Number.parseInt(value, 16)))
  .replace(/&#([0-9]+);/g, (_, value) => String.fromCodePoint(Number.parseInt(value, 10)))
  .replaceAll('&apos;', "'").replaceAll('&rsquo;', '’').replaceAll('&amp;', '&');
const plainText = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([^\s=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
    .map((match) => [match[1].toLowerCase(), decode(match[2] ?? match[3] ?? match[4] ?? '')]));
}
function asset(reference, context) {
  if (/^data:/i.test(reference)) return;
  const url = new URL(decode(reference), new URL(context, base));
  assert(url.origin === base.origin && url.protocol === 'https:', `Off-site asset refused: ${url.href}`);
  url.hash = ''; assets.add(url.pathname + url.search);
  assert(assets.size <= 256, 'Unexpected asset count exceeds this bounded site readback.');
}
function collectHtml(text, route) {
  for (const match of text.matchAll(/<(?:script|link|img|a)\b[^>]*>/gi)) {
    const tag = match[0], a = attributes(tag);
    if (/^<script/i.test(tag) && a.src && a.src !== analyticsLoader) asset(a.src, route);
    if (/^<link/i.test(tag) && /^(?:stylesheet|icon|apple-touch-icon|manifest)$/.test(a.rel) && a.href) asset(a.href, route);
    if (/^<img/i.test(tag) && a.src) asset(a.src, route);
    if (/^<a/i.test(tag) && /question-diagram-[a-f0-9]{64}\.svg(?:[?#]|$)/.test(a.href ?? '')) asset(a.href, route);
  }
}
async function fileFor(route) {
  const url = new URL(route, base);
  let relative = decodeURIComponent(url.pathname).replace(/^\//, '');
  if (!relative || relative.endsWith('/')) relative += 'index.html';
  const filename = await realpath(path.resolve(build, relative));
  assert(filename.startsWith(build + path.sep), `Build path escapes its directory: ${route}`);
  return readFile(filename);
}
async function request(route, expectedStatus = 200) {
  const url = new URL(route, base);
  assert(url.origin === base.origin, 'Off-site request refused.');
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'Cache-Control': 'no-cache' } });
  assert.equal(response.status, expectedStatus, `${route}: HTTP ${response.status}, expected ${expectedStatus}`);
  return { response, bytes: Buffer.from(await response.arrayBuffer()) };
}
async function check(name, action) {
  try { report.checks.push({ name, status: 'pass', ...await action() }); }
  catch (error) { report.checks.push({ name, status: 'fail', error: error.message }); report.errors.push({ name, message: error.message }); }
}
function mimeFor(route) {
  const ext = path.extname(new URL(route, base).pathname);
  return { '.css': ['text/css'], '.js': ['text/javascript', 'application/javascript'], '.svg': ['image/svg+xml'],
    '.woff2': ['font/woff2'], '.woff': ['font/woff', 'application/font-woff'], '.ttf': ['font/ttf', 'application/x-font-ttf'],
    '.xml': ['application/xml', 'text/xml'], '.txt': ['text/plain'], '.png': ['image/png'],
    '.json': ['application/json', 'application/manifest+json'], '.webmanifest': ['application/manifest+json', 'application/json'],
    '.ico': ['image/x-icon', 'image/vnd.microsoft.icon'], '.webp': ['image/webp'], '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'] }[ext] ?? ['text/html'];
}
async function compare(route, { expectedStatus = 200, source = route } = {}) {
  const authored = await fileFor(source), { response, bytes } = await request(route, expectedStatus);
  const mime = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  assert(mimeFor(source).includes(mime), `${route}: unexpected MIME ${mime}`);
  const expectedHash = hash(authored), actualHash = hash(bytes);
  assert.equal(actualHash, expectedHash, `${route}: live bytes differ from the supplied build`);
  return { path: route, httpStatus: response.status, mime, sha256: actualHash, bytes: bytes.length, text: bytes.toString('utf8') };
}
try {
  const appPreview = (await fileFor('/app/')).toString('utf8').includes('<base href="/app/">');
  if (appPreview) for (const route of ['/app/flutter_bootstrap.js', '/app/main.dart.js']) asset(route, '/app/');
  const pages = ['/', '/exams/', '/exams/ati-teas-7/', '/exams/hesi-a2/', '/exams/nln-nex/', '/getting-started/', '/about/', '/privacy/', '/app/'];
  await Promise.all(pages.map((route) => check(`Page ${route}`, async () => {
    const authored = (await fileFor(route)).toString('utf8'); collectHtml(authored, route);
    const result = await compare(route), { text, ...summary } = result;
    const expectedAnalyticsLoader = route === '/app/' ? null : analyticsLoader;
    assert.equal(websiteAnalyticsLoader(text), expectedAnalyticsLoader, `${route}: website Analytics loader mismatch`);
    const canonical = [...text.matchAll(/<link\b[^>]*>/gi)].map((match) => attributes(match[0])).find((a) => a.rel === 'canonical');
    if (!appPreview || route !== '/app/' || canonical) {
      assert.equal(canonical?.href, new URL(route, base).href, `${route}: incorrect canonical URL`);
    }
    assert(!/\bdata-flutter-handoff\b/.test(text), 'Exam-specific links require a published bank.');
    if (route === '/') {
      assert(text.includes(appPreview ? 'Open web app' : 'Practice app status'), 'Expected app link is missing.');
    }
    if (route === '/getting-started/') {
      assert(/data-checklist(?:\s|>|=)/.test(text), 'Expected school-requirements checklist is missing.');
      assert(/75.*minutes/.test(plainText(text)), 'Expected worked conversion is missing.');
    }
    if (route === '/app/' && !appPreview) {
      const copy = plainText(text);
      assert(/practice app and question banks aren['’]t available yet/i.test(copy), 'The app holding page must state that practice is unavailable.');
      assert(/nothing to purchase today/i.test(copy), 'The app holding page must preserve its no-purchase message.');
      assert(!/<form\b/i.test(text), 'The holding page must not collect account or payment details.');
    }
    return { ...summary, canonical: canonical?.href ?? null, analyticsLoader: expectedAnalyticsLoader };
  })));
  await Promise.all(['/robots.txt', '/sitemap.xml'].map((route) => check(`Discovery ${route}`, async () => {
    const { text, ...summary } = await compare(route); return summary;
  })));
  while ([...assets].some((route) => !visited.has(route))) {
    const batch = [...assets].filter((route) => !visited.has(route)).slice(0, 6);
    await Promise.all(batch.map((route) => check(`Asset ${route}`, async () => {
      visited.add(route);
      const { text, ...summary } = await compare(route);
      if (summary.mime === 'text/css') for (const match of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) asset(match[1].trim(), route);
      return summary;
    })));
  }
  await check('Required local math and diagrams', async () => {
    const paths = [...assets];
    assert.equal(paths.filter((p) => /question-diagram-[a-f0-9]{64}\.svg$/.test(p)).length, 1, 'Expected the one reviewed study-diagram original.');
    assert(paths.some((p) => /katex.*\.js$/.test(p)) && paths.some((p) => /katex.*\.css$/.test(p)), 'KaTeX scripts and styles are required.');
    assert(paths.some((p) => /\.woff2$/.test(p)), 'Expected locally referenced math fonts.');
    assert(paths.includes('/images/next-chapter.svg'), 'Expected the original homepage illustration.');
    return { assetCount: paths.length, diagramCount: 1, heroIllustration: '/images/next-chapter.svg' };
  });
  await check('Missing path returns authored 404', async () => {
    const { text, ...summary } = await compare('/__path-to-scrubs-live-check-missing__/', { expectedStatus: 404, source: '/404.html' });
    assert.equal(websiteAnalyticsLoader(text), null, 'The missing-page response must not load Analytics.');
    assert(/noindex/.test(text), 'Missing-page response must be noindex.'); return summary;
  });
  await check('HTTP redirects to HTTPS preserving path and query', async () => {
    const url = new URL('/getting-started/?qa=transport&return=%2Fapp%2F', base); url.protocol = 'http:';
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    assert([301, 308].includes(response.status), `Expected permanent HTTPS redirect, received ${response.status}`);
    const location = new URL(response.headers.get('location'), url); url.protocol = 'https:';
    assert.equal(location.href, url.href, 'HTTPS redirect changed the host, path or query.');
    await response.body?.cancel(); return { path: url.pathname + url.search, httpStatus: response.status, location: location.href };
  });
} catch (error) { report.errors.push({ name: 'Setup', message: error.message }); }
finally {
  report.status = report.errors.length === 0 && report.checks.length > 0 ? 'pass' : 'fail';
  await writeFile(path.join(output, 'live-review.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.status.toUpperCase()}: ${report.checks.filter((c) => c.status === 'pass').length}/${report.checks.length} checks. Receipt: ${path.join(output, 'live-review.json')}`);
  if (report.errors.length) console.error(report.errors);
  process.exitCode = report.status === 'pass' ? 0 : 1;
}
