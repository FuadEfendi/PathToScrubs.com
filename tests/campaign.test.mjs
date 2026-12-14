import test from 'node:test';
import assert from 'node:assert/strict';
import { attributedLink, campaignFields, initializeCampaign } from '../assets/js/campaign.js';

const site = 'https://pathtoscrubs.com';
const campaign = {
  utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'Science & math', utm_content: 'ad-group',
  utm_term: 'practice test', utm_id: '1234', utm_source_platform: 'Google Ads',
  utm_creative_format: 'text', utm_marketing_tactic: 'exam lookup',
  gclid: 'test-id_1', gbraid: 'test-gb', wbraid: 'test-wb', dclid: 'test-d', gclsrc: 'aw.ds',
  gad_source: '1', gad_campaignid: '1234',
};
const page = new URL('/exams/hesi-a2/cheat-sheet/?' + new URLSearchParams({
  ...campaign, email: 'private', answer: 'private', returnTo: 'private', _gl: '1*abc*_ga*demo',
  landing_exam_id: 'wrong', landing_page: '/private', landing_app_family: 'invalid',
}), site);
const route = '#/quiz-setup/hesi-a2?mode=practice&topicId=t1';

test('website queries carry campaign fields through study links and into the original Flutter route', () => {
  const hub = new URL(attributedLink('../', page));
  const sample = new URL(attributedLink('free-practice-exam/', hub));
  assert.deepEqual(Object.fromEntries(sample.searchParams), campaign);
  const dest = new URL(attributedLink('/app/' + route, sample));
  assert.equal(dest.hash, route);
  assert.deepEqual(Object.fromEntries(dest.searchParams), {
    ...campaign, landing_exam_id: 'hesi-a2', landing_page: sample.pathname, landing_app_family: 'scrubs',
  });
  assert.equal(attributedLink(dest.href, sample), dest.href);
  assert.equal(new URL(attributedLink('/app/', page)).searchParams.has('landing_exam_id'), false);
});

test('the direct app hop alone can carry a Google linker, with exam identity from the authored route', () => {
  const url = new URL(attributedLink('/app/?utm_content=old&personal=private#/quiz-setup/nha-cpt', page));
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    ...campaign, _gl: '1*abc*_ga*demo', landing_exam_id: 'nha-cpt', landing_page: page.pathname, landing_app_family: 'scrubs',
  });
  const tags = campaignFields(page.searchParams);
  const generic = new URL(attributedLink('/app/', page, tags, 'hesi-a2'));
  assert.equal(generic.hash, '');
  assert.equal(generic.searchParams.get('landing_exam_id'), 'hesi-a2');
  const explicit = new URL(attributedLink('/app/#/quiz-setup/nha-cpt', page, tags, 'hesi-a2'));
  assert.equal(explicit.searchParams.get('landing_exam_id'), 'nha-cpt');
  assert.equal(attributedLink('/app/', new URL(site)), '/app/');
  assert.equal(new URL(attributedLink('/app/' + route, new URL(site))).searchParams.has('gclid'), false);
});

test('leave downloads, private routes, independent queries and external destinations unchanged', () => {
  for (const href of ['#review', '/privacy/', '/app/main.dart.js', '/app/#/account', '../notes.pdf',
    'mailto:help@example.org', 'javascript:void(0)', '/exams/?utm_campaign=other', '/exams/hesi-a2/cheat-sheet/#a',
    'http://pathtoscrubs.com/app/', '//pathtoscrubs.com.example.org/app/', 'https://user:pass@pathtoscrubs.com/app/',
    'https://[invalid', 'https://example.org/exams/']) {
    assert.equal(attributedLink(href, page), href);
  }
});

test('reject malformed, duplicate, oversized, private and nested parameters', () => {
  const input = new URLSearchParams({ gclid: 'bad&x', utm_term: 'me@example.org', gad_source: 'a?b',
    utm_content: 'a&answer=private', utm_campaign: '\r\n', utm_medium: 'a'.repeat(513),
    utm_source: 'one', utm_id: 'a%40example.org', _gl: 'bad#', secret: 'private' });
  input.append('utm_source', 'two');
  assert.equal(campaignFields(input).size, 0);
  assert.equal(attributedLink('/app/', new URL('/?' + input, site)), '/app/');
});

test('Analytics config and links stay independent when no measurement ID is set', () => {
  let decorate;
  const doc = { addEventListener(name, handler) { assert.equal(name, 'DOMContentLoaded'); decorate = handler; },
    querySelectorAll() { return []; } };
  initializeCampaign(doc, page, site, '');
  assert.equal(typeof decorate, 'function');
  decorate();
});
