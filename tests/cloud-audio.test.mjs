import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, open, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fitCloudAudio } from '../scripts/cloud-guide-audio.mjs';
import { routeCloudGuides } from '../scripts/cloud-library-guides.mjs';

test('the account site can stream new learning clips during and after a Pages deployment', () => {
  const file = 'assets/guides/know-example.0123456789abcdef.mp3';
  const local = { existing: { src: './assets/voices/area-thinking.mp3' }, guide: { src: './' + file } };
  const sha = 'a'.repeat(40);
  const transformed = JSON.parse(routeCloudGuides(JSON.stringify(local), sha));
  assert.deepEqual(transformed.existing, local.existing);
  assert.equal(transformed.guide.src, 'https://questom.github.io/astromatika/' + file);
  assert.equal(transformed.guide.backupSrc, 'https://raw.githubusercontent.com/QuestoM/astromatika/' + sha + '/' + file);
  assert.equal(JSON.parse(routeCloudGuides(JSON.stringify(local))).guide.backupSrc, undefined);
});

const hasEncoder = ['ffmpeg', 'ffprobe'].every(tool => spawnSync(tool, ['-version']).status === 0);
test('an oversized account build compacts long guides and preserves English packs and short cues', {
  skip: !hasEncoder && 'FFmpeg is required for the Azure audio build',
}, async () => {
  const site = await mkdtemp(join(tmpdir(), 'academy-cloud-audio-'));
  try {
    const voices = join(site, 'assets', 'voices'), english = join(site, 'assets', 'english');
    await Promise.all([mkdir(voices, { recursive:true }), mkdir(english, { recursive:true })]);
    const guide = await readFile(new URL('../assets/voices/astronomy-solar-atlas-model.mp3', import.meta.url));
    const cue = await readFile(new URL('../assets/voices/area-skills.mp3', import.meta.url));
    const guides = ['a','b','c','d'].map(id => join(voices, id + '.mp3'));
    await Promise.all(guides.map(path => writeFile(path, guide)));
    await writeFile(join(voices, 'cue.mp3'), cue);
    await writeFile(join(english, 'words.mp3'), guide);
    const sparse = await open(join(site, 'site-data'), 'w');
    const size = 245_000_000 + 50_000 - guide.length * 5 - cue.length;
    try { await sparse.truncate(size); } finally { await sparse.close(); }
    await fitCloudAudio(site);
    let bytes = size + guide.length + cue.length;
    for (const path of guides) {
      const rendered = (await stat(path)).size;
      assert.ok(rendered < guide.length);
      bytes += rendered;
    }
    assert.ok(bytes < 245_000_000);
    assert.deepEqual(await readFile(join(voices, 'cue.mp3')), cue);
    assert.deepEqual(await readFile(join(english, 'words.mp3')), guide);
  } finally {
    await rm(site, { recursive: true, force: true });
  }
});
