import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { webkit } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';
import { localTls } from './account-tls-fixture.mjs';
import { fullVocabularyHistory } from './vocabulary-capacity.mjs';

function reached(promise, description) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out waiting for ' + description)), 15000);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

// Keep the old document alive after WebKit has started fetching its replacement.
// Timers still run here, but normal GET and PUT requests are no longer allowed.
const backend = await localAccountSite();
let browser, site;
try {
  site = await localTls(backend.base);
  browser = await webkit.launch();
  const page = await browser.newPage({ viewport:{width:390, height:700}, ignoreHTTPSErrors:true });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__astroLocalAccounts = true; });
  await page.goto(site.base + '/#log');
  const user = 'qa-nav-' + randomBytes(5).toString('hex');
  await page.evaluate(name => AstroAccounts.authenticate('register', name, '952487', false), user);
  await page.reload();
  await page.waitForFunction(() => AstroAccounts.readyToPlay());
  const uid = await page.evaluate(() => AstroAccounts.scope());
  const progress = site.base + '/api/academy/progress';
  async function remote(domain) {
    const response = await page.request.get(progress, {headers:{'X-Academy-User':uid, Origin:site.base}});
    assert.equal(response.status(), 200);
    return (await response.json()).records[domain]?.value;
  }

  // Hold the reply to an actual committed foreground PUT. A newer, local
  // checkpoint must survive its interrupted acknowledgment and the next reload.
  const held = Promise.withResolvers();
  const releasePut = Promise.withResolvers();
  let first = true;
  await page.route(progress + '/typing', async route => {
    if (!first) return route.continue();
    first = false;
    const stored = await route.fetch();
    assert.equal(stored.status(), 200);
    held.resolve();
    await releasePut.promise;
    // The old document may already have discarded this request.
    await route.fulfill({response:stored}).catch(error => {
      if (!/cancel|already handled|resource.*not found|missing request|interception.*(not|does not) exist/i.test(error.message)) throw error;
    });
  });
  await page.evaluate(() => {
    AstroAccounts.save('astromatika.typing.v1', {completed:1, practiced:[0]});
    AstroAccounts.sync().catch(() => {});
  });
  await reached(held.promise, 'the interrupted write to reach the server');
  assert.equal((await remote('typing')).completed, 1);
  await page.evaluate(() => AstroAccounts.save('astromatika.typing.v1', {completed:2, practiced:[0,1]}));

  const history = fullVocabularyHistory();
  const words = Object.fromEntries(Object.entries(history.words).slice(0, 800));
  assert.ok(Buffer.byteLength(JSON.stringify(words)) > 65536);
  const heldDocument = Promise.withResolvers(), releaseDocument = Promise.withResolvers();
  await page.route(site.base + '/', async route => {
    heldDocument.resolve();
    await releaseDocument.promise;
    await route.continue();
  }, {times:1});
  await page.evaluate(words => {
    addEventListener('beforeunload', () => {
      setTimeout(async () => {
        AstroAccounts.save('astromatika.vocabulary.v1', {version:1, words});
        await AstroAccounts.sync().catch(() => {});
        console.log('navigation-queue-checkpoint');
      }, 20);
    }, {once:true});
  }, words);
  const checkpoint = page.waitForEvent('console', {predicate:m => m.text() === 'navigation-queue-checkpoint'});
  const restored = page.reload();
  try {
    await Promise.all([reached(heldDocument.promise, 'the replacement document request'), checkpoint]);
  } finally {
    releasePut.resolve();
    releaseDocument.resolve();
  }
  await restored;
  await page.waitForFunction(() => AstroAccounts.readyToPlay());
  await page.evaluate(() => AstroAccounts.sync());
  assert.equal((await remote('typing')).completed, 2);
  assert.equal(Object.keys((await remote('vocabulary')).words).length, 800, 'large queue restored on the next page');

  // A 204 response is a real canceled navigation. No pageshow is dispatched
  // by the retained document, and the player need not click anything to resync.
  const cancel = site.base + '/no-new-page';
  await page.route(cancel, route => route.fulfill({status:204}), {times:1});
  const emptyResponse = page.waitForResponse(cancel);
  await page.evaluate(href => {
    addEventListener('beforeunload', () => AstroAccounts.save('astromatika.typing.v1', {completed:3, practiced:[0,1,2]}), {once:true});
    location.assign(href);
  }, cancel);
  await emptyResponse;
  await page.waitForFunction(() => AstroAccounts.status().sync === 'saved' && AstroAccounts.load('astromatika.typing.v1').completed === 3);
  assert.equal((await remote('typing')).completed, 3, 'the original page resumed its own queue automatically');
  // Headless WebKit keeps all pages visible. Replay a tab switch on the same
  // active document, and check that its real keepalive PUT reaches the store.
  const hiddenWrite = page.waitForResponse(r => r.url() === progress + '/typing' && r.request().method() === 'PUT' && r.ok());
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {configurable:true, value:'hidden'});
    Object.defineProperty(document, 'hidden', {configurable:true, value:true});
    AstroAccounts.save('astromatika.typing.v1', {completed:4, practiced:[0,1,2,3]});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await hiddenWrite;
  assert.equal((await remote('typing')).completed, 4);
  await page.evaluate(() => {
    delete document.visibilityState; delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => AstroAccounts.status().sync === 'saved');
  assert.deepEqual(errors, []);
  console.log('PASS WebKit replacement document, interrupted foreground PUT, queued GET, large durable progress, canceled navigation and background save.');
} finally {
  await browser?.close();
  await site?.close();
  await backend.close();
}
