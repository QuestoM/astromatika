// Two separate browser stores against the real account handlers and an isolated in-memory table.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';

const site = await localAccountSite();
let browser;
try {
  browser = await chromium.launch();
  const name = 'comic-' + randomUUID().slice(0, 8), password = randomUUID();
  async function device(mode, username) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await context.route('**/comic-fixture.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><script>window.__astroLocalAccounts=true</script><script src="./accounts.js"></script>',
    }));
    await page.goto(site.base + '/comic-fixture.html');
    await page.evaluate(async () => { window.comics = await import('./comic-progress.js'); });
    assert.deepEqual(await page.evaluate(() => comics.visitComics()), {days:[],choices:{}});
    await page.evaluate(async ([mode, name, password]) => {
      await AstroAccounts.authenticate(mode, name, password, false);
    }, [mode, username, password]);
    await page.waitForFunction(() => AstroAccounts.canPlay());
    return { context, page };
  }

  const a = await device('register', name);
  await a.page.clock.setFixedTime(new Date('2024-06-01T11:00:00Z'));
  await a.page.evaluate(async () => {
    comics.visitComics(); comics.chooseComic('roni', 1, 1); await AstroAccounts.sync();
  });
  const b = await device('login', name);
  assert.equal(await b.page.evaluate(() => comics.comicState().choices['roni-1']), 1);
  for (const {context} of [a,b]) await context.setOffline(true);
  await a.page.clock.setFixedTime(new Date('2024-06-03T11:00:00Z'));
  await b.page.clock.setFixedTime(new Date('2024-06-05T11:00:00Z'));
  await a.page.evaluate(() => { comics.visitComics(); comics.chooseComic('roni',1,0); comics.chooseComic('lyra',2,1); });
  await b.page.evaluate(() => { comics.visitComics(); comics.chooseComic('pip',2,0); });
  for (const {context} of [a,b]) await context.setOffline(false);
  await Promise.all([a,b].map(d => d.page.evaluate(() => AstroAccounts.sync())));
  for (const d of [a,b]) await d.page.evaluate(() => AstroAccounts.sync());
  const wanted = {days:['2024-06-01','2024-06-03','2024-06-05'],choices:{'roni-1':0,'pip-2':0,'lyra-2':1}};
  const read = d => d.page.evaluate(() => comics.comicState());
  assert.deepEqual(await read(a), wanted);
  assert.deepEqual(await read(b), wanted);
  const restored = await device('login', name), sibling = await device('register', name + '-sibling');
  assert.deepEqual(await read(restored), wanted);
  assert.deepEqual(await read(sibling), {days:[],choices:{}});

  // Both offline devices reach fifty on different dates before reconnecting.
  const days = Array.from({length:52}, (_, i) => new Date(Date.UTC(2024, 6, i+1)).toISOString().slice(0,10));
  const starting = {days:days.slice(0,48), choices:wanted.choices};
  await a.page.evaluate(async state => {
    AstroAccounts.save(comics.comicKey, state);
    await AstroAccounts.sync();
  }, starting);
  await b.page.evaluate(() => AstroAccounts.sync());
  for (const d of [a,b]) await d.context.setOffline(true);
  for (const [d, visits, speaker] of [[a,[48,51],'pip'], [b,[49,50],'luma']]) {
    for (const i of visits) {
      await d.page.clock.setFixedTime(new Date(days[i] + 'T12:00:00Z'));
      await d.page.evaluate(() => comics.visitComics());
    }
    await d.page.evaluate(speaker => comics.chooseComic(speaker, 50, 1), speaker);
  }
  for (const d of [a,b]) await d.context.setOffline(false);
  await Promise.all([a,b].map(d => d.page.evaluate(() => AstroAccounts.sync())));
  for (const d of [a,b,restored]) await d.page.evaluate(() => AstroAccounts.sync());
  const complete = {days:days.slice(0,50), choices:{...wanted.choices,'pip-50':1,'luma-50':1}};
  for (const d of [a,b,restored]) {
    assert.deepEqual(await read(d), complete);
    await d.page.clock.setFixedTime(new Date('2025-01-01T12:00:00Z'));
    assert.deepEqual(await d.page.evaluate(() => comics.visitComics()), complete);
  }
  assert.deepEqual(await read(sibling), {days:[],choices:{}});
  console.log('Comic progress converges across two offline devices, caps visit history and stays isolated from a sibling.');
} finally {
  await browser?.close();
  await site.close();
}
