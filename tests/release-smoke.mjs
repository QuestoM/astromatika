// The other suites run the source tree. Players get the bundled release, so
// open every door of the academy there too: no missing file, no page error,
// no screen that stays empty or outgrows its window.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { directory, subjects } from '../game-directory.js';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = await mkdtemp(join(tmpdir(), 'academy-release-'));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.mp3':'audio/mpeg', '.woff2':'font/woff2',
  '.wasm':'application/wasm', '.webmanifest':'application/manifest+json' };
const served = new Set();
const server = createServer(withSignedInAccounts(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = resolve(out, '.' + (pathname === '/' ? '/index.html' : pathname));
  try {
    if (!file.startsWith(out + sep)) throw new Error('outside');
    const body = await readFile(file);
    served.add(pathname.slice(1) || 'index.html');
    response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { response.writeHead(404).end(); }
}));
let browser;
try {
  await promisify(execFile)(process.execPath, [join(root, 'scripts/build-cloud.mjs'), out], { cwd: root });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}/`;
  registerSignedInSite(base);
  browser = await chromium.launch();

  // What the first visit downloads before it can paint a lobby.
  const index = await readFile(join(out, 'index.html'), 'utf8');
  const blocking = [...index.matchAll(/(?:<script (?!type="module"|defer)[^>]*src|rel="stylesheet" href)="\.\/([^"]+)"/g)].map(m => m[1]);
  let weight = 0;
  for (const name of blocking) weight += gzipSync(await readFile(join(out, name))).length;
  assert.ok(weight < 130_000, 'The first paint waits for ' + weight + ' compressed bytes');
  assert.ok(blocking.length <= 10, 'The first paint waits for ' + blocking.length + ' files');
  const config = JSON.parse(await readFile(join(out, 'staticwebapp.config.json'), 'utf8'));
  assert.ok(JSON.stringify(config).length < 20_000, 'Azure rejects a larger configuration');

  const games = directory(() => ({})).flatMap(subject => subject.games);
  const doors = games.map(game => game.href).filter(href => href && !href.startsWith('#arcade'));
  assert.ok(doors.length >= 28, 'Only ' + doors.length + ' games were found');
  const routes = ['', '#home/arcade', '#games', '#log', '#log/stars', '#log/atlas', '#passport', '#area/thinking',
    ...subjects.map(subject => '#home/' + subject.id), ...doors.map(href => href.replace(/^\.\//, '')),
    '#physics/inertia', '#body/oxygen', '#market/pizza', '#class-clock/dial', '#knowledge/middot/together',
    '#dialogue/en/frame/1', '#dialogue/en/express', '#comics/nitza/1', '#five/balance', '#rover/levels', 'brand.html'];
  const jobs = [...new Set(routes)], failures = [];
  const wide = { viewport:{ width:1366, height:768 } };
  const phone = { viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true };
  let opened = 0;
  async function worker() {
    for (let route; (route = jobs.shift()) !== undefined;) {
      const page = await newSignedInPage(browser, base, opened++ % 2 ? phone : wide);
      const problems = [];
      page.on('pageerror', error => problems.push(error.message));
      page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin + '/' === base && response.status() === 404 && !/favicon|\/api\//.test(url.pathname)) problems.push('missing ' + url.pathname);
      });
      try {
        await page.goto(base + route, { waitUntil:'load' });
        await page.waitForFunction(() => {
          const main = document.querySelector('main');
          return main && main.innerText.trim().length > 12 && !main.querySelector('.st-opening') && !main.matches('[aria-busy=true]');
        }, null, { timeout:20_000 });
        const extra = await page.evaluate(() => {
          const page = document.scrollingElement;
          return [page.scrollWidth - innerWidth, page.scrollHeight - innerHeight];
        });
        if (extra.some(size => size > 1)) problems.push('outgrows the window by ' + extra);
        if (await page.locator('main [data-retry]').count()) problems.push('did not load');
      } catch (error) { problems.push(error.message.split('\n')[0]); }
      if (problems.length) failures.push((route || '/') + ': ' + [...new Set(problems)].join('; '));
      await page.close();
    }
  }
  const total = jobs.length;
  await Promise.all([1, 2, 3].map(worker));
  assert.deepEqual(failures, [], failures.join('\n'));

  // Nothing but the documented files may be requested by its plain name.
  const plain = new Set((await readdir(root)).filter(name => /\.(?:js|css)$/.test(name)));
  const stale = [...served].filter(name => plain.has(name) && !/^dialogue-(?:local|mic)-/.test(name));
  assert.deepEqual(stale, [], 'The release requested unversioned files');
  console.log(`The release opened ${total} screens; ${blocking.length} files (${weight} compressed bytes) before the first paint.`);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
  await rm(out, { recursive:true, force:true });
}
