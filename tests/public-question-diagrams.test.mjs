import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const site = resolve(import.meta.dirname, '..');
const workspace = join(site, '.local-qa/tasks/scrubs-growth-website/kaplan-knat-phase1-release-draft-20261211/knat-site-release-draft-20261211-a1/renderer-tests');
const fixture = name => readFileSync(join(site, 'tests/fixtures/public-question-diagrams', `${name}.svg`), 'utf8');
const hash = svg => createHash('sha256').update(svg).digest('hex');
let sequence = 0;
function render(svgs) {
  const root = join(workspace, `case-${++sequence}`);
  mkdirSync(join(root, 'content/fixture/diagrams'), { recursive: true });
  mkdirSync(join(root, 'layouts/_default'), { recursive: true });
  cpSync(join(site, 'layouts/partials/components'), join(root, 'layouts/partials/components'), { recursive: true });
  writeFileSync(join(root, 'hugo.toml'), 'baseURL="https://example.test/"\ndisableKinds=["taxonomy","term","RSS","sitemap"]\n');
  writeFileSync(join(root, 'layouts/_default/single.html'), '<main class="pts-prose">{{ range $i, $src := .Params.diagrams }}{{ partial "components/public_question_diagram.html" (dict "Page" $ "src" $src "alt" "Fixture geometry" "instance" $i) }}{{ end }}</main>');
  const paths = svgs.map(svg => `diagrams/question-diagram-${hash(svg)}.svg`);
  paths.forEach((p,i) => writeFileSync(join(root, 'content/fixture', p), svgs[i]));
  writeFileSync(join(root, 'content/fixture/index.md'), `---\ntitle: Fixture\ndiagrams: ${JSON.stringify(paths)}\n---\n`);
  const result = spawnSync('hugo', ['--source', root, '--destination', join(root, 'public'), '--noBuildLock'], { encoding: 'utf8' });
  return { root, result, paths, html: result.status === 0 ? readFileSync(join(root, 'public/fixture/index.html'), 'utf8') : '' };
}
test.after(() => rmSync(workspace, { recursive: true, force: true }));

test('actual KNAT typed geometry themes only exact canvases, keeps regions and raw bytes, and contains branch and 16-label exhibits', () => {
  const svgs = ['knat-typed-regions', 'knat-typed-branch', 'knat-typed-many-labels'].map(fixture);
  const out = render(svgs);
  assert.equal(out.result.status, 0, out.result.stderr);
  assert.equal((out.html.match(/data-question-diagram-theme/g) || []).length, 3);
  assert.equal((out.html.match(/data-question-diagram-canvas/g) || []).length, 3);
  assert.equal((out.html.match(/mastery-public-question-diagram--contain/g) || []).length, 3);
  assert.match(out.html, /fill="#E2E8F0"/);
  assert.match(out.html, /data-diagram-native-width="356"/);
  out.paths.forEach((p,i) => assert.equal(readFileSync(join(out.root, 'public/fixture', p), 'utf8'), svgs[i]));
});

test('transparent canvas, bounded white region and inverse white labels are preserved', () => {
  const svg = fixture('knat-typed-regions').replace('<rect width="100%" height="100%" fill="#FFFFFF" stroke="none"/>', '').replace('</svg>', '<rect x="5" y="5" width="20" height="20" fill="#FFFFFF"/><text x="10" y="20" font-size="17" fill="#FFFFFF">X</text></svg>');
  const out = render([svg]);
  assert.equal(out.result.status, 0, out.result.stderr);
  assert.match(out.html, /data-question-diagram-theme/);
  assert.doesNotMatch(out.html, /data-question-diagram-canvas/);
  assert.match(out.html, /width="20" height="20" fill="#FFFFFF"/);
  assert.match(out.html, /font-size="17" fill="#FFFFFF">X/);
});

test('transforms and unspecified font geometry keep native-size full-size access', () => {
  for (const svg of [fixture('knat-typed-branch').replace('<g ', '<g transform="translate(0 0)" '), fixture('knat-typed-regions').replace('font-size="17"', '')]) {
    const out = render([svg]);
    assert.equal(out.result.status, 0, out.result.stderr);
    assert.doesNotMatch(out.html, /mastery-public-question-diagram--contain/);
    assert.match(out.html, /Open full-size diagram/);
  }
});

test('scientific white compatibility is preserved and approved local glyph IDs are namespaced per embed', () => {
  const scientific = fixture('knat-scientific');
  const glyph = '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 50 50" data-diagram-style="neutral-white-v1" data-diagram-type="SCIENTIFIC" data-scientific-contract="scientific-svg-v1" data-diagram-source-hash="' + 'a'.repeat(64) + '"><rect width="100%" height="100%" fill="#FFFFFF" stroke="none"/><defs><path id="glyph" d="M0 0L5 5"/></defs><use href="#glyph"/></svg>';
  const out = render([scientific, glyph, glyph]);
  assert.equal(out.result.status, 0, out.result.stderr);
  assert.equal((out.html.match(/data-question-diagram-canvas/g) || []).length, 0);
  assert.match(out.html, /<rect fill="#FFFFFF" height="100%" stroke="none" width="100%"/);
  assert.equal((out.html.match(/data-question-diagram-theme/g) || []).length, 0);
  const ids = [...out.html.matchAll(/id="([^"]+-glyph)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, 2);
  ids.forEach(id => assert.ok(out.html.includes(`href="#${id}"`)));
  assert.equal((out.html.match(/mastery-public-question-diagram--contain/g) || []).length, 1, 'only the compiled Vega chart contains; glyph layouts retain native size');
  for (const invalid of [glyph.replace('data-scientific-contract="scientific-svg-v1"', ''), glyph.replace('href="#glyph"', 'href="#missing"'), glyph.replace('href="#glyph"', 'href="https://example.test/glyph.svg"'), glyph.replace('data-diagram-type="SCIENTIFIC"', 'data-question-diagram-theme="true" data-diagram-type="SCIENTIFIC"')]) {
    assert.notEqual(render([invalid]).result.status, 0, 'invalid scientific references or consumer markers must fail');
  }
});

test('actual PlantUML uses the existing neutral mapping without typed containment', () => {
  const svg = fixture('knat-plantuml');
  const out = render([svg]);
  assert.equal(out.result.status, 0, out.result.stderr);
  assert.match(out.html, /var\(--mastery-diagram-stroke\)/);
  assert.doesNotMatch(out.html, /data-question-diagram-theme|mastery-public-question-diagram--contain/);
  assert.equal(readFileSync(join(out.root, 'public/fixture', out.paths[0]), 'utf8'), svg);
});


test('compiled Vega chart containment requires contract, marks class and matching intrinsic viewBox; white/raw presentation stays exact', () => {
  const svg = fixture('knat-scientific');
  const out = render([svg]);
  assert.equal(out.result.status, 0, out.result.stderr);
  assert.match(out.html, /mastery-public-question-diagram--contain/);
  assert.match(out.html, /data-diagram-native-width="283" data-diagram-minimum-font="13"/);
  assert.doesNotMatch(out.html, /data-question-diagram-(theme|canvas)/);
  assert.equal(readFileSync(join(out.root, 'public/fixture', out.paths[0]), 'utf8'), svg);
  for (const other of [svg.replace('class="marks"', 'class="other"'), svg.replace('width="283"', 'width="284"'), svg.replace('data-scientific-contract="scientific-svg-v1"', 'data-scientific-contract="unreviewed"')]) {
    const fallback = render([other]);
    assert.equal(fallback.result.status, 0, fallback.result.stderr);
    assert.doesNotMatch(fallback.html, /mastery-public-question-diagram--contain/);
    assert.doesNotMatch(fallback.html, /data-question-diagram-(theme|canvas)/);
  }
});
