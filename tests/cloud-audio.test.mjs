import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fitCloudAudio } from '../scripts/cloud-guide-audio.mjs';
import { copyAcademyAssets, routeCloudGuides } from '../scripts/cloud-library-guides.mjs';
import { fitPagesArtwork } from '../scripts/pages-artwork.mjs';

const revision = 'a'.repeat(40);
const pages = 'https://questom.github.io/astromatika/';
const pinned = 'https://raw.githubusercontent.com/QuestoM/astromatika/' + revision + '/';

for (const cue of ['body-tour-itch-0', 'five-ask-operation-weights', 'five-step-linear-1', 'five-small-start', 'five-try-empty']) {
test(cue + ' stays on the academy origin and uses the same commit fallback from either site',()=>{
  const name = 'assets/guides/' + cue + '.0123456789abcdef.mp3';
  const local = JSON.stringify({src:'./'+name});
  assert.deepEqual(JSON.parse(routeCloudGuides(local,revision)),{src:'./'+name,backupSrc:pinned+name});
  assert.deepEqual(JSON.parse(routeCloudGuides(local,revision,true)),{
    src:'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net/'+name,backupSrc:pinned+name});
  const other = JSON.stringify({src:'./assets/guides/other.0123456789abcdef.mp3'});
  assert.equal(routeCloudGuides(other,revision,true),other);
});
}

test('hashed guides and voice recordings use source audio and an immutable deployment fallback', () => {
  const guide = 'assets/guides/know-example.0123456789abcdef.mp3';
  const legacy = 'assets/voices/old-lesson.mp3';
  const local = JSON.stringify({
    localCue: { src: './assets/voices/short.mp3' },
    old: { src: './' + legacy },
    alias: { src: './' + legacy },
    new: { src: './' + guide },
  });
  const transformed = JSON.parse(routeCloudGuides(local, revision));
  assert.deepEqual(transformed.localCue, {
    src: pages + 'assets/voices/short.mp3?v=' + revision, backupSrc: pinned + 'assets/voices/short.mp3',
  });
  assert.deepEqual(transformed.old, { src: pages + legacy + '?v=' + revision, backupSrc: pinned + legacy });
  assert.deepEqual(transformed.alias, transformed.old);
  assert.deepEqual(transformed.new, { src: pages + guide, backupSrc: pinned + guide });
  const next = JSON.parse(routeCloudGuides(local, 'b'.repeat(40)));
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

test('each host gets the recordings it plays, even when staging directories are reused', async () => {
  const root = await mkdtemp(join(tmpdir(), 'academy-audio-origins-'));
  const input = join(root, 'source');
  const site = join(root, 'site');
  const output = join(site, 'assets');
  try {
    const cue = await readFile(new URL('../assets/voices/secret-two-suns.mp3', import.meta.url));
    const tour = 'guides/body-tour-itch-0.0123456789abcdef.mp3';
    const lesson = 'guides/lesson.0123456789abcdef.mp3';
    const voice = 'voices/cue.mp3';
    const spelling = 'english/pronunciation/words.mp3';
    const word = 'dialogue/frame/word.mp3';
    // Pictures and the speech engine keep their addresses on both hosts.
    const page = 'dialogue/frame/01.webp', engine = 'english/fallback/engine.wasm', cover = 'english-town/street.mp3';
    for (const path of [tour, lesson, voice, spelling, word, page, engine, cover]) {
      await mkdir(join(input, path, '..'), { recursive: true });
      await writeFile(join(input, path), cue);
    }
    await copyAcademyAssets(input, output, true);
    // The doorway leaves out what only a game on the account host plays.
    for (const file of [tour, spelling, word]) await assert.rejects(stat(join(output, file)), { code: 'ENOENT' });
    for (const file of [voice, lesson, page, engine, cover]) assert.deepEqual(await readFile(join(output, file)), cue);
    await writeFile(join(output, voice), 'outdated copy');
    await copyAcademyAssets(input, output, false);
    for (const file of ['voices', lesson]) await assert.rejects(stat(join(output, file)), { code: 'ENOENT' });
    for (const file of [tour, spelling, word, page, engine, cover]) assert.deepEqual(await readFile(join(output, file)), cue);
    // A staging folder that held the account host's copy must not carry its game recordings to Pages.
    await copyAcademyAssets(input, output, true);
    for (const file of [spelling, word]) await assert.rejects(stat(join(output, file)), { code: 'ENOENT' });
    await copyAcademyAssets(input, output, false);
    await writeFile(join(site, 'voice-lines.js'), JSON.stringify({ src: './assets/' + voice }));
    const { bytes, registry } = await fitCloudAudio(site, revision);
    assert.equal(bytes, 6 * cue.length + Buffer.byteLength(registry));
    assert.equal(JSON.parse(registry).src, pages + 'assets/' + voice + '?v=' + revision);
    await assert.rejects(fitCloudAudio(site, revision, bytes), /budget/);
    assert.deepEqual(await readFile(join(input, voice)), cue);
    await assert.rejects(copyAcademyAssets(input, input, false), /separate/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
