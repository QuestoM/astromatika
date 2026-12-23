import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { copyAcademyAssets, routeCloudGuides } from './cloud-library-guides.mjs';
import { bundleRelease, plainFiles } from './release-bundle.mjs';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const root = fileURLToPath(new URL('../', import.meta.url)),
  out = resolve(process.argv[2] || 'dist-cloud');
const pages = process.argv.includes('--pages');
await mkdir(out, { recursive: true });
// Hashed files from an earlier build must not ship with this one.
if (out !== resolve(root)) for (const name of await readdir(out))
  if (/\.(?:html|css|js|json)$/.test(name)) await rm(join(out, name));
for (const f of await readdir(root, { withFileTypes: true })) {
  if (f.isFile() && /\.(?:html|css|js|webmanifest)$/.test(f.name) && f.name !== 'brand.js')
    await cp(join(root, f.name), join(out, f.name));
}
await copyAcademyAssets(join(root, 'assets'), join(out, 'assets'), pages);
await mkdir(join(out, 'original'), { recursive:true });
await cp(join(root, 'scripts/legacy-entry.html'), join(out, 'original/AstroMatika.html'));
for (const doc of [
  'BRAND_BOOK.md',
  'BODY_MODEL_SOURCES.md',
  'LEARNING_DESIGN.md',
  'SCIENCE_DESIGN.md',
  'README.md',
  'AGENTS.md',
])
  await cp(join(root, doc), join(out, doc));
const revision = process.env.GITHUB_SHA || (await promisify(execFile)('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
if (!/^[0-9a-f]{40}$/i.test(revision)) throw new Error('Expected a full Git commit for public audio fallbacks.');
if (!pages) {
  await writeFile(
    join(out, 'staticwebapp.config.json'),
    JSON.stringify(
      {
        platform: { apiRuntime: 'node:22' },
        mimeTypes: { '.webmanifest': 'application/manifest+json' },
        globalHeaders: {
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
        },
        routes: [
          { route: '/api/academy/recovery-inbox', allowedRoles: ['authenticated'], headers: { 'Cache-Control': 'no-store, private' } },
          { route: '/api/academy/recovery-close', allowedRoles: ['authenticated'], headers: { 'Cache-Control': 'no-store, private' } },
          { route: '/api/*', headers: { 'Cache-Control': 'no-store' } },
          { route: '/', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/*.html', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/app.webmanifest', headers: { 'Cache-Control': 'no-cache' } },
          ...plainFiles.map(file => ({ route: '/' + file, headers: { 'Cache-Control': 'no-cache' } })),
          // The first rule that matches decides, so the folders come before the rule for file types.
          // A recording in the guide library carries its content hash in its name.
          { route: '/assets/guides/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
          // Data and code inside assets keep their names when they change: always ask whether they did.
          { route: '/assets/*.{json,js}', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/assets/*', headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=2592000' } },
          // What is left in the root folder is the release itself, and every file of it carries its content hash in its name.
          { route: '/*.{js,css,json}', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
        ],
      },
      null,
      2,
    ),
  );
  const { fitCloudAudio, checkSize } = await import('./cloud-guide-audio.mjs');
  await fitCloudAudio(out, revision);
  await bundleRelease(out);
  await checkSize(out);
} else {
  await rm(join(out, 'staticwebapp.config.json'), { force: true });
  const registryPath = join(out,'voice-lines.js');
  await writeFile(registryPath,routeCloudGuides(await readFile(registryPath,'utf8'), revision, true));
  await bundleRelease(out);
  const { fitPagesArtwork } = await import('./pages-artwork.mjs');
  await fitPagesArtwork(out);
}
