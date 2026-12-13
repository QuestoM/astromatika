// Pages holds the original recordings. The source commit is available even
// while a new recording is waiting for the Pages deployment to finish.
const pages = 'https://questom.github.io/astromatika/';
const source = 'https://raw.githubusercontent.com/QuestoM/astromatika/';
const localGuide = /"src"\s*:\s*"\.\/(assets\/(?:guides\/[a-z0-9-]+\.[a-f0-9]{16}|voices\/[a-zA-Z0-9_.-]+)\.mp3)"/g;

export function routeCloudGuides(registry, revision, compatibilityFiles = new Set()) {
  const sha = /^[0-9a-f]{40}$/i.test(revision || '') ? revision : undefined;
  return registry.replace(localGuide, (entry, path) => {
    const legacy = path.startsWith('assets/voices/');
    if (legacy && !compatibilityFiles.has(path)) return entry;
    // New clips already include their content hash in the filename. Legacy
    // clips keep their published name, so give each release a fresh cache key.
    const location = pages + path + (legacy && sha ? '?v=' + sha : '');
    return '"src":' + JSON.stringify(location) +
      (sha ? ',"backupSrc":' + JSON.stringify(source + sha + '/' + path) : '');
  });
}
