// Only the Azure account site's build calls this module. Spelling cues are
// stored in assets/english and share timing tables, so only visit assets/voices.
import { execFile } from 'node:child_process';
import { readdir, rename, rm, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
const run = promisify(execFile);
const byteLimit = 245_000_000;

async function filesIn(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesIn(path));
    else if (entry.isFile()) files.push({ path, bytes: (await stat(path)).size });
  }
  return files;
}

async function inspect(path) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,channels,sample_rate:format=duration',
    '-of', 'json', path,
  ]);
  const data = JSON.parse(stdout);
  return { ...data.streams[0], duration: Number(data.format.duration) };
}

async function compactGuide({ path, bytes }) {
  const temporary = path + '.compact';
  try {
    await run('ffmpeg', [
      '-nostdin', '-v', 'error', '-y', '-i', path, '-map', '0:a:0', '-map_metadata', '-1',
      '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', '-f', 'mp3', temporary,
    ]);
    const [source, result] = await Promise.all([inspect(path), inspect(temporary)]);
    if (result.codec_name !== 'mp3' || result.channels !== 1 || result.sample_rate !== '44100' ||
        !(result.duration > 0) || !Number.isFinite(source.duration) || Math.abs(source.duration - result.duration) > 0.06)
      throw new Error('Guide audio failed its codec or duration check: ' + path);
    const saved = bytes - (await stat(temporary)).size;
    if (saved <= 0) return 0;
    await rename(temporary, path);
    return saved;
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function fitCloudAudio(out) {
  const files = await filesIn(out);
  const size = files.reduce((total, file) => total + file.bytes, 0);
  let bytes = size;
  const voices = join(out, 'assets', 'voices');
  const guides = files.filter(f => dirname(f.path) === voices && f.path.endsWith('.mp3'))
    .sort((a, b) => b.bytes - a.bytes || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  let count = 0;
  // Work down from the longest recordings. The short interaction cues and
  // remaining guides retain their source encoding once the site fits.
  for (let i = 0; i < guides.length && bytes >= byteLimit; i += 4) {
    const savings = await Promise.all(guides.slice(i, i + 4).map(compactGuide));
    for (const saved of savings) {
      bytes -= saved;
      if (saved > 0) count++;
    }
  }
  if (bytes >= byteLimit) throw new Error('Azure build is still ' + bytes + ' bytes; budget is below ' + byteLimit + '.');
  console.log('Azure site: ' + bytes + ' bytes (' + count + ' guide recordings compacted, ' + (size - bytes) + ' bytes saved).');
}
