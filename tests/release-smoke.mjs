// The other suites run the source tree. Players get the bundled release, so
// open every door of the academy there too: no missing file, no page error,
// no screen that stays empty or outgrows its window.
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { directory, subjects } from '../game-directory.js';
import { plainFiles } from '../scripts/release-bundle.mjs';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = await mkdtemp(join(tmpdir(), 'academy-release-'));
const doorway = await mkdtemp(join(tmpdir(), 'academy-pages-'));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.mp3':'audio/mpeg', '.woff2':'font/woff2',
  '.wasm':'application/wasm', '.webmanifest':'application/manifest+json' };
const served = new Set();
const site = (folder, served) => createServer(withSignedInAccounts(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = resolve(folder, '.' + (pathname === '/' ? '/index.html' : pathname));
  try {
    if (!file.startsWith(folder + sep)) throw new Error('outside');
    const body = await readFile(file);
    served.add(pathname.slice(1) || 'index.html');
    response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { response.writeHead(404).end(); }
}));
const server = site(out, served), pagesServer = site(doorway, new Set());
const run = promisify(execFile);
// Opens a list of addresses, three at a time, and returns what went wrong.
async function open(base, routes) {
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
  await Promise.all([1, 2, 3].map(worker));
  return failures;
}
let browser;
try {
  const { stdout:cloudLog } = await run(process.execPath, [join(root, 'scripts/build-cloud.mjs'), out], { cwd: root });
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
  const total = new Set(routes).size, failures = await open(base, routes);
  assert.deepEqual(failures, [], failures.join('\n'));

  // The list of recordings follows the first screen. A press on the listen button that comes before
  // it waits for the list, and a list that did not arrive is asked for again on the next press.
  for (const [route, wide] of [['#times', true], ['#mind', false]]) {
    const page = await newSignedInPage(browser, base, wide ? { viewport:{ width:1366, height:768 } } : { viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true });
    const notice = text => page.waitForFunction(text => document.querySelector('academy-voice .av-notice')?.textContent.includes(text), text, { timeout:20_000 });
    let arrive, lost = !wide;
    const slow = new Promise(done => { arrive = done; });
    await page.route(/voice-registry-[0-9a-f]+\.json/, async route => { if (lost) return route.abort(); await slow; await route.continue(); });
    await page.route(/\.mp3(?:\?|$)/, route => route.abort());
    await page.goto(base + route);
    await page.waitForFunction(() => document.querySelector('main')?.innerText.trim().length > 12 && !document.querySelector('main [aria-busy=true], main[aria-busy=true]'));
    const listen = page.locator('academy-voice .av-play');
    await listen.click();
    await notice('ההקלטה נטענת');
    if (lost) {
      await notice('ההקלטה לא נטענה. אפשר לנסות שוב.');
      lost = false;
    }
    const recording = page.waitForRequest(/\.mp3(?:\?|$)/, { timeout:20_000 });
    arrive();
    if (!wide) await listen.click();
    assert.match((await recording).url(), new RegExp('/guides/' + route.slice(1) + '-'), 'The screen played another recording');
    await page.close();
  }

  // A tab can outlive its release: the files it has not asked for yet are replaced under it. A step
  // inside a screen and the style sheet of a game bring the new release with one reload. On a dead
  // line the tab keeps its own message, and a kept page without its scripts offers to load again.
  const settled = page => page.waitForFunction(() => {
    const main = document.querySelector('main');
    return main?.innerText.trim().length > 12 && !main.matches('[aria-busy=true]') && !main.querySelector('.fr-loading, .st-opening, [data-retry]');
  }, null, { timeout:20_000 });
  for (const [route, file] of [['#five/balance/play/1', /\/part-five-player-/], ['#knowledge/feelings', /\/feelings-[^/]+\.css/], ['#times', 'line'], ['', /\/app-[^/]+\.js/]]) {
    const page = await newSignedInPage(browser, base, { viewport:{ width:1366, height:768 } });
    let visits = 0, gone = false;
    page.on('request', request => { if (request.isNavigationRequest()) gone = ++visits === 1 && !route; });
    await page.route(file === 'line' ? '**/*' : file, answer => !gone ? answer.fallback() : file === 'line' ? answer.abort() : answer.fulfill({ status:404 }));
    await page.goto(base);
    if (route) {
      await settled(page);
      gone = true;
      await page.evaluate(route => { location.hash = route; }, route);
    }
    if (file === 'line' || !route) {
      const again = page.locator('main [data-retry]');
      await again.waitFor({ timeout:20_000 });
      assert.equal(visits, 1, 'The page was reloaded without an answer');
      gone = false;
      await again.click();
    }
    await page.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload', null, { timeout:20_000 });
    await settled(page);
    assert.equal(visits, 2, (route || 'The start page') + ' was loaded ' + visits + ' times');
    assert.equal(new URL(page.url()).hash, route);
    await page.close();
  }

  // Nothing but the documented files may be requested by its plain name, and no source is
  // published beside the release: it would be cached for a year like a hashed file.
  const plain = new Set((await readdir(root)).filter(name => /\.(?:js|css)$/.test(name)));
  const stale = [...served].filter(name => plain.has(name) && !/^dialogue-(?:local|mic)-/.test(name));
  assert.deepEqual(stale, [], 'The release requested unversioned files');
  const sources = async folder => (await readdir(folder)).filter(name => plain.has(name) && !plainFiles.includes(name));
  assert.ok(plain.has('app.js') && plain.has('station.css'), 'The source folder was not read');
  assert.deepEqual(await sources(out), [], 'Sources were published beside the release');
  // The first rule that matches a request decides how long it is kept. Assets keep their names
  // when they change, so their rules must come before the rule for hashed files.
  const rules = config.routes.map(rule => rule.route);
  const typed = rules.indexOf('/*.{js,css,json}');
  assert.ok(typed > 0 && rules.slice(typed + 1).every(route => !route.startsWith('/assets/')), 'A rule for assets comes after the rule for hashed files');
  assert.equal(config.routes.find(rule => rule.route === '/assets/*.{json,js}')?.headers['Cache-Control'], 'no-cache');
  console.log(`The release opened ${total} screens; ${blocking.length} files (${weight} compressed bytes) before the first paint.`);
  console.log(cloudLog.trim());

  // The Pages copy is the public doorway and the home of the narration. It is built from the same
  // source with less in it and published only after a merge, so build it here: the build stops
  // when the copy outgrows a published site, and the doorway must open with what is left in it.
  const encoder = spawnSync('ffmpeg', ['-version']).status === 0;
  if (!encoder && process.env.CI) throw new Error('FFmpeg is required to check the Pages copy.');
  if (encoder) {
    const { stdout:pagesLog } = await run(process.execPath, [join(root, 'scripts/build-cloud.mjs'), doorway, '--pages'], { cwd: root });
    await new Promise(done => pagesServer.listen(0, '127.0.0.1', done));
    const pagesBase = `http://127.0.0.1:${pagesServer.address().port}/`;
    registerSignedInSite(pagesBase);
    const lobby = await open(pagesBase, ['', '#games', '#log', '#passport', '#home/arcade', 'brand.html']);
    assert.deepEqual(lobby, [], 'The Pages copy: ' + lobby.join('\n'));
    assert.deepEqual(await sources(doorway), [], 'Sources were published beside the Pages copy');
    const kept = await readdir(doorway);
    for (const name of plainFiles) assert.ok(kept.includes(name), name + ' is loaded by its address');
    console.log(pagesLog.trim());
  } else console.log('The Pages copy was not built here: FFmpeg is missing.');
} finally {
  await browser?.close();
  await Promise.all([server, pagesServer].map(server => new Promise(done => server.listening ? server.close(done) : done())));
  await Promise.all([out, doorway].map(folder => rm(folder, { recursive:true, force:true })));
}
