import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderPersonalPronunciation } from '../personal-pronunciation.js';

test('private unfamiliar words render offline into separate, bounded PCM16 speech buffers', async (t) => {
  const url = new URL('../assets/english/fallback/flite-kal-2.2.wasm', import.meta.url);
  const binary = await readFile(url);
  assert.ok(binary.length < 3_000_000);
  const request = t.mock.method(globalThis, 'fetch', async (resource) => {
    assert.equal(resource.href, url.href);
    return new Response(binary);
  });
  const wave = await renderPersonalPronunciation('Zorvinwick');
  request.mock.mockImplementation(() => {
    throw new Error('offline');
  });
  const [next, repeat] = await Promise.all(
    ['Mellifern', 'Zorvinwick'].map(renderPersonalPronunciation),
  );
  assert.deepEqual(repeat, wave);
  assert.notDeepEqual(next, wave);
  assert.equal(request.mock.callCount(), 1);
  for (const file of [wave, next]) {
    assert.ok(file instanceof ArrayBuffer);
    const header = new DataView(file);
    assert.equal(new TextDecoder().decode(file.slice(0, 4)), 'RIFF');
    assert.equal(new TextDecoder().decode(file.slice(8, 12)), 'WAVE');
    assert.equal(header.getUint16(20, true), 1);
    assert.equal(header.getUint16(22, true), 1);
    assert.equal(header.getUint32(24, true), 8000);
    assert.equal(header.getUint16(34, true), 16);
    assert.equal(header.getUint32(40, true), file.byteLength - 44);
    const signal = new Int16Array(file, 44);
    assert.ok(signal.length > 2400 && signal.some((value) => Math.abs(value) > 100));
  }
  await assert.rejects(renderPersonalPronunciation(''), RangeError);
  await assert.rejects(renderPersonalPronunciation('a'.repeat(81)), RangeError);
});
