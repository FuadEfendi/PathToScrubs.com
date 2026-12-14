import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const content = path => readFile(new URL('../content/' + path, import.meta.url), 'utf8');

test('Web terms cover all current and newly published banks with one non-renewing 365-day purchase', async () => {
  const terms = await content('terms/index.md');
  const web = terms.split('## Fixed-length web passes')[1].split('## App-store purchases')[0];
  assert.match(web, /US\$24\.99 once for 365 days of access/);
  assert.match(web, /every exam bank currently published.*every new exam bank published while your access is active/);
  assert.match(web, /does not automatically renew/);
  assert.doesNotMatch(web, /\b90[ -]days?\b/i);
});

test('Entrance exam pass links point to the current terms', async () => {
  for (const slug of ['ati-teas-7', 'hesi-a2', 'nln-nex']) {
    const hub = await content('exams/' + slug + '/_index.md');
    assert.match(hub, /\[See the 365-day access terms\]\(\/terms\/\)/, slug);
    assert.doesNotMatch(hub, /\b90[ -]day access\b/i, slug);
  }
});
