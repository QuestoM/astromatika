import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { routeCloudGuides } from './cloud-library-guides.mjs';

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

export async function fitCloudAudio(out, revision, limit = byteLimit) {
  const registryPath = join(out, 'voice-lines.js');
  const registry = routeCloudGuides(await readFile(registryPath, 'utf8'), revision);
  await writeFile(registryPath, registry);
  return { bytes: await checkSize(out, limit), registry };
}

export async function checkSize(out, limit = byteLimit) {
  const bytes = (await filesIn(out)).reduce((total, file) => total + file.bytes, 0);
  if (bytes >= limit) throw new Error('Azure build is ' + bytes + ' bytes, over the budget of less than ' + limit + '.');
  console.log('Azure site: ' + bytes + ' bytes (original recordings).');
  return bytes;
}
