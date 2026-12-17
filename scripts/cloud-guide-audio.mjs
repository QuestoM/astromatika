// Only the Azure account site's build calls fitCloudAudio. Spelling cues are
// stored in assets/english and share timing tables, so only visit assets/voices.
import { execFile } from 'node:child_process';
import { readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { routeCloudGuides } from './cloud-library-guides.mjs';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
const run = promisify(execFile);
const byteLimit = 240_000_000;

export async function filesIn(directory) {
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
      '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '24k', '-f', 'mp3', temporary,
    ]);
    const [source, result] = await Promise.all([inspect(path), inspect(temporary)]);
    if (result.codec_name !== 'mp3' || result.channels !== 1 || result.sample_rate !== '24000' ||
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

export async function fitCloudAudio(out, revision, limit = byteLimit) {
  const registryPath = join(out, 'voice-lines.js');
  const localRegistry = await readFile(registryPath, 'utf8');
  const localRegistryBytes = Buffer.byteLength(localRegistry);
  const compatibilityFiles = new Set();
  let registry = routeCloudGuides(localRegistry, revision, compatibilityFiles);
  let registryBytes = Buffer.byteLength(registry);
  const files = await filesIn(out);
  const size = files.reduce((total, file) => total + file.bytes, 0);
  let mediaSavings = 0;
  const outputBytes = () => size - mediaSavings + registryBytes - localRegistryBytes;
  const voices = join(out, 'assets', 'voices');
  const guides = files.filter(f => dirname(f.path) === voices && f.path.endsWith('.mp3'))
    .sort((a, b) => b.bytes - a.bytes || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  // Keep compact compatibility copies at the same URLs for previously loaded
  // players. The newly published registry always points to an original.
  for (let i = 0; i < guides.length && outputBytes() >= limit; i += 4) {
    const batch = guides.slice(i, i + 4);
    const savings = await Promise.all(batch.map(compactGuide));
    savings.forEach((saved, index) => {
      if (saved > 0) {
        mediaSavings += saved;
        compatibilityFiles.add('assets/voices/' + basename(batch[index].path));
      }
    });
    // As we approach the limit, measure the exact registry growth including
    // aliases before deciding whether another batch is necessary.
    if (outputBytes() < limit || i + batch.length === guides.length) {
      registry = routeCloudGuides(localRegistry, revision, compatibilityFiles);
      registryBytes = Buffer.byteLength(registry);
    }
  }
  const bytes = outputBytes();
  if (bytes >= limit) throw new Error('Azure build is still ' + bytes + ' bytes; budget is below ' + limit + '.');
  await writeFile(registryPath, registry);
  console.log('Azure site: ' + bytes + ' bytes (' + compatibilityFiles.size + ' legacy compatibility copies; current players receive source audio).');
  return { bytes, compatibilityFiles, registry };
}
