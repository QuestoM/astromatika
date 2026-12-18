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
  const swipe = dx => page.locator('.cb-picture').evaluate((figure,delta)=>{
    const pointer={bubbles:true,pointerType:'touch',pointerId:7,isPrimary:true,clientY:90};
    figure.dispatchEvent(new PointerEvent('pointerdown',{...pointer,clientX:150}));
    figure.dispatchEvent(new PointerEvent('pointerup',{...pointer,clientX:150+delta}));
  },dx);
  const answer = async id => { await button('choose').tap(); await button(id).tap(); await stage('result'); };
  const bubble = () => page.locator('.cb-bubble').innerText();
  const result = () => page.locator('.cb-outcome span').innerText();
  const record=() => page.evaluate(()=>AstroAccounts.load('astromatika.comics.v1'));
  const reading=n=>page.locator('.cb-reader[data-stage="read"] .cb-page').filter({hasText:'עמוד '+n+' מתוך'}).waitFor();
  try {
    await page.goto(base + '#comics');
    const books = page.locator('.cb-volume');
    await books.first().waitFor();
    assert.deepEqual(await books.evaluateAll(cards => cards.map(a=>a.hash).sort()),
      ['kepler','luma','lyra','nitza','pip','roni'].map(name=>'#comics/'+name+'/1'));

    await page.locator('.cb-volume[href="#comics/nitza/1"]').tap();
    await stage('read');
    await button('index').tap();
    assert.equal(await page.locator('.cb-pages a').count(), 5);
    await page.locator('.cb-pages a[aria-current]').tap();
    await reading(1);
    const firstResponse=await result();
    await button('choose').tap();
    await button('cancel').tap();
    assert.equal(await result(),firstResponse);
    assert.deepEqual((await record()).choices,{});
    await page.locator('.cb-next').tap();
    await reading(2);
    await page.keyboard.press('ArrowRight');
    await reading(1);
    await page.keyboard.press('ArrowLeft');
    await reading(2);
    await page.locator('.cb-prev').tap();
    await reading(1);
    await swipe(90);
    await reading(2);
    await swipe(-90);
    await reading(1);
    await button('index').tap();
    await button('range').tap();
    await page.locator('[data-chapter="10"]').tap();
    await page.locator('a[data-page="50"]').tap();
    await reading(50);
    await page.locator('.cb-next').tap();
    await stage('extra');
    assert.ok((await bubble()).trim());
    assert.equal(await page.locator('.cb-strip a').count(),0);
    assert.deepEqual((await record()).choices,{});
    await page.locator('.cb-next').tap();
    await page.locator('.cb-volume[href="#comics/nitza/50"]').waitFor();
    await jump(1); await reading(1);

    const peek = page.locator('[data-peek]');
    await peek.tap();
    assert.equal(await peek.getAttribute('aria-pressed'), 'true');
    const images = await page.locator('.cb-picture .cb-art').evaluateAll(async pictures => {
      await Promise.all(pictures.map(img=>img.decode()));
      return pictures.map(img=>img.getAttribute('src'));
    });
    assert.equal(new Set(images).size, 2);
    assert.ok(!images.includes('./assets/comic/nitza-1.webp'), 'The lens cannot show the next page');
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
    assert.equal(await result(),firstResponse);
    await answer('b');
    const second = await result();
    assert.notEqual(firstResponse,second);
    assert.notEqual(firstImage, await image());
    await page.evaluate(()=>AstroAccounts.sync());
    await page.reload(); await reading(1);
    assert.equal(await result(),second);
    await button('lab').tap();
    await page.locator('.cb-portal').tap();
    // Physics focuses its main element after its lazy import. Open Tools once that move has finished.
    await page.locator('main:not([aria-busy]) [data-journey-view="trail"]').waitFor();
    const header = page.locator('academy-header');
    await header.locator('.ac-trigger').tap();
    await header.locator('a[href="#comics/nitza/1"]').tap();
    await reading(1);
    assert.equal(await result(),second);

    // Cross the chapter boundary without any decisions or game interruptions.
    for (let n=2;n<=6;n++) {
      await page.locator('.cb-next').tap(); await reading(n);
      assert.ok((await result()).trim());
    }
    assert.deepEqual((await record()).choices,{'nitza-1':1});
    await page.evaluate(()=>AstroAccounts.sync());
    await page.goto(base+'#comics');
    await page.reload();
    await page.locator('.cb-volume[href="#comics/nitza/6"]').tap();
    await reading(6);
    await page.keyboard.press('ArrowRight');
    await reading(5);
    await page.locator('.cb-mast a').tap();
    await page.locator('.cb-volume[href="#comics/nitza/5"]').waitFor();

    for (const n of [46,47,48,49]) {
      await jump(n); await stage('read'); await answer(n % 2 ? 'b' : 'a');
    }
    await jump(50); await stage('read'); await answer('a');
    await button('extra').tap();
    const ending = await bubble();
    const firstEnding = await image();
    assert.equal(await page.locator('.cb-strip a').count(),5);
    await page.locator('.cb-strip a').last().tap();
    await reading(50);
    await button('extra').tap();
    await stage('extra');
    await button('back').tap(); await answer('b');
    await button('extra').tap();
    assert.notEqual(await bubble(),ending);
    assert.notEqual(await image(),firstEnding);
    await page.locator('.cb-strip a').first().tap();
    await reading(46);
    assert.equal(new URL(page.url()).hash,'#comics/nitza/46');
    await jump(51); await page.locator('.cb-library').waitFor();
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
