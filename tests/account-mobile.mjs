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
