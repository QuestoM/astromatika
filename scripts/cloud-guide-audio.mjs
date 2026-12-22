import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { routeCloudGuides } from './cloud-library-guides.mjs';

const byteLimit = 240_000_000;

// How much a site can still grow, in words a person reads in a build log.
export const room = bytes => (bytes / 1e6).toFixed(1) + ' MB';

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
  // The release is measured again once it has been bundled. That is the size worth reporting.
  return { bytes: await checkSize(out, limit, () => {}), registry };
}

export async function checkSize(out, limit = byteLimit, report = console.log) {
  const bytes = (await filesIn(out)).reduce((total, file) => total + file.bytes, 0);
  if (bytes >= limit) throw new Error('Azure build is ' + bytes + ' bytes, over the budget of less than ' + limit + '.');
  report('Azure site: ' + bytes + ' bytes (original recordings), ' + room(limit - bytes) + ' below its limit.');
  return bytes;
}
