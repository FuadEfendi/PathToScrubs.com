import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../assets/js/math.js', import.meta.url), 'utf8');

function fixture(hash = '#worked%20example') {
  const frames = [];
  const listeners = new Map();
  const calls = [];
  let ready;
  const notes = {tagName: 'DETAILS', open: false, parentElement: null};
  const target = {parentElement: notes, scrollIntoView: (options) => calls.push(options)};
  const window = {
    location: {hash},
    renderMathInElement() {},
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); },
  };
  const document = {
    body: {},
    fonts: {ready: new Promise((resolve) => { ready = resolve; })},
    addEventListener(name, fn) { if (name === 'DOMContentLoaded') this.start = fn; },
    querySelectorAll() { return []; },
    getElementById(id) { return id === 'worked example' ? target : null; },
  };
  runInNewContext(source, {window, document, requestAnimationFrame: (fn) => frames.push(fn)});
  document.start();
  return {
    window, notes, calls, listeners,
    async settle() {
      frames.splice(0).forEach((fn) => fn());
      assert.equal(calls.length, 0, 'do not jump before fonts settle');
      ready();
      await new Promise((resolve) => setImmediate(resolve));
      frames.splice(0).forEach((fn) => fn());
    },
  };
}

test('incoming math heading is revealed after fonts and layout settle', async () => {
  const f = fixture();
  await f.settle();
  assert.equal(f.notes.open, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].block, 'start');
  assert.equal(f.calls[0].behavior, 'instant');
  assert.equal(f.listeners.has('wheel'), false);
});

test('a reader action prevents a delayed jump', async () => {
  const f = fixture();
  f.listeners.get('wheel')();
  await f.settle();
  assert.equal(f.calls.length, 0);
  assert.equal(f.notes.open, false);
});

test('a newer destination takes precedence over the incoming hash', async () => {
  const f = fixture();
  f.window.location.hash = '#another-heading';
  await f.settle();
  assert.equal(f.calls.length, 0);
});

test('ordinary pages and malformed fragments remain usable', async () => {
  for (const hash of ['', '#%broken']) {
    const f = fixture(hash);
    await f.settle();
    assert.equal(f.calls.length, 0);
  }
});
