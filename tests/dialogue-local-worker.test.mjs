import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { loadSpeech, speechBytes, speechReady } from '../dialogue-local-cache.js';

// Read the shipped binaries as streams. These checks must never contact a
// remote repository, or depend on a browser's microphone or speech engine.
function fixture(t) {
  const wasm = new URL('../assets/vendor/whisper/local.wasm', import.meta.url);
  const files = new Map([
    [wasm.href, wasm],
    ['https://raw.githubusercontent.com/QuestoM/astromatika/main/models/whisper-tiny-q5_1.818710568da3.bin',
      new URL('../models/whisper-tiny-q5_1.818710568da3.bin', import.meta.url)],
  ]);
  const saved = new Map();
  const cache = {
    async keys() { return [...saved.keys()].map(url => ({url})); },
    async match(url) { return saved.get(url)?.(); },
    async delete(url) { return saved.delete(url); },
    async put(url, body) {
      assert.equal(body.status, 200);
      assert.equal(files.has(url), true);
      // Keep a handle to the fixture instead of another model-sized buffer.
      await body.body.cancel();
      saved.set(url, () => new Response(createReadStream(files.get(url))));
    },
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  Object.defineProperty(globalThis, 'caches', {configurable:true, value:{open: async () => cache}});
  t.after(() => original ? Object.defineProperty(globalThis, 'caches', original) : delete globalThis.caches);
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(files.has(url));
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.redirect, 'error');
    assert.equal(options.body, undefined);
    return new Response(createReadStream(files.get(url)));
  });
  return {saved, wasm:wasm.href, fetch};
}

test('first opt-in streams both verified files, then a new worker can reuse them offline', async t => {
  const {fetch} = fixture(t);
  assert.equal(await speechReady(), false);
  assert.equal(fetch.mock.callCount(), 0);
  const steps = [];
  const progress = (loaded, total) => {
    assert.equal(total, speechBytes);
    assert.ok(loaded >= (steps.at(-1) ?? 0) && loaded <= total);
    steps.push(loaded);
  };
  const first = await loadSpeech(progress);
  assert.equal(first.cached, false);
  assert.equal(first.persisted, true);
  assert.equal(first.modelBytes.length + first.wasmBinary.length, speechBytes);
  assert.equal(steps[0], 0);
  assert.ok(steps.length > 5);
  assert.equal(steps.at(-1), speechBytes);
  assert.equal(await speechReady(), true);
  const second = await loadSpeech(() => assert.fail('unexpected download'));
  assert.equal(second.cached, true);
  assert.equal(fetch.mock.callCount(), 2);
});

test('a corrupted cached binary is evicted and a truncated retry never becomes ready', async t => {
  const {saved, wasm, fetch} = fixture(t);
  saved.set(wasm, () => new Response(new Uint8Array(976481)));
  fetch.mock.mockImplementationOnce(async () => new Response(new Uint8Array(9)));
  await assert.rejects(loadSpeech(() => {}), /Truncated/);
  assert.equal(saved.has(wasm), false);
  assert.equal(await speechReady(), false);
  assert.equal(fetch.mock.callCount(), 1);
});
