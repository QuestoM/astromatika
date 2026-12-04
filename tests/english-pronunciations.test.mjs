import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { vocabulary } from '../vocabulary-data.js';
import { loadEnglishPronunciations, normalizeEnglishWord } from '../english-pronunciations.js';

const exec = promisify(execFile);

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

test('every indexed word contains audible speech within its own decoded interval', async t => {
  try {
    await exec('ffmpeg', ['-version']);
  } catch (error) {
    if (error.code === 'ENOENT') return t.skip('Install ffmpeg to run the pronunciation audio check');
    throw error;
  }
  const directory = new URL('../assets/english/pronunciation/', import.meta.url);
  const tracks = JSON.parse(await readFile(new URL('index.json', directory), 'utf8'));
  const sampleRate = 16000;
  // The quietest mastered word measured -37 dBFS RMS. Misaligned silence measured below -53.
  // A -45 dBFS threshold lets soft speech pass while catching those near-silent slices.
  const minimumRms = 10 ** (-45 / 20);
  async function checkNextTrack() {
    while (tracks.length) {
      const [filename, entries] = tracks.shift();
      const path = fileURLToPath(new URL(filename, directory));
      const { stdout } = await exec('ffmpeg', [
        '-nostdin', '-v', 'error', '-threads', '1', '-i', path,
        '-ar', String(sampleRate), '-ac', '1', '-f', 's16le', '-',
      ], { encoding: 'buffer', maxBuffer: 8 * 1024 * 1024 });
      for (const [word, startMs, endMs] of entries) {
        const begin = Math.round(startMs * sampleRate / 1000);
        const end = Math.round(endMs * sampleRate / 1000);
        assert.ok(begin >= 0 && end > begin && end * 2 <= stdout.length, word + ' exceeds the decoded track');
        let energy = 0;
        for (let sample = begin; sample < end; sample++) {
          const amplitude = stdout.readInt16LE(sample * 2) / 32768;
          energy += amplitude * amplitude;
        }
        const rms = Math.sqrt(energy / (end - begin));
        assert.ok(rms >= minimumRms, word + ' in ' + filename + ' measures ' + (20 * Math.log10(rms)).toFixed(1) + ' dBFS');
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, checkNextTrack));
});
