import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fitCloudAudio } from '../scripts/cloud-guide-audio.mjs';
import { routeCloudGuides } from '../scripts/cloud-library-guides.mjs';
import { fitPagesArtwork } from '../scripts/pages-artwork.mjs';

const revision = 'a'.repeat(40);
const pages = 'https://questom.github.io/astromatika/';
const pinned = 'https://raw.githubusercontent.com/QuestoM/astromatika/' + revision + '/';

test('the long-form body tours stay on the academy origin and use the same commit fallback from either site',()=>{
  const name = 'assets/guides/body-tour-itch-0.0123456789abcdef.mp3';
  const local = JSON.stringify({src:'./'+name});
  assert.deepEqual(JSON.parse(routeCloudGuides(local,revision)),{src:'./'+name,backupSrc:pinned+name});
  assert.deepEqual(JSON.parse(routeCloudGuides(local,revision,new Set(),true)),{
    src:'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net/'+name,backupSrc:pinned+name});
  const other = JSON.stringify({src:'./assets/guides/other.0123456789abcdef.mp3'});
  assert.equal(routeCloudGuides(other,revision,new Set(),true),other);
});

test('hashed guides and compatibility recordings use source audio and an immutable deployment fallback', () => {
  const guide = 'assets/guides/know-example.0123456789abcdef.mp3';
  const legacy = 'assets/voices/old-lesson.mp3';
  const local = JSON.stringify({
    localCue: { src: './assets/voices/short.mp3' },
    old: { src: './' + legacy },
    alias: { src: './' + legacy },
    new: { src: './' + guide },
  });
  const transformed = JSON.parse(routeCloudGuides(local, revision, new Set([legacy])));
  assert.deepEqual(transformed.localCue, { src: './assets/voices/short.mp3' });
  assert.deepEqual(transformed.old, { src: pages + legacy + '?v=' + revision, backupSrc: pinned + legacy });
  assert.deepEqual(transformed.alias, transformed.old);
  assert.deepEqual(transformed.new, { src: pages + guide, backupSrc: pinned + guide });
  const next = JSON.parse(routeCloudGuides(local, 'b'.repeat(40), new Set([legacy])));
  assert.notEqual(next.old.src, transformed.old.src);
  assert.equal(next.new.src, transformed.new.src);
  assert.equal(JSON.parse(routeCloudGuides(local, 'main')).new.backupSrc, undefined);
});

test('a small Azure build includes the external guide registry in its measured size', async () => {
  const site = await mkdtemp(join(tmpdir(), 'academy-small-audio-'));
  try {
    const src = './assets/guides/lesson.0123456789abcdef.mp3';
    const registryPath = join(site, 'voice-lines.js');
    await writeFile(registryPath, JSON.stringify({lesson:{src}}));
    const result = await fitCloudAudio(site, revision);
    assert.equal(result.compatibilityFiles.size, 0);
    assert.equal(result.bytes, (await stat(registryPath)).size);
    assert.equal(JSON.parse(result.registry).lesson.backupSrc, pinned + src.slice(2));
  } finally {
    await rm(site, { recursive: true, force: true });
  }
});

const hasEncoder = ['ffmpeg', 'ffprobe'].every(tool => spawnSync(tool, ['-version']).status === 0);
test('Pages keeps daily comic URLs while preserving other game artwork and original audio', {
  skip: !hasEncoder && 'FFmpeg is required to build the Pages previews',
}, async () => {
  const out = await mkdtemp(join(tmpdir(), 'academy-pages-previews-'));
  try {
    const frames = join(out, 'assets', 'comic'), games = join(out, 'assets', 'dialogue');
    await mkdir(frames, { recursive:true });
    await mkdir(games, { recursive:true });
    const source = new URL('../assets/comic/kepler-1.webp', import.meta.url);
    const original = await readFile(source);
    const audio = await readFile(new URL('../assets/voices/secret-two-suns.mp3', import.meta.url));
    const copied = join(frames, 'kepler-1.webp');
    await writeFile(copied, original);
    await writeFile(join(games, 'panel.webp'), original);
    await writeFile(join(games, 'speech.mp3'), audio);
    const { bytes, saved } = await fitPagesArtwork(out);
    const preview = await readFile(copied);
    assert.ok(saved > 0);
    assert.equal(saved, original.length - preview.length);
    assert.equal(bytes, preview.length + original.length + audio.length);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,codec_name', '-of', 'json', copied]);
    const [stream] = JSON.parse(probe.stdout).streams;
    assert.equal(stream.codec_name, 'webp');
    assert.equal(stream.width, 384);
    assert.equal(stream.height, 227);
    assert.deepEqual(await readFile(source), original);
    assert.deepEqual(await readFile(join(games, 'panel.webp')), original);
    assert.deepEqual(await readFile(join(games, 'speech.mp3')), audio);
    assert.deepEqual(await fitPagesArtwork(out), { bytes, saved: 0 });
    await assert.rejects(fitPagesArtwork(out, bytes), /Pages build/);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('an oversized Azure site keeps old URLs playable while its published registry selects originals', {
  skip: !hasEncoder && 'FFmpeg is required to build legacy compatibility copies',
}, async () => {
  const site = await mkdtemp(join(tmpdir(), 'academy-cloud-audio-'));
  try {
    const voices = join(site, 'assets', 'voices'), english = join(site, 'assets', 'english');
    await Promise.all([mkdir(voices, { recursive:true }), mkdir(english, { recursive:true })]);
    const guide = await readFile(new URL('../assets/voices/astronomy-solar-atlas-model.mp3', import.meta.url));
    const cue = await readFile(new URL('../assets/voices/secret-two-suns.mp3', import.meta.url));
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const registry = Object.fromEntries(ids.map(id => [id, {src: './assets/voices/' + id + '.mp3'}]));
    registry.cue = {src: './assets/voices/cue.mp3'};
    registry.alias = registry.a;
    registry.guide = {src: './assets/guides/lesson.0123456789abcdef.mp3'};
    await Promise.all(ids.map(id => writeFile(join(voices, id + '.mp3'), guide)));
    await writeFile(join(voices, 'cue.mp3'), cue);
    await writeFile(join(english, 'words.mp3'), guide);
    const registryPath = join(site, 'voice-lines.js');
    await writeFile(registryPath, JSON.stringify(registry));

    const initialBytes = guide.length * 6 + cue.length + (await stat(registryPath)).size;
    const result = await fitCloudAudio(site, revision, initialBytes - 50_000);
    const published = JSON.parse(await readFile(registryPath, 'utf8'));
    assert.deepEqual(JSON.parse(result.registry), published);
    assert.deepEqual([...result.compatibilityFiles], ids.slice(0, 4).map(id => 'assets/voices/' + id + '.mp3'));
    let actualBytes = (await stat(registryPath)).size + guide.length + cue.length;
    for (const id of ids) {
      const path = 'assets/voices/' + id + '.mp3';
      const served = await readFile(join(site, path));
      actualBytes += served.length;
      if (result.compatibilityFiles.has(path)) {
        assert.ok(served.length < guide.length);
        assert.deepEqual(published[id], {src: pages + path + '?v=' + revision, backupSrc: pinned + path});
      } else {
        assert.deepEqual(served, guide);
        assert.deepEqual(published[id], registry[id]);
      }
    }
    assert.equal(result.bytes, actualBytes);
    assert.ok(result.bytes < initialBytes - 50_000);
    assert.deepEqual(published.alias, published.a);
    assert.equal(published.guide.backupSrc, pinned + 'assets/guides/lesson.0123456789abcdef.mp3');
    assert.deepEqual(published.cue, registry.cue);
    assert.deepEqual(await readFile(join(voices, 'cue.mp3')), cue);
    assert.deepEqual(await readFile(join(english, 'words.mp3')), guide);
    assert.deepEqual(await readFile(new URL('../assets/voices/astronomy-solar-atlas-model.mp3', import.meta.url)), guide);
  } finally {
    await rm(site, { recursive: true, force: true });
  }
});
