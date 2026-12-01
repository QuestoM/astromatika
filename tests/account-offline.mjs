// Exercise the browser's durable queue and the live merge path with two independent cookie jars.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';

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
try {
  browser = await chromium.launch();
  const a = await device(),
    b = await device();
  const credentials = ['offline-' + randomBytes(5).toString('hex'), randomBytes(8).toString('hex')];
  await a.evaluate(([n, p]) => AstroAccounts.authenticate('register', n, p, false), credentials);
  await b.evaluate(([n, p]) => AstroAccounts.authenticate('login', n, p, false), credentials);
  await a.context().setOffline(true);
  await completeFlight(a, 'first', 50, '0-0');
  await a.evaluate(() => AstroAccounts.sync().catch(() => {}));
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'offline');
  await completeFlight(b, 'second', 70, '0-1');
  await b.evaluate(() => AstroAccounts.sync());
  await a.context().setOffline(false);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  for (const page of [a, b]) {
    await page.reload();
    await page.waitForFunction(() => AstroAccounts.status().sync === 'saved');
    const doc = await page.evaluate((key) => AstroAccounts.load(key), key);
    assert.equal(doc.xp, 120);
    assert.equal(doc.missions, 2);
    assert.deepEqual(Object.keys(doc.completed).sort(), ['0-0', '0-1']);
  }
  await a.evaluate((password) => AstroAccounts.leave(password, true), credentials[1]);
  console.log(
    'PASS: disconnected and online devices retained both awards after reconnect and reload.',
  );
} finally {
  await browser?.close();
  await fixture.close();
}
