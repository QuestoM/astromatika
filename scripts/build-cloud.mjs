import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const root = fileURLToPath(new URL('../', import.meta.url)),
  out = resolve(process.argv[2] || 'dist-cloud');
const pages = process.argv.includes('--pages');
await mkdir(out, { recursive: true });
for (const f of await readdir(root, { withFileTypes: true })) {
  if (f.isFile() && /\.(?:html|css|js)$/.test(f.name) && f.name !== 'brand.js')
    await cp(join(root, f.name), join(out, f.name));
}
const library = join(root, 'assets', 'guides');
await cp(join(root, 'assets'), join(out, 'assets'), {
  recursive: true,
  filter: source => pages || source !== library,
});
await mkdir(join(out, 'original'), { recursive:true });
await cp(join(root, 'scripts/legacy-entry.html'), join(out, 'original/AstroMatika.html'));
for (const doc of [
  'BRAND_BOOK.md',
  'LEARNING_DESIGN.md',
  'SCIENCE_DESIGN.md',
  'README.md',
  'AGENTS.md',
])
  await cp(join(root, doc), join(out, doc));
if (!pages) {
  // An existing output directory may have been used for a Pages build.
  await rm(join(out, 'assets', 'guides'), { recursive: true, force: true });
  await writeFile(
    join(out, 'staticwebapp.config.json'),
    JSON.stringify(
      {
        platform: { apiRuntime: 'node:22' },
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
          { route: '/*.html', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/voice-lines.js', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/accounts*.js', headers: { 'Cache-Control': 'no-cache' } },
        ],
      },
      null,
      2,
    ),
  );
  const { fitCloudAudio } = await import('./cloud-guide-audio.mjs');
  const revision = process.env.GITHUB_SHA || (await promisify(execFile)('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
  if (!/^[0-9a-f]{40}$/i.test(revision)) throw new Error('Expected a full Git commit for public audio fallbacks.');
  await fitCloudAudio(out, revision);
} else {
  await rm(join(out, 'staticwebapp.config.json'), { force: true });
}
