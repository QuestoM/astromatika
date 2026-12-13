// Exercise the actual reader, its account record and the game link on a touch screen.
import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

export async function checkComics(browser, base) {
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname), 'Comic history needs a disposable local account');
  const page = await newSignedInPage(browser, base, {
    viewport:{width:375,height:667}, hasTouch:true, reducedMotion:'reduce',
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const button = id => page.locator('[data-cb="'+id+'"]');
  const stage = id => page.locator('.cb-reader[data-stage="'+id+'"]').waitFor();
  const jump = n => page.goto(base + '#comics/nitza/' + n);
  const answer = async id => { await button(id).tap(); await stage('result'); };
  const bubble = () => page.locator('.cb-bubble').innerText();
  try {
    // Change the calendar without replacing native timers. WebKit suspends
    // animation frames while a replacement page loads. A simulated rAF
    // spuriously wakes the outgoing document's canceled-navigation handler.
    await page.addInitScript(() => {
      Date.now = () => Date.parse(sessionStorage.getItem('comicFixtureDate') || '2024-06-01T20:59:59Z');
    });
    const visitAt = date => page.evaluate(value => sessionStorage.setItem('comicFixtureDate',value), date);
    await page.goto(base + '#comics');
    const books = page.locator('.cb-volume');
    await books.first().waitFor();
    assert.deepEqual(await books.evaluateAll(cards => cards.map(a=>a.hash).sort()),
      ['kepler','luma','lyra','nitza','pip','roni'].map(name=>'#comics/'+name+'/1'));

    await page.locator('.cb-volume[href="#comics/nitza/1"]').tap();
    await stage('read');
    await button('index').tap();
    assert.equal(await page.locator('.cb-pages a').count(), 1);
    assert.equal(await page.locator('.cb-pages [aria-label="עמוד 2 נעול"]').count(), 1);
    await jump(2);
    await page.locator('.cb-notyet a[href="#comics/nitza/1"]').tap();
    await stage('read');

    const peek = page.locator('[data-peek]');
    await peek.tap();
    assert.equal(await peek.getAttribute('aria-pressed'), 'true');
    const images = await page.locator('.cb-picture .cb-art').evaluateAll(async pictures => {
      await Promise.all(pictures.map(img=>img.decode()));
      return pictures.map(img=>img.getAttribute('src'));
    });
    assert.equal(new Set(images).size, 2);
    assert.ok(!images.includes('./assets/comic/nitza-1.webp'), 'The lens cannot show the next visit');
    await page.locator('.cb-zoom').tap();
    assert.equal(await page.locator('dialog.cb-large img').getAttribute('src'),images[1]);
    await page.keyboard.press('Escape');
    await page.locator('dialog.cb-large').waitFor({state:'detached'});
    assert.equal(await peek.getAttribute('aria-pressed'),'true');
    await peek.press('Escape');
    assert.equal(await peek.getAttribute('aria-pressed'), 'false');

    await button('lab').tap();
    const lab = page.locator('.cxl[data-guide="nitza"]');
    for (let turn=0; turn<12 && await lab.getAttribute('data-state') !== 'won'; turn++)
      await lab.getByRole('button', {name:'ימינה'}).tap();
    assert.equal(await lab.getAttribute('data-state'), 'won');
    assert.ok((await page.locator('.cb-lab-note').innerText()).trim());
    await lab.getByRole('button', {name:'לנסות שוב'}).tap();
    assert.equal(await lab.getAttribute('data-state'), 'active');
    await button('back').tap();

    await answer('a');
    const image = () => page.locator('.cb-picture > .cb-art').getAttribute('src');
    const firstImage = await image();
    const first = await bubble();
    await button('retry').tap(); await answer('b');
    const second = await bubble();
    assert.notEqual(first,second);
    assert.notEqual(firstImage, await image());
    await page.evaluate(()=>AstroAccounts.sync());
    await page.reload(); await stage('result');
    assert.equal(await bubble(),second);
    await page.locator('.cb-portal').tap();
    // Physics focuses its main element after its lazy import. Open Tools once that move has finished.
    await page.locator('main:not([aria-busy]) [data-journey-view="trail"]').waitFor();
    const header = page.locator('academy-header');
    await header.locator('.ac-trigger').tap();
    await header.locator('a[href="#comics/nitza/1"]').tap();
    await stage('result');
    assert.equal(await bubble(),second);

    await visitAt('2024-06-01T21:00:00Z');
    await page.reload();
    await jump(2); await stage('read');
    await button('before').tap();
    assert.equal(await bubble(),second);

    // Give this fixture a season's worth of visits without altering its story choices.
    await visitAt('2024-07-20T12:00:00Z');
    await page.evaluate(async () => {
      const key = 'astromatika.comics.v1', state = AstroAccounts.load(key);
      const days = Array.from({length:50}, (_,i) => new Date(Date.UTC(2024,5,1+i)).toISOString().slice(0,10));
      AstroAccounts.save(key,{...state,days}); await AstroAccounts.sync();
    });
    await page.reload();
    for (const n of [46,47,48,49]) {
      await jump(n); await stage('read'); await answer(n % 2 ? 'b' : 'a');
    }
    await jump(50); await stage('read'); await answer('a');
    await button('extra').tap();
    const ending = await bubble();
    const firstEnding = await image();
    assert.equal(await page.locator('.cb-strip a').count(),5);
    await page.locator('.cb-strip a').last().tap();
    await stage('result');
    await button('extra').tap();
    await stage('extra');
    await page.locator('.cb-mast [data-cb="back"]').tap(); await button('retry').tap(); await answer('b');
    await button('extra').tap();
    assert.notEqual(await bubble(),ending);
    assert.notEqual(await image(),firstEnding);
    await page.locator('.cb-strip a').first().tap();
    await stage('result');
    assert.equal(new URL(page.url()).hash,'#comics/nitza/46');
    await jump(51); await page.locator('.cb-notyet').waitFor();
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
