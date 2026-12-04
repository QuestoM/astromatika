import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { vocabulary } from '../vocabulary-data.js';
import { loadEnglishPronunciations, normalizeEnglishWord } from '../english-pronunciations.js';

test('every dictionary card resolves to its own bounded pronunciation in a packaged audio track', async t => {
  const base = new URL('../assets/english/pronunciation/', import.meta.url);
  const index = new URL('index.json', base);
  const fetchIndex = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.href, index.href);
    return new Response(await readFile(url));
  });
  const [clips, cached] = await Promise.all([loadEnglishPronunciations(), loadEnglishPronunciations()]);
  assert.equal(clips, cached);
  assert.equal(fetchIndex.mock.callCount(), 1);
  assert.equal(Object.keys(clips).length, vocabulary.length);

  const tracks = new Map();
  for (const { en } of vocabulary) {
    const clip = clips[normalizeEnglishWord(en)];
    assert.ok(clip, en);
    assert.ok(Number.isFinite(clip.start) && Number.isFinite(clip.end) && clip.start >= 0 && clip.end > clip.start, en);
    const url = new URL(clip.src);
    const basename = url.href.slice(base.href.length);
    assert.match(basename, /^words-\d+\.mp3$/);
    assert.equal(url.href, new URL(basename, base).href);
    if (!tracks.has(basename)) tracks.set(basename, []);
    tracks.get(basename).push(clip);
  }
  const packaged = (await readdir(base)).filter(name => name.endsWith('.mp3'));
  assert.deepEqual(new Set(packaged), new Set(tracks.keys()));
  for (const [file, entries] of tracks) {
    entries.sort((a, b) => a.start - b.start);
    for (let n = 1; n < entries.length; n++)
      assert.ok(entries[n - 1].end < entries[n].start, file + ' pronunciations overlap');
  }
});
