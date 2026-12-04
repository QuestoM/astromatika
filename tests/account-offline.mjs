// Exercise the browser's durable queue and the live merge path with two independent cookie jars.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';
import { checkPhysicsUnlock } from './physics-progression-play.mjs';

const fixture = await localAccountSite();
const key = 'astromatika.progress.v1';
let browser;
async function device() {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.__astroLocalAccounts = true;
  });
  const page = await context.newPage();
  await page.goto(fixture.base);
  return page;
}
function completeFlight(page, id, score, level) {
  return page.evaluate(
    ([key, id, score, level]) => {
      const prev = AstroAccounts.load(key);
      AstroAccounts.save(key, {
        ...prev,
        xp: (prev.xp || 0) + score,
        missions: (prev.missions || 0) + 1,
        completed: { ...prev.completed, [level]: true },
        awards: { ...prev.awards, [id]: { score, mode: 'practice', levelKey: level } },
      });
    },
    [key, id, score, level],
  );
}
const remember = (page, id) => page.evaluate(async id =>
  (await import('./secret-progress.js')).rememberSecret(id), id);
const discoveries = page => page.evaluate(async () =>
  [...(await import('./secret-progress.js')).loadFound()].sort());

try {
  browser = await chromium.launch();
  const a = await device(),
    b = await device();
  const credentials = ['offline-' + randomBytes(5).toString('hex'), randomBytes(8).toString('hex')];
  assert.equal(await remember(a, 'first-discovery'), true);
  assert.equal(await remember(a, 'first-discovery'), false);
  assert.equal(await a.evaluate(() => AstroAccounts.hasGuest()), true);
  await a.evaluate(([n, p]) => AstroAccounts.authenticate('register', n, p, true), credentials);
  await b.evaluate(([n, p]) => AstroAccounts.authenticate('login', n, p, false), credentials);
  assert.deepEqual(await discoveries(b), ['first-discovery']);
  await b.goto(fixture.base + '/math.html');
  assert.deepEqual(await discoveries(b), ['first-discovery']);
  await a.context().setOffline(true);
  assert.equal(await remember(a, 'offline-discovery'), true);
  await completeFlight(a, 'first', 50, '0-0');
  await a.evaluate(() => AstroAccounts.sync().catch(() => {}));
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'offline');
  assert.equal(await remember(b, 'math-discovery'), true);
  await b.goto(fixture.base + '/#typing');
  await b.waitForFunction(() => AstroAccounts.load('astromatika.station.v1').track === 'typing');
  await completeFlight(b, 'second', 70, '0-1');
  await b.evaluate(() => AstroAccounts.sync());
  await a.context().setOffline(false);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  for (const page of [a, b]) {
    await page.reload();
    await page.waitForFunction(() => AstroAccounts.status().sync === 'saved');
    const doc = await page.evaluate((key) => AstroAccounts.load(key), key);
    assert.deepEqual(await discoveries(page), ['first-discovery', 'math-discovery', 'offline-discovery']);
    assert.equal(doc.xp, 120);
    assert.equal(doc.missions, 2);
    assert.deepEqual(Object.keys(doc.completed).sort(), ['0-0', '0-1']);
  }
  // A server-side rejection in an earlier game must not starve later games.
  // Hold one upload, sync an unrelated exercise, then recover the held write.
  const blocked = '**/api/academy/progress/morse';
  await a.route(blocked, (route) => route.fulfill({
    status: 413, contentType: 'application/json', body: '{"error":"progress_too_large"}',
  }));
  await a.evaluate(async () => {
    AstroAccounts.save('astromatika.morse.v1', { completed: [0] });
    AstroAccounts.save('astromatika.typing.v1', { practiced: [2] });
    await AstroAccounts.sync();
  });
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'partial');
  await b.evaluate(() => AstroAccounts.sync());
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.typing.v1').practiced), [2]);
  assert.equal(await b.evaluate(() => AstroAccounts.load('astromatika.morse.v1').completed), undefined);
  await a.unroute(blocked);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.morse.v1').completed), [0]);
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'saved');

  // A second instrument shares one physics document. Its writes and their
  // acknowledgements must not remount the experiment already open in tab one.
  await a.goto(fixture.base + '/#physics/inertia/mission');
  await a.locator('[data-sc=lesson-skip]:visible').first().click();
  await a.locator('.sc-instrument').waitFor();
  const canvas = await a.locator('canvas.sc-instrument').first().elementHandle();
  const secondTab = await a.context().newPage();
  await secondTab.goto(fixture.base + '/#physics/lever-balance/mission');
  await secondTab.locator('[data-sc=lesson-skip]:visible').first().click();
  await secondTab.locator('.sc-instrument').waitFor();
  await secondTab.evaluate(() => AstroAccounts.sync());
  await a.waitForFunction(() => AstroAccounts.load('astromatika.physics.v1').last === 'lever-balance');
  assert.ok(await canvas.evaluate(el => el.isConnected), 'Another scene interrupted the open experiment');
  await secondTab.close();
  await b.evaluate(() => AstroAccounts.sync());
  const science = await b.evaluate(() => AstroAccounts.load('astromatika.physics.v1'));
  assert.deepEqual(Object.keys(science.scenes).sort(), ['inertia', 'lever-balance']);
  assert.equal(science.last, 'lever-balance');

  await checkPhysicsUnlock(a, b, fixture.base);

  // Logout can join an upload which already passed the math domain. Delay its
  // typing PUT until another math checkpoint is queued, then confirm both writes.
  await a.goto(fixture.base);
  await a.evaluate(() => AstroAccounts.sync());
  let releaseTyping, reachedTyping;
  const entered = new Promise(resolve => { reachedTyping = resolve; });
  const resume = new Promise(resolve => { releaseTyping = resolve; });
  await a.route('**/api/academy/progress/typing', async route => {
    reachedTyping();
    await resume;
    await route.continue();
  });
  await a.evaluate(() => {
    AstroAccounts.save('astromatika.typing.v1', { practiced: [1, 2] });
    AstroAccounts.sync().catch(() => {});
  });
  await entered;
  await a.evaluate(key => {
    AstroAccounts.save(key, { ...AstroAccounts.load(key), sound: false });
    window.signingOut = AstroAccounts.leave();
  }, key);
  releaseTyping();
  await a.evaluate(() => window.signingOut);
  assert.equal(await a.evaluate(() => AstroAccounts.scope()), 'guest');
  assert.deepEqual(await discoveries(a), ['first-discovery']);
  await b.evaluate(() => AstroAccounts.sync());
  assert.equal(await b.evaluate(key => AstroAccounts.load(key).sound, key), false);
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.typing.v1').practiced), [1, 2]);
  await b.evaluate((password) => AstroAccounts.leave(password, true), credentials[1]);

  // The map and standalone math page can find the same clue before either tab
  // receives a storage event. Only one tab should award this discovery.
  const guestMath = await a.context().newPage();
  await guestMath.goto(fixture.base + '/math.html');
  await guestMath.evaluate(() => window.addEventListener('academy-progress-updated', e => {
    if (e.detail.keys.includes('astromatika.secrets.v1')) window.lastSecretScope = e.detail.scope;
  }));
  const simultaneous = await Promise.all([remember(a, 'shared'), remember(guestMath, 'shared')]);
  assert.deepEqual(simultaneous.sort(), [false, true]);
  await Promise.all([remember(a, 'map-clue'), remember(guestMath, 'math-clue')]);
  await guestMath.waitForFunction(() => window.lastSecretScope === 'guest');
  const guestIds = ['first-discovery', 'map-clue', 'math-clue', 'shared'];
  for (const page of [a, guestMath]) assert.deepEqual(await discoveries(page), guestIds);
  console.log(
    'PASS: two-device offline merge, independent upload retries, concurrent science tabs, and guest/account discoveries.',
  );
} finally {
  await browser?.close();
  await fixture.close();
}
