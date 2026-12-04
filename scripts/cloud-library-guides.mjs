// Pages carries the public guide library. During deployment a new recording
// also exists in the published source revision before Pages switches versions.
export function routeCloudGuides(registry, revision) {
  const pages = 'https://questom.github.io/astromatika/';
  const backup = /^[0-9a-f]{40}$/i.test(revision || '')
    ? 'https://raw.githubusercontent.com/QuestoM/astromatika/' + revision + '/' : null;
  return registry.replace(/"src"\s*:\s*"\.\/(assets\/guides\/[a-z0-9-]+\.[a-f0-9]{16}\.mp3)"/g, (_, path) =>
    '"src":' + JSON.stringify(pages + path) +
    (backup ? ',"backupSrc":' + JSON.stringify(backup + path) : ''));
}
