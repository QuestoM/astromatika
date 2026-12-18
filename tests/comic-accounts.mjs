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
    assert.deepEqual(await page.evaluate(() => comics.comicState()), {bookmarks:{},choices:{}});
    await page.evaluate(async ([mode, name, password]) => {
      await AstroAccounts.authenticate(mode, name, password, false);
    }, [mode, username, password]);
    await page.waitForFunction(() => AstroAccounts.canPlay());
    return { context, page };
  }

  const a = await device('register', name);
  const read = d => d.page.evaluate(() => comics.comicState());
  const sync = d => d.page.evaluate(() => AstroAccounts.sync());
  const empty = {choices:{},bookmarks:{}};
  assert.deepEqual(await read(a), empty);
  await a.page.evaluate(async () => {
    // Pending choices from a previous version are still accepted on sign-in.
    AstroAccounts.save(comics.comicKey, {days:['2024-06-01'], choices:{'roni-1':1}});
    await AstroAccounts.sync();
    comics.bookmarkComic('pip', 23);
    comics.chooseComic('nitza', 50, 0);
    await AstroAccounts.sync();
  });
  const b = await device('login', name);
  assert.deepEqual(await read(b), {choices:{'roni-1':1,'nitza-50':0},bookmarks:{pip:23,nitza:50},lastBook:'nitza'});
  for (const {context} of [a,b]) await context.setOffline(true);
  await a.page.evaluate(() => {
    comics.chooseComic('roni',1,0);
    comics.chooseComic('lyra',40,1);
    comics.bookmarkComic('kepler',31);
  });
  await b.page.evaluate(() => {
    comics.chooseComic('pip',30,0);
    comics.bookmarkComic('kepler',46);
  });
  for (const {context} of [a,b]) await context.setOffline(false);
  await Promise.all([a,b].map(sync));
  for (const d of [a,b]) await sync(d);
  const wanted = {
    choices:{'roni-1':0,'pip-30':0,'lyra-40':1,'nitza-50':0},
    bookmarks:{pip:30,nitza:50,roni:1,lyra:40,kepler:46},lastBook:'kepler',
  };
  assert.deepEqual(await read(a), wanted);
  assert.deepEqual(await read(b), wanted);
  const restored = await device('login', name), sibling = await device('register', name + '-sibling');
  assert.deepEqual(await read(restored), wanted);
  assert.deepEqual(await read(sibling), empty);

  // An old tab only sends the first page. Even on the correct revision it
  // cannot erase all the later pages and the six books' separate bookmarks.
  await restored.page.evaluate(async () => {
    AstroAccounts.save(comics.comicKey, {days:['2024-06-01'], choices:{'roni-1':1}});
    await AstroAccounts.sync();
  });
  const revised = {...wanted, choices:{...wanted.choices,'roni-1':1}};
  assert.deepEqual(await read(restored), revised);
  assert.deepEqual(await restored.page.evaluate(() => AstroAccounts.confirmedProgress(comics.comicKey)), revised);
  // A previous browser version would cache its incomplete document as the
  // accepted revision. The upgraded client must refresh that revision once.
  await restored.page.evaluate(() => {
    const key = 'astromatika.profile.' + AstroAccounts.scope() + '.' + comics.comicKey;
    const doc = JSON.parse(localStorage.getItem(key));
    const legacy = {days:['2024-06-01'], choices:{'roni-1':1}};
    localStorage.setItem(key, JSON.stringify({...doc, base:legacy, local:legacy}));
  });
  await sync(restored);
  assert.deepEqual(await read(restored), revised);
  await restored.page.evaluate(() => comics.bookmarkComic('kepler', 5));
  await sync(restored);
  for (const d of [a,b]) {
    await sync(d);
    assert.deepEqual(await read(d), {...revised,bookmarks:{...wanted.bookmarks,kepler:5}});
    assert.deepEqual(await d.page.evaluate(() => comics.lastComicBookmark()), {id:'kepler',page:5});
  }
  // Turning a page while the server is upgrading a pending old save must
  // preserve both the new decision and all the earlier books' bookmarks.
  const path = '**/api/academy/progress/comics';
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  await restored.page.route(path, async route => { await hold; await route.continue(); }, {times:1});
  const pending = restored.page.waitForRequest(path);
  await restored.page.evaluate(() => {
    AstroAccounts.save(comics.comicKey, {days:['2024-06-01'],choices:{'roni-1':0}});
    window.pendingSync = AstroAccounts.sync();
  });
  try {
    await pending;
    await restored.page.evaluate(() => {
      comics.chooseComic('roni', 1, 1);
      comics.bookmarkComic('lyra', 43);
    });
  } finally { release(); }
  await restored.page.evaluate(() => window.pendingSync);
  await sync(restored);
  await sync(a);
  const afterTurn = {...revised,lastBook:'lyra',bookmarks:{...wanted.bookmarks,kepler:5,lyra:43}};
  assert.deepEqual(await read(restored), afterTurn);
  assert.deepEqual(await read(a), afterTurn);
  assert.deepEqual(await read(sibling), empty);
  console.log('Comic choices and bookmarks converge across offline devices, legacy saves and new logins, isolated from a sibling.');
} finally {
  await browser?.close();
  await site.close();
}
