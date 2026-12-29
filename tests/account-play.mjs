// npm run test:accounts                         production handlers, isolated memory store
// npm run test:accounts -- --azurite            new disposable table on localhost:10002
// npm run test:accounts -- --base=https://HOST  same UI flow on the deployed account host
// Add --pages=https://questom.github.io/astromatika/ to test the Pages handoff.
// With --pages only, both public origins are mapped to the loopback fixture.
import { fullVocabularyHistory } from './vocabulary-capacity.mjs';
import { randomBytes, randomInt } from 'node:crypto';
import { parseArgs } from 'node:util';
import { chromium, request as requestFactory } from 'playwright';

const { values } = parseArgs({
  options: {
    base: { type: 'string' },
    pages: { type: 'string' },
    azurite: { type: 'boolean', default: false },
  },
});
const target = values.base || process.env.ACADEMY_TEST_BASE;
const pages = values.pages || process.env.ACADEMY_TEST_PAGES;
const pagesHome = 'https://questom.github.io/astromatika/';
const officialCloud = 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
const username = 'qa-ui-' + randomBytes(7).toString('hex');
const password = String(randomInt(1000000)).padStart(6, '0');
const wrongPassword = ((Number(password[0]) + 1) % 10) + password.slice(1);
const legacyKey = 'astromatika.progress.v1';
const badge = { first: 'המראה ראשונה', world: 'כוכב הסדרות', exam: 'טיסת מבחן' };
const endpoint = '/api/academy/';
class CheckFailure extends Error {}
function check(ok, reason) {
  if (!ok) throw new CheckFailure(reason);
}
let step = 'startup',
  base,
  createdId,
  deleted = false,
  interrupted = false,
  cleanupPromise;
const sanitized = (e) =>
  e instanceof CheckFailure
    ? e.message
    : e.name === 'TimeoutError'
      ? 'timed out'
      : 'unexpected ' + (e.name || 'error');
function milestone(name) {
  check(!interrupted, 'Interrupted.');
  step = name;
  console.log('Account UI · ' + name);
}
function localHost(url) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
}
function validateTarget(value) {
  const u = new URL(value);
  check(
    !u.username && !u.password && !u.search && !u.hash,
    'Use an origin without credentials, query or fragment.',
  );
  check(
    u.pathname === '/' &&
      (u.protocol === 'https:' || (u.protocol === 'http:' && localHost(u.href))),
    'Use the HTTPS account origin or a local loopback origin.',
  );
  return u.origin;
}
async function go(p, path = '/', onPages = false) {
  const dest = onPages ? new URL(path.slice(1), pagesHome) : new URL(path, base);
  await p.goto(dest.href, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof window.AstroAccounts?.open === 'function');
  check(
    await p.evaluate(
      (wantPages) => (wantPages ? AstroAccounts.onPages : AstroAccounts.onCloud),
      onPages,
    ),
    'The selected host does not serve the expected version of the account-enabled client.',
  );
}

// Local two-origin mode preserves the browser URLs, CSP, cookies, the form POST,
// history redirects and origin-specific storage. Every network request is routed
// to a loopback fixture or explicitly blocked.
async function routeTwoOrigins(context) {
  await context.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url());
    const isPages =
      u.origin === new URL(pagesHome).origin && u.pathname.startsWith('/astromatika/');
    if (!isPages && u.origin !== base) {
      await route.abort();
      return;
    }
    const pathname = isPages ? '/' + u.pathname.slice('/astromatika/'.length) : u.pathname;
    const headers = await req.allHeaders();
    delete headers.host;
    delete headers['content-length'];
    try {
      const raw = await fetch(fixture.base + pathname + u.search, {
        method: req.method(),
        headers,
        ...(req.postDataBuffer() ? { body: req.postDataBuffer() } : {}),
        redirect: 'manual',
      });
      const out = Object.fromEntries(raw.headers);
      for (const h of ['transfer-encoding', 'connection', 'keep-alive', 'content-length'])
        delete out[h];
      await route.fulfill({
        status: raw.status,
        headers: out,
        body: Buffer.from(await raw.arrayBuffer()),
      });
    } catch {
      await route.abort().catch(() => {});
    }
  });
}
async function device(browser, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 700 } : { width: 1280, height: 750 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'reduce',
    locale: 'he-IL',
  });
  if (pages && fixture) await routeTwoOrigins(context);
  if (localHost(base))
    await context.addInitScript(() => {
      window.__astroLocalAccounts = true;
    });
  const page = await context.newPage();
  page.setDefaultTimeout(target ? 18000 : 7000);
  return page;
}
async function seedLegacy(p, math, onPages = false) {
  // A save from the pre-account version: deliberately has no awards ledger or account envelope.
  await go(p, '/', onPages);
  await p.evaluate(
    ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
    [legacyKey, math],
  );
  await p.reload({ waitUntil: 'domcontentloaded' });
}
const dialog = (p) => p.locator('dialog.aa-dialog[open]');
const action = (p, id) =>
  dialog(p)
    .locator('[data-aa="' + id + '"]:visible')
    .first()
    .click();
async function openAccount(p) {
  await go(p);
  await p.waitForFunction(()=>document.querySelector('.aa-dialog[open]') || window.AstroAccounts?.readyToPlay());
  if (!await dialog(p).isVisible()) await p.locator('academy-header .ac-account').click();
  await dialog(p).waitFor();
}
async function fromPages(p, attach) {
  await go(p, '/', true);
  await dialog(p).locator('[data-aa=with-guest]').waitFor();
  check(
    (await dialog(p).locator('[type=password]').count()) === 0,
    'Credentials must only be entered on the account origin.',
  );
  const act = action(p, attach ? 'with-guest' : 'no-guest');
  if (attach) {
    const receipt = p.waitForResponse(
      (r) =>
        new URL(r.url()).origin === base &&
        new URL(r.url()).pathname === endpoint + 'handoff' &&
        r.request().method() === 'POST',
    );
    const [response] = await Promise.all([receipt, act]);
    check(response.status() === 200, 'Pages guest transfer was not accepted.');
  } else await act;
  await p.waitForURL((u) => u.origin === base);
  await dialog(p).locator('form[data-kind=login]').waitFor();
}
async function closeAccount(p) {
  await action(p, 'close');
  await p.locator('dialog.aa-dialog[open]').waitFor({ state: 'hidden' });
}
async function formSubmit(p, mode, secret, expectedStatus) {
  const f = dialog(p).locator('form[data-kind="' + mode + '"]');
  if (mode!=='delete'){
    const loginName=f.locator('[name=username]');
    if(await loginName.isEditable())await loginName.fill(username);
    else check(await loginName.inputValue()===username,'The locked reauthentication identity did not match this account.');
  }
  await f.locator('[name=password]').fill(secret);
  const route = endpoint + (mode === 'delete' ? 'account' : mode);
  const [response] = await Promise.all([
    p.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === route &&
        r.request().method() === (mode === 'delete' ? 'DELETE' : 'POST'),
    ),
    f.locator('button[type=submit]').click(),
  ]);
  check(
    response.status() === expectedStatus,
    mode + ' returned HTTP ' + response.status() + ' instead of ' + expectedStatus + '.',
  );
  return response;
}
async function signed(p) {
  await dialog(p).getByRole('button', { name: 'למשחק', exact: true }).waitFor({timeout:45000});
  await dialog(p).getByRole('button', { name: 'למשחק', exact: true }).click();
  await p.locator('dialog.aa-dialog[open]').waitFor({ state: 'hidden' });
  check(
    (await p.locator('.ac-account').getAttribute('aria-label'))?.includes(username),
    'Header did not switch to the authenticated user.',
  );
}
async function syncProfile(p) {
  await openAccount(p);
  const button = dialog(p).locator('[data-aa=sync]');
  await button.waitFor();
  await Promise.all([
    p.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === endpoint + 'progress' &&
        r.request().method() === 'GET' &&
        r.status() === 200,
    ),
    button.click(),
  ]);
  await dialog(p).locator('.aa-status').filter({ hasText: 'מסונכרנת לחשבון' }).waitFor();
  await p.waitForFunction(
    () => !document.querySelector('.aa-dialog[open]')?.hasAttribute('aria-busy'),
  );
  await closeAccount(p);
}
async function visibleMath(p, selector) {
  await p.locator(selector).first().waitFor({state:'attached'});
  const option = () => p.locator(selector + ':visible').first();
  if (await option().isVisible()) return option();
  const controls = p.locator('dialog[open] .sheet-nav:visible button');
  if ((await controls.count()) >= 2) {
    const prev = controls.first(),
      next = controls.last();
    for (let i = 0; i < 10 && (await prev.isEnabled()); i++) await prev.click();
    for (let i = 0; i < 10 && !(await option().isVisible()) && (await next.isEnabled()); i++)
      await next.click();
  }
  await option().waitFor();
  return option();
}
async function badgeState(p, expectedXp, expected, onPages = false) {
  await go(p, '/math.html', onPages);
  await p.locator('academy-header .ac-trigger').click();
  await p.locator('academy-header #badges:visible').click();
  await p.locator('dialog[open] .ap-badge').first().waitFor({ state: 'attached' });
  const xp = Number((await p.locator('#xp').innerText()).replace(/[^\d]/g, ''));
  check(xp === expectedXp, 'Math displayed ' + xp + ' XP; expected ' + expectedXp + '.');
  for (const [name, earned] of Object.entries(expected)) {
    const card = p
      .locator('dialog[open] .ap-badge')
      .filter({ has: p.getByText(badge[name], { exact: true }) });
    check((await card.count()) === 1, 'Missing rendered badge card for ' + name + '.');
    const onScreen = () =>
      card.evaluate((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return false;
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return !!hit && el.contains(hit);
      });
    if (!(await onScreen())) {
      const nav = p.locator('dialog[open] .sheet-nav:visible button');
      for (let i = 0; i < 10 && (await nav.count()) >= 2 && (await nav.first().isEnabled()); i++)
        await nav.first().click();
      for (
        let i = 0;
        i < 10 && !(await onScreen()) && (await nav.count()) >= 2 && (await nav.last().isEnabled());
        i++
      )
        await nav.last().click();
    }
    check(await onScreen(), 'Badge ' + name + ' was not visible on a reachable game sheet.');
    const classes = (await card.getAttribute('class')) || '';
    check(
      classes.split(/\s+/).includes('ap-earned') === earned,
      'Incorrect earned state on the ' + name + ' badge.',
    );
  }
}
async function finishLevel(p, level) {
  await go(p, '/math.html?world=0');
  const chapters = p.locator('[data-all-stages]');
  await chapters.waitFor();
  if (!await p.locator('[data-level="' + level + '"]').isVisible()) await chapters.click();
  await (await visibleMath(p, '[data-level="' + level + '"]')).click();
  await p.locator('.flight-dialog[open]').waitFor();
  for (let question = 0; question < 5; question++) {
    for (let choice = 0; choice < 4; choice++) {
      if (await p.locator('.flight-dialog [data-action=next]').count()) break;
      const candidate = p.locator('.flight-dialog [data-choice="' + choice + '"]:enabled');
      if (!(await candidate.count())) continue;
      await (await visibleMath(p, '.flight-dialog [data-choice="' + choice + '"]:enabled')).click();
      await (await visibleMath(p, '.flight-dialog [data-action=check]')).click();
    }
    await (await visibleMath(p, '.flight-dialog [data-action=next]')).click();
  }
  await p.locator('.flight-result-title').waitFor({ state: 'attached' });
}
async function sessionUser(p) {
  return p.evaluate(async () => {
    const r = await fetch('/api/academy/session', { cache: 'no-store' });
    if (!r.ok) throw Error('session request');
    return (await r.json()).user?.id || null;
  });
}
async function assertGuestHere(p) {
  check((await sessionUser(p)) === null, 'Server kept a signed-out session.');
  const isolated = await p.evaluate(
    (id) =>
      AstroAccounts.scope() === 'guest' &&
      !localStorage.getItem('astromatika.account.identity.v1') &&
      !Object.keys(localStorage).some((k) => k.startsWith('astromatika.profile.' + id + '.')),
    createdId,
  );
  check(isolated, 'Device retained the old identity or progress after explicit logout.');
  check(
    !(await p.locator('.ac-account').getAttribute('aria-label'))?.includes(username),
    'The signed-out header still names the test account.',
  );
}
async function assertLocked(p) {
  await dialog(p).waitFor();
  check(!await p.evaluate(()=>AstroAccounts.readyToPlay()),'A signed-out page unlocked gameplay.');
  check((await dialog(p).locator('[data-aa=close]').count())===0,'The entrance offered a guest bypass.');
}
async function signOut(p) {
  await openAccount(p);
  await action(p, 'logout');
  await dialog(p).locator('form[data-kind=login]').waitFor();
  await p.reload({waitUntil:'domcontentloaded'});
  await assertGuestHere(p);
  await assertLocked(p);
}
async function expireSession(p) {
  const status = await p.evaluate(
    async (id) =>
      (
        await fetch('/api/academy/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Academy-User': id },
          body: '{}',
        })
      ).status,
    createdId,
  );
  check(status === 200, 'Could not expire the disposable session.');
  await p.reload();
  await p.waitForFunction(() => AstroAccounts.status().sync === 'reauth');
}
async function leaveUnsentDraft(p, world) {
  await p.route('**/api/academy/progress/progress', route=>route.abort());
  await go(p, '/math.html?world=' + world);
  await (await visibleMath(p, '[data-level="0"]')).click();
  await p.locator('.flight-dialog[open]').waitFor();
  check(await p.evaluate(([key,w])=>!!AstroAccounts.load(key).drafts?.[w+'-0'],[legacyKey,world]),
    'The game did not retain the signed-in draft.');
  await expireSession(p);
  await p.unroute('**/api/academy/progress/progress');
}
// The brand book has no entrance, so its account window can open before the
// account has loaded. Only an answer of the service may say that a session ended.
async function waitsForConnection(p) {
  const waiting = () => dialog(p).locator('.aa-status').filter({ hasText: 'ההתקדמות מחכה לחיבור' });
  const again = () => dialog(p).getByRole('button', { name: 'ניסיון נוסף', exact: true });
  await p.route('**' + endpoint + '**', (route) => route.abort());
  try {
    await go(p, '/brand.html');
    await p.waitForFunction(() => AstroAccounts.status().sync === 'offline');
    await p.locator('academy-header .ac-account').click();
    await waiting().waitFor();
    check(
      !(await dialog(p).innerText()).includes('פג') &&
        (await dialog(p).locator('[data-aa=login],[data-aa=forget],form').count()) === 0,
      'The account window asked her to sign in again while the service was only out of reach.',
    );
    await again().click();
    await p.waitForFunction(
      () => !document.querySelector('.aa-dialog[open]')?.hasAttribute('aria-busy') && AstroAccounts.status().sync === 'offline',
    );
    await waiting().waitFor();
  } finally {
    await p.unroute('**' + endpoint + '**');
  }
  await again().click();
  await dialog(p).locator('[data-aa=sync]').waitFor();
  await dialog(p).locator('.aa-status').filter({ hasText: 'מסונכרנת לחשבון' }).waitFor();
  check(await p.evaluate(() => AstroAccounts.canPlay()), 'The account did not load when the service answered again.');
  await closeAccount(p);
}
async function expiredOptions(p) {
  await dialog(p).waitFor();
  await dialog(p).locator('[data-aa=forget]').waitFor();
  await action(p, 'forget');
  await dialog(p)
    .getByText(/שינויים שממתינים לסנכרון/)
    .waitFor();
  check(
    (await dialog(p).locator('[data-aa=login]').isVisible()) &&
      (await dialog(p).locator('[data-aa=discard]').isVisible()),
    'Expired-session confirmation must offer both resync and explicit local deletion.',
  );
}
async function reauthPrivacy(p, observer) {
  await leaveUnsentDraft(p, 1);
  await expiredOptions(p);
  await action(p, 'login');
  check(
    (await dialog(p).locator('[name=username]').inputValue()) === username,
    'Reauthentication lost the account identity.',
  );
  await formSubmit(p, 'login', password, 200);
  await signed(p);
  await syncProfile(p);
  await syncProfile(observer);
  check(
    await observer.evaluate((key) => !!AstroAccounts.load(key).drafts?.['1-0'], legacyKey),
    'Reauthentication did not preserve and send the pending draft.',
  );

  await leaveUnsentDraft(p, 2);
  const sibling = await p.context().newPage();
  await go(sibling);
  await sibling.waitForFunction(() => AstroAccounts.status().sync === 'reauth');
  await expiredOptions(p);
  await action(p,'login');
  check(
    await p.evaluate((key) => !!AstroAccounts.load(key).drafts?.['2-0'], legacyKey),
    'Cancelling discard lost an unsent draft.',
  );
  await p.reload();
  await expiredOptions(p);
  await p.context().setOffline(true);
  try {
    await action(p, 'discard');
    await dialog(p).locator('form[data-kind=login]').waitFor();
    await sibling.waitForFunction(() => AstroAccounts.scope() === 'guest');
  } finally {
    await p.context().setOffline(false);
  }
  await p.reload();
  await assertGuestHere(p);
  await assertGuestHere(sibling);
  await sibling.close();
  await syncProfile(observer);
  check(
    await observer.evaluate(
      (key) =>
        !!AstroAccounts.load(key).drafts?.['1-0'] && !AstroAccounts.load(key).drafts?.['2-0'],
      legacyKey,
    ),
    'Discard modified earlier cloud progress or published the pending work.',
  );
}
async function run(browser) {
  const a = await device(browser),
    b = await device(browser, true),
    c = await device(browser);
  milestone('seed a pre-account badge and verify the mandatory entrance');
  await seedLegacy(
    a,
    {
      xp: 50,
      missions: 1,
      exams: 0,
      completed: { '0-0': true },
      drafts: {},
      lastMission: null,
      dailyDate: '',
      sound: true,
    },
    !!pages,
  );
  await assertLocked(a);
  milestone('register with a generated six-digit password and adopt the existing guest save');
  const vocabulary = pages && fixture ? fullVocabularyHistory() : {version:1,lists:{}};
  vocabulary.lists.stars = {id:'stars',name:'מילים מהבית',entries:[{id:'word-star',en:'star',he:'כוכב'}],updated:1};
  await a.evaluate(value => localStorage.setItem('astromatika.vocabulary.v1',JSON.stringify(value)),vocabulary);
  if (pages && fixture) await a.evaluate(() => {
    const seed=(key,doc)=>localStorage.setItem('astromatika.'+key+'.v1',JSON.stringify(doc));
    seed('knowledge',{explored:['nat-leaf-sugar'],solved:['nat-leaf-sugar'],marks:{'nat-leaf-sugar':{at:1,on:true}},
      proofs:{'feel-silent-wave':['reflection']}});
    seed('five',{transfers:['balance/0/1'],slots:{'graph/0/free':{id:'0001800000000000-legacy-five',at:1,rev:1,draft:{settings:{x:-2,y:4}}}}});
    seed('times',{version:1,facts:{'6x7':{known:true,stamps:[],cert:[],recent:[[1700000000000,'entry-import',4]],setback:0}}});
  });
  if (pages) await fromPages(a, true);
  else await openAccount(a);
  await action(a, 'register');
  check(
    await dialog(a).locator('[name=attach]').isChecked(),
    'Registration did not offer guest adoption by default.',
  );
  const registration = await formSubmit(a, 'register', password, 201);
  const created = (await registration.json()).user;
  check(
    created?.name === username && typeof created?.id === 'string',
    'Registration receipt did not identify this test account.',
  );
  createdId = created.id;
  check(!interrupted, 'Interrupted after registration.');
  await signed(a);
  await syncProfile(a);
  await badgeState(a, 50, { first: true, world: false, exam: false });

  milestone('reject a wrong password on a clean second device');
  await openAccount(b);
  check(
    (await dialog(b).locator('[name=attach]').count()) === 0,
    'The fresh device unexpectedly had guest progress.',
  );
  await formSubmit(b, 'login', wrongPassword, 401);
  await dialog(b).locator('.aa-message').filter({ hasText: 'שגויים' }).waitFor();
  check((await sessionUser(b)) === null, 'Failed sign-in created a session.');

  milestone('sign in on the second device and recover the real badge');
  await formSubmit(b, 'login', password, 200);
  await signed(b);
  await syncProfile(b);
  check(
    (await sessionUser(b)) === createdId,
    'The second device is signed in to a different account.',
  );
  check(await b.evaluate(() => AstroAccounts.load('astromatika.vocabulary.v1').lists?.stars?.entries?.[0]?.he === 'כוכב'),
    'The guest vocabulary list did not reach the signed-in second device.');
  if (pages && fixture) check(await b.evaluate(() =>
    Object.keys(AstroAccounts.load('astromatika.vocabulary.v1').words).length === 5000),
    'The compressed Pages handoff did not restore the complete guest notebook.');
  if (pages && fixture) check(await b.evaluate(async () => {
    const {readKnowledge, completedFeelings} = await import('./knowledge-progress.js');
    const {readFive} = await import('./five-progress.js');
    const {academyStars} = await import('./academy-stars.js');
    const areas = academyStars(AstroAccounts.load).areas;
    const road = readFive();
    return readKnowledge().favorites.includes('nat-leaf-sugar') && completedFeelings().has('silent-wave') &&
      areas.find(area => area.id === 'knowledge').stars === 3 && areas.find(area => area.id === 'feelings').stars === 3 &&
      areas.find(area => area.id === 'times').stars === 1 && areas.find(area => area.id === 'five').stars === 2 && road.transfers.includes('balance/0/1') &&
      road.drafts['graph/0/free']?.settings?.x === -2;
  }), 'The guest achievements, free math instrument, or learning stars did not cross from Pages to the account host.');
  await badgeState(b, 50, { first: true, world: false, exam: false });

  milestone('complete two normal game levels and sync the earned world badge back to device one');
  await finishLevel(b, 1);
  await finishLevel(b, 2);
  await syncProfile(b);
  await badgeState(b, 150, { first: true, world: true, exam: false });
  await syncProfile(a);
  await badgeState(a, 150, { first: true, world: true, exam: false });
  const persisted = await a.evaluate(async (id) => {
    const r = await fetch('/api/academy/progress', {
      cache: 'no-store',
      headers: { 'X-Academy-User': id },
    });
    const doc = (await r.json()).records?.progress?.value;
    return (
      doc && {
        xp: doc.xp,
        missions: doc.missions,
        exams: doc.exams,
        levels: Object.keys(doc.completed || {}).sort(),
        receiptCount: Object.keys(doc.awards || {}).length,
      }
    );
  }, createdId);
  check(
    persisted?.xp === 150 &&
      persisted.missions === 3 &&
      persisted.exams === 0 &&
      persisted.receiptCount === 2 &&
      persisted.levels.join(',') === '0-0,0-1,0-2',
    'The server did not persist the legacy level plus both independently earned level receipts.',
  );

  milestone('keep a different preexisting guest outside the signed-in account');
  await seedLegacy(
    c,
    {
      xp: 30,
      missions: 1,
      exams: 1,
      completed: {},
      drafts: {},
      lastMission: null,
      dailyDate: '',
      sound: true,
    },
    !!pages,
  );
  await assertLocked(c);
  if (pages) {
    await fromPages(c, false);
    check(
      (await dialog(c).locator('[name=attach]').count()) === 0,
      'Skipping handoff still staged the other guest.',
    );

  } else await openAccount(c);
  if (!pages) check((await dialog(c).locator('[name=attach]').isVisible()) &&
    !(await dialog(c).locator('[name=attach]').isChecked()),'Unrelated legacy save was preselected.');
  await formSubmit(c, 'login', password, 200);
  await signed(c);
  await syncProfile(c);
  await badgeState(c, 150, { world: true, exam: false });
  await syncProfile(a);
  await badgeState(a, 150, { world: true, exam: false });

  milestone('say that the account waits for a connection while the service is out of reach, and load it on request');
  await waitsForConnection(a);

  milestone('sign out, reload and verify the entrance and original legacy save');
  await signOut(c);
  if (pages) {
    await go(c,'/?guest=1',true);
    await assertLocked(c);
  }
  check(await c.evaluate(k=>JSON.parse(localStorage.getItem(k))?.xp===30,legacyKey),'The preexisting guest save was altered.');
  milestone('reauthenticate pending work, then explicitly clear a separate unsynced draft offline');
  await reauthPrivacy(b, a);
  await assertLocked(b);

  milestone('delete only the newly registered QA account through the profile');
  await openAccount(a);
  await action(a, 'delete');
  const confirmation = await formSubmit(a, 'delete', password, 200);
  check((await confirmation.json()).ok === true, 'Deletion was not acknowledged.');
  deleteAcknowledged = true;
  await dialog(a).locator('.aa-message').filter({ hasText: 'נמחק' }).waitFor();
  await a.reload({waitUntil:'domcontentloaded'});
  await assertGuestHere(a);
  await assertLocked(a);
  await openAccount(b);
  await formSubmit(b, 'login', password, 401);
  await dialog(b).locator('.aa-message').filter({ hasText: 'שגויים' }).waitFor();
  check((await sessionUser(b)) === null, 'Deleted QA account authenticated again.');
  deleted = true;
}

// Only clean the random user whose creation was acknowledged in this invocation.
// No traces, request bodies, session cookies or credentials are logged.
async function cleanupCreatedAccount(browser) {
  if (!createdId || deleted) return;
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const page of browser?.contexts().flatMap((c) => c.pages()) || []) {
      if (!page.url().startsWith(base + '/')) continue;
      const removed = await page
        .evaluate(
          async ({ id, name, pw }) => {
            const session = await fetch('/api/academy/session', { cache: 'no-store' });
            const user = (await session.json()).user;
            if (user?.id !== id || user.name !== name) return false;
            const r = await fetch('/api/academy/account', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json', 'X-Academy-User': id },
              body: JSON.stringify({ password: pw }),
            });
            return r.status === 200 && (await r.json()).ok === true;
          },
          { id: createdId, name: username, pw: password },
        )
        .catch(() => false);
      if (removed) {
        deleted = true;
        return;
      }
    }
    // A crashed browser, failed asset, or lost session must not leave a public
    // account behind. Playwright's separate cookie jar never exposes its token.
    const recovery = await requestFactory.newContext({
      baseURL: fixture?.base || base,
      extraHTTPHeaders: { Origin: base },
      timeout: 12000,
    });
    try {
      const login = await recovery.post(endpoint + 'login', {
        data: { username, password },
        maxRedirects: 0,
      });
      if (login.status() === 401 && deleteAcknowledged) {
        deleted = true;
        return;
      }
      if (login.status() === 200) {
        const user = (await login.json()).user;
        if (user?.id === createdId && user.name === username) {
          const r = await recovery.delete(endpoint + 'account', {
            headers: { 'X-Academy-User': createdId },
            data: { password },
            maxRedirects: 0,
          });
          if (r.status() === 200 && (await r.json()).ok === true) {
            deleted = true;
            return;
          }
        }
      }
    } catch {
    } finally {
      await recovery.dispose();
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  throw new CheckFailure(
    'Could not verify cleanup of this run’s disposable QA account (' + username + ').',
  );
}
function cleanupOnce() {
  if (!createdId || deleted) return Promise.resolve();
  return (cleanupPromise ??= cleanupCreatedAccount(browser));
}
function interrupt() {
  interrupted = true;
  if (createdId && browser)
    cleanupOnce()
      .finally(() => browser.close())
      .catch(() => {});
}
process.once('SIGINT', interrupt);
process.once('SIGTERM', interrupt);

let deleteAcknowledged = false,
  fixture,
  browser,
  failure;
try {
  check(
    !target || !values.azurite,
    'Choose a deployed account origin or the isolated local Azure table.',
  );
  if (pages)
    check(new URL(pages).href === pagesHome, 'Use the published GitHub Pages academy URL.');
  if (target) base = validateTarget(target);
  else {
    const { localAccountSite } = await import('./account-local-fixture.mjs');
    fixture = await localAccountSite(values.azurite, pages ? officialCloud : undefined);
    base = pages ? officialCloud : fixture.base;
  }
  browser = await chromium.launch({
    headless: true,
    ...(process.env.ACADEMY_TEST_BROWSER_CHANNEL
      ? { channel: process.env.ACADEMY_TEST_BROWSER_CHANNEL }
      : {}),
  });
  await run(browser);
} catch (error) {
  if (fixture && error?.name==='TimeoutError') console.error(error.message.split('Call log:')[1]?.split('\n').slice(0,3).join('\n') || error.stack?.split('\n').slice(0,4).join('\n'));
  failure = 'Account UI failed during ' + step + ': ' + sanitized(error);
} finally {
  try {
    await cleanupOnce();
  } catch (error) {
    failure = [failure, sanitized(error)].filter(Boolean).join('\n');
  }
  process.removeListener('SIGINT', interrupt);
  process.removeListener('SIGTERM', interrupt);
  await browser?.close();
  try {
    await fixture?.close();
  } catch {
    failure = [failure, 'Could not remove the disposable local fixture.']
      .filter(Boolean)
      .join('\n');
  }
}
if (failure) {
  console.error(failure);
  process.exitCode = 1;
} else
  console.log(
    'PASS: numeric password, guest adoption, two-way real game progress, wrong password, guest isolation, waiting without a connection, sign-out/reload, expired-session recovery and local discard, and verified QA account deletion.',
  );
