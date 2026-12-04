import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)),
  out = resolve(process.argv[2] || 'dist-cloud');
await mkdir(out, { recursive: true });
for (const f of await readdir(root, { withFileTypes: true })) {
  if (f.isFile() && /\.(?:html|css|js)$/.test(f.name) && f.name !== 'brand.js')
    await cp(join(root, f.name), join(out, f.name));
}
await cp(join(root, 'assets'), join(out, 'assets'), { recursive: true });
await cp(join(root, 'original'), join(out, 'original'), { recursive: true });
for (const doc of [
  'BRAND_BOOK.md',
  'LEARNING_DESIGN.md',
  'SCIENCE_DESIGN.md',
  'README.md',
  'AGENTS.md',
])
  await cp(join(root, doc), join(out, doc));
if (!process.argv.includes('--pages')) {
  await writeFile(
    join(out, 'staticwebapp.config.json'),
    JSON.stringify(
      {
        platform: { apiRuntime: 'node:22' },
        globalHeaders: {
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'X-Frame-Options': 'DENY',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        },
        routes: [
          { route: '/api/*', headers: { 'Cache-Control': 'no-store' } },
          { route: '/*.html', headers: { 'Cache-Control': 'no-cache' } },
          { route: '/accounts*.js', headers: { 'Cache-Control': 'no-cache' } },
        ],
      },
      null,
      2,
    ),
  );
  const { fitCloudAudio } = await import('./cloud-guide-audio.mjs');
  await fitCloudAudio(out);
}
