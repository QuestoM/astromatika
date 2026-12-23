import { cp, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';

// Pages holds the original recordings. The source commit is available even
// while a new recording is waiting for the Pages deployment to finish.
const pages = 'https://questom.github.io/astromatika/';
const academy = 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net/';
// Keep body tours and maths question prompts with the application. The older guide library
// stays on Pages, which is close to its published site size limit.
export const academyGuide = name => /^(?:body-tour|five-ask|five-step|five-small|five-try)-[a-z0-9-]+\.[a-f0-9]{16}\.mp3$/.test(name);
const source = 'https://raw.githubusercontent.com/QuestoM/astromatika/';
const localGuide = /"src"\s*:\s*"\.\/(assets\/(?:guides\/[a-z0-9-]+\.[a-f0-9]{16}|voices\/[a-zA-Z0-9_.-]+)\.mp3)"/g;

// The games run on the account host, which serves their word recordings itself. The Pages copy
// is the doorway and the home of the narration. It is close to the size limit of a published
// site, so the recordings that only a game plays stay out of it. Pictures keep their addresses.
const gameFolders = ['english', 'dialogue'];
const playedOnTheAccountHost = (input, source) => source.endsWith('.mp3') &&
  gameFolders.some(folder => source.startsWith(join(input, folder) + sep));

// Reusing a staging directory must not publish recordings from an old build.
export async function copyAcademyAssets(input, output, onPages) {
  if (resolve(input) === resolve(output)) throw new Error('Use a separate staging directory.');
  const guides = join(input, 'guides');
  const voices = join(input, 'voices');
  for (const folder of ['guides', 'voices', ...gameFolders]) {
    await rm(join(output, folder), { recursive: true, force: true });
  }
  await cp(input, output, {
    recursive: true,
    filter: source => (onPages || source !== voices) &&
      (dirname(source) !== guides || academyGuide(basename(source)) !== onPages) &&
      !(onPages && playedOnTheAccountHost(input, source)),
  });
}

export function routeCloudGuides(registry, revision, onPages = false) {
  const sha = /^[0-9a-f]{40}$/i.test(revision || '') ? revision : undefined;
  return registry.replace(localGuide, (entry, path) => {
    const unhashed = path.startsWith('assets/voices/');
    const local = !unhashed && academyGuide(path.slice('assets/guides/'.length));
    if (onPages && !local) return entry;
    // New clips already include their content hash in the filename. Unhashed
    // clips keep their published name, so give each release a fresh cache key.
    const location = local ? (onPages ? academy : './') + path : pages + path + (unhashed && sha ? '?v=' + sha : '');
    return '"src":' + JSON.stringify(location) +
      (sha ? ',"backupSrc":' + JSON.stringify(source + sha + '/' + path) : '');
  });
}
