import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

test('HTTP redirects to HTTPS preserving an encoded path and query', async () => {
  const response = await worker.fetch(new Request('http://pathtoscrubs.com/exams/ati-teas-7/?return=%2Fapp%2F&sample=1'), {
    ASSETS: { fetch() { throw new Error('HTTP should redirect before asset lookup'); } },
  });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), 'https://pathtoscrubs.com/exams/ati-teas-7/?return=%2Fapp%2F&sample=1');
});

test('HTTPS delegates the original request and preserves asset or 404 responses', async () => {
  for (const status of [200, 404]) {
    const request = new Request('https://pathtoscrubs.com/a-page/');
    const expected = new Response('authored page', { status, headers: { 'content-type': 'text/html' } });
    const response = await worker.fetch(request, { ASSETS: { fetch(received) {
      assert.equal(received, request);
      return expected;
    } } });
    assert.equal(response, expected);
  }
});
