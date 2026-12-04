// From the site root: node tests/account-mobile.mjs
// Headless browsers have no OS keyboard. Replay the observed visualViewport heights
// while retaining the layout viewport, and drive the actual dialog by touch.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { checkVocabularyAccounts } from './vocabulary-account-play.mjs';
import { localAccountSite } from './account-local-fixture.mjs';

// WebKit requires HTTPS for the real __Host- session cookie on loopback. Only
// certificate validation is bypassed; the application, cookie and API are real.
async function localTls(upstream) {
  const directory = mkdtempSync(join(tmpdir(), 'academy-keyboard-'));
  let tls;
  try {
    const file = join(directory, 'key.pem');
    const cert = execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=localhost',
        '-keyout',
        file,
      ],
      { stdio: ['ignore', 'pipe', 'ignore'] },
    );
    tls = { key: readFileSync(file), cert };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  let base;
  const server = createServer(tls, (req, res) => {
    const headers = { ...req.headers };
    if (headers.origin === base) headers.origin = upstream;
    const hop = request(upstream + req.url, { method: req.method, headers }, (reply) => {
      res.writeHead(reply.statusCode, reply.headers);
      reply.pipe(res);
    });
    hop.on('error', () => {
      res.writeHead(502).end();
    });
    req.pipe(hop);
  });
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ok);
  });
  base = 'https://127.0.0.1:' + server.address().port;
  return { base, close: () => new Promise((ok) => server.close(ok)) };
}

async function keyboardHeight(page, height) {
  await page.evaluate(async (height) => {
    const viewport = visualViewport;
    if (height === null) delete viewport.height;
    else Object.defineProperty(viewport, 'height', { configurable: true, get: () => height });
    viewport.dispatchEvent(new Event('resize'));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, height);
}

async function reachable(locator) {
  assert.ok(
    await locator.evaluate((el) => {
      const r = el.getBoundingClientRect(),
        v = visualViewport;
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= v.offsetLeft - 1 &&
        r.right <= v.offsetLeft + v.width + 1 &&
        r.top >= v.offsetTop - 1 &&
        r.bottom <= v.offsetTop + v.height + 1 &&
        el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
      );
    }),
    'The next touch target must fit the visible viewport and receive the tap.',
  );
}

async function tap(locator) {
  await reachable(locator);
  await locator.tap();
}

async function enter(page, field, value, height) {
  await tap(field);
  if (height) await keyboardHeight(page, height);
  await reachable(field);
  assert.ok(await field.evaluate((el) => el === document.activeElement));
  await page.keyboard.insertText(value);
}

async function checkSyncDuringNavigation(page, base) {
  const errors = [];
  const collect = error => errors.push(error.message);
  page.on('pageerror', collect);
  const stamp = Date.now();
  try {
    await page.evaluate(stamp => {
      const fetchNormally = window.fetch.bind(window);
      let leaving = false, hold = true;
      window.addEventListener('pagehide', () => { leaving = true; }, {once:true});
      window.addEventListener('pageshow', () => { leaving = false; });
      window.fetch = async (url, options) => {
        const path = new URL(url, location.href).pathname;
        if (leaving && path.startsWith('/api/academy/progress/') && !options?.keepalive)
          sessionStorage.setItem('qa.foreground-write-after-leaving', path);
        const response = await fetchNormally(url, options);
        if (hold && path === '/api/academy/progress') {
          hold = false;
          const parse = response.json.bind(response);
          // Model a genuine response whose continuation is queued just as WebKit leaves this page.
          response.json = async () => {
            const data = await parse();
            window.syncResponseHeld = true;
            await new Promise(resolve => window.addEventListener('pagehide', resolve, {once:true}));
            return data;
          };
        }
        return response;
      };
      AstroAccounts.save('astromatika.station.v1', {track:'math', updatedAt:stamp});
      AstroAccounts.sync().catch(() => {});
    }, stamp);
    await page.waitForFunction(() => window.syncResponseHeld);
    await page.goto(base + '/math.html');
    await page.waitForFunction(() => AstroAccounts.readyToPlay());
    const saved = await page.evaluate(async () => {
      await AstroAccounts.sync();
      const result = await fetch('/api/academy/progress', {
        headers: {'X-Academy-User': AstroAccounts.status().user.id}, cache:'no-store',
      });
      return (await result.json()).records.station?.value;
    });
    assert.equal(saved?.updatedAt, stamp, 'the pending station edit reached the server');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('qa.foreground-write-after-leaving')), null);
    // Back restores the previous document on engines that admit it to the bfcache.
    // A restored document must verify its session again and resume accepting edits.
    await Promise.all([
      page.waitForResponse(r => new URL(r.url()).pathname === '/api/academy/session' && r.ok()),
      page.goBack(),
    ]);
    await page.waitForFunction(() => AstroAccounts.readyToPlay());
    const resumed = await page.evaluate(async stamp => {
      AstroAccounts.save('astromatika.station.v1', {track:'typing', updatedAt:stamp});
      await AstroAccounts.sync();
      const res = await fetch('/api/academy/progress', { headers: {'X-Academy-User': AstroAccounts.scope()}, cache:'no-store' });
      return (await res.json()).records.station?.value;
    }, stamp + 1);
    assert.equal(resumed?.updatedAt, stamp + 1, 'sync resumes after Back, including a cached page');
    assert.deepEqual(errors, []);
  } finally {
    page.off('pageerror', collect);
  }
}

async function run(engine, base, label) {
  const browser = await engine.launch(
    engine === chromium && process.env.PLAYWRIGHT_CHANNEL
      ? { channel: process.env.PLAYWRIGHT_CHANNEL }
      : {},
  );
  try {
    const context = await browser.newContext({
      viewport: { width: 360, height: 640 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      locale: 'he-IL',
      ignoreHTTPSErrors: true,
    });
    await context.addInitScript(() => {
      window.__astroLocalAccounts = true;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const username = 'qa-touch-' + randomBytes(5).toString('hex');
    const password = randomBytes(8).toString('hex');
    const dialog = page.locator('dialog.aa-dialog[open]');
    const open = () => page.locator('academy-header .ac-account').tap();
    const action = (key) => dialog.locator('[data-aa="' + key + '"]:visible').first();
    async function submit(control, method, path, code) {
      const [response] = await Promise.all([
        page.waitForResponse(
          (r) => new URL(r.url()).pathname === '/api/academy/' + path && r.request().method() === method,
        ),
        tap(control),
      ]);
      assert.equal(response.status(), code, 'Unexpected HTTP status for ' + path);
      await keyboardHeight(page, null);
    }

    await page.goto(base);
    await dialog.locator('form[data-kind=login]').waitFor();
    await tap(action('register'));
    const register = dialog.locator('form[data-kind="register"]');
    await enter(page, register.locator('[name=username]'), username, 213);
    assert.equal(await dialog.getAttribute('data-tight'), 'true');
    await enter(page, register.locator('[name=password]'), password);
    await submit(
      register.getByRole('button', { name: 'יצירת חשבון', exact: true }),
      'POST',
      'register',
      201,
    );
    const continueGame = () => dialog.getByRole('button', { name: 'למשחק', exact: true });
    await continueGame().tap();
    await open();
    await submit(action('logout'), 'POST', 'logout', 200);

    await page.setViewportSize({ width: 640, height: 360 });
    const login = dialog.locator('form[data-kind="login"]');
    await enter(page, login.locator('[name=username]'), username, 41);
    assert.equal(await dialog.getAttribute('data-entry'), 'username');
    const advance = action('key-next');
    assert.match(await advance.innerText(), /לסיסמה/);
    await tap(advance);
    assert.equal(await dialog.getAttribute('data-entry'), 'password');
    const secret = login.locator('[name=password]');
    assert.ok(
      await secret.evaluate((el) => el === document.activeElement),
      'Next must focus the password.',
    );
    await enter(page, secret, password);
    assert.equal(await advance.innerText(), 'כניסה');
    await submit(advance, 'POST', 'login', 200);
    await continueGame().tap();
    await checkSyncDuringNavigation(page, base);

    await open();
    await tap(action('delete'));
    const deletion = dialog.locator('form[data-kind="delete"]');
    await enter(page, deletion.locator('[name=password]'), password);
    await submit(deletion.locator('button[type=submit]'), 'DELETE', 'account', 200);
    await dialog.locator('form[data-kind=login]').waitFor();
    assert.equal(await page.evaluate(() => AstroAccounts.status().user), null);
    console.log(label + ' · portrait registration, 41px landscape login and local deletion passed');
    if (engine === webkit) await checkVocabularyAccounts(browser,base,{
      viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true,
    });
  } finally {
    await browser.close();
  }
}

const fixture = await localAccountSite();
let https;
try {
  https = await localTls(fixture.base);
  for (const [engine, label] of [
    [chromium, 'Chromium'],
    [webkit, 'WebKit'],
  ])
    await run(engine, https.base, label);
} finally {
  await https?.close();
  await fixture.close();
}
