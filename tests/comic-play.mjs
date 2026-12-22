// Exercise the actual reader, its account record and the game link on a touch screen.
import assert from 'node:assert/strict';
import { stories } from '../comic-shelf.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

// The pages with the most words decide whether a layout holds.
const longest = measure => Object.entries(stories).flatMap(([id,{book}]) =>
  book.pages.map((page,i) => ({id, n:i+1, size:measure(page)}))).sort((a,b) => b.size-a.size)[0];
const wordy = [longest(p => p[1].length), longest(p => p[2].length),
  longest(p => Math.max((p[3]+p[4]).length,(p[5]+p[6]).length)), longest(p => p[1].length+p[2].length+p[4].length)];

// Every word of a page stays inside its frame, large enough to read, and
// everything that can be pressed is uncovered and big enough for a finger.
async function checkPage(page, place) {
  const problems = await page.evaluate(() => {
    const found = [], reader = document.querySelector('.cb-reader').getBoundingClientRect();
    const box = el => el.getBoundingClientRect();
    if (document.scrollingElement.scrollHeight>innerHeight || document.scrollingElement.scrollWidth>innerWidth) found.push('page scrolls');
    for (const el of document.querySelectorAll('.cb-caption,.cb-outcome,.cb-bubble,.cb-control')) {
      const r=box(el), walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      if (parseFloat(getComputedStyle(el).fontSize)<14) found.push('small text '+el.className);
      while (walk.nextNode()) {
        // Words kept for a screen reader only are clipped on purpose.
        if (getComputedStyle(walk.currentNode.parentElement).clipPath!=='none') continue;
        const text=document.createRange();
        text.selectNodeContents(walk.currentNode);
        const words=text.getBoundingClientRect();
        if (words.width && (words.bottom>r.bottom+1 || words.top<r.top-1 || words.left<r.left-1 || words.right>r.right+1)) found.push('cut text '+el.className);
      }
      if (r.bottom>reader.bottom || r.top<reader.top) found.push('outside the page '+el.className);
    }
    const panel=document.querySelector('.cb-panel'), bubble=document.querySelector('.cb-bubble');
    if (panel && (box(bubble).top<box(panel).top || box(bubble).bottom>box(panel).bottom)) found.push('speech outside its panel');
    const picture=document.querySelector('.cb-picture');
    if (picture && box(picture).height<100) found.push('picture '+Math.round(box(picture).height));
    for (const el of document.querySelectorAll('#content :is(a,button)')) {
      const r=box(el), top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if (r.height<(innerHeight<350 ? 36 : 40) || r.width<36) found.push('small target '+el.className+' '+Math.round(r.height));
      if (!el.contains(top)) found.push('covered '+el.className);
    }
    return found;
  });
  assert.deepEqual(problems,[],place);
}

async function checkComicLayouts(browser, base) {
  for (const [width,height] of [[1440,900],[1280,650],[768,1024],[390,844],[320,568],[844,390],[568,320]]) {
    const page = await newSignedInPage(browser, base, { viewport:{width,height}, hasTouch:width<1000, reducedMotion:'reduce' });
    try {
      for (const {id,n} of wordy) {
        await page.goto(base+'#comics/'+id+'/'+n);
        await page.locator('.cb-reader[data-stage="read"] .cb-page').filter({hasText:'עמוד '+n+' מתוך'}).waitFor();
        const place = id+' '+n+' at '+width+'x'+height;
        await checkPage(page, place);
        await page.locator('[data-cb="choose"]').click();
        await checkPage(page, place+' choosing');
        await page.locator('[data-cb="b"]').click();
        await checkPage(page, place+' result');
      }
      // A drawing that is counted or measured must not have a tool lying on it.
      await page.goto(base+'#comics/luma/40');
      await page.locator('.cb-precise').waitFor();
      const hidden = await page.evaluate(() => {
        const art=document.querySelector('.cb-picture > .cb-art').getBoundingClientRect();
        const scale=Math.min(art.width/800,art.height/480), w=800*scale, h=480*scale;
        const drawing={left:art.x+(art.width-w)/2, top:art.y+(art.height-h)/2};
        return Array.from(document.querySelectorAll('.cb-zoom,.cb-relic,.cb-picture figcaption')).filter(el => {
          const r=el.getBoundingClientRect();
          return getComputedStyle(el).clipPath==='none' && r.left<drawing.left+w-1 && r.right>drawing.left+1 && r.top<drawing.top+h-1 && r.bottom>drawing.top+1;
        }).map(el => el.className || el.tagName);
      });
      assert.deepEqual(hidden,[],'luma 40 at '+width+'x'+height);
      await page.locator('[data-cb="lab"]').click();
      const toy = await page.locator('.cxl-screen').boundingBox();
      assert.ok(toy.height>=Math.min(190,height*.3), 'The puzzle is only '+Math.round(toy.height)+'px high at '+width+'x'+height);
    } finally { await page.close(); }
  }
}

// The shelf is complete at once. A cover loads its second drawing only for a
// mouse or the keyboard, and the book she left is the one that stands out.
async function checkShelf(browser, base) {
  const page = await newSignedInPage(browser, base, { viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
  try {
    await page.goto(base + '#home');
    await page.locator('.st-home-view').waitFor();
    const faint = await page.evaluate(() => new Promise(done => {
      const seen=new MutationObserver(() => {
        const books=[...document.querySelectorAll('.cb-volume')];
        if (!books.length) return;
        seen.disconnect();
        requestAnimationFrame(() => done(books.filter(book => {
          const r=book.getBoundingClientRect();
          return getComputedStyle(book).opacity!=='1' || r.height<100 || !book.querySelector('h2').getClientRects().length;
        }).length));
      });
      seen.observe(document.querySelector('#content'),{childList:true,subtree:true});
      location.hash='#comics';
    }));
    assert.equal(faint,0,'Every book is there in the first frame of the library');
    assert.equal(await page.locator('.cb-volume img').count(),6,'A phone loads one drawing for each cover');
    assert.equal(await page.locator('.cb-last').count(),0);
    await page.locator('.cb-volume[href="#comics/pip/1"]').tap();
    await page.locator('.cb-reader').waitFor();
    // The next drawing is already on its way, so turning the page shows it at once.
    await page.waitForFunction(() => performance.getEntriesByName(new URL('assets/comic/pip-1.webp',location.href).href).length);
    await page.locator('.cb-mast a').tap();
    await page.locator('.cb-last[href="#comics/pip/1"]').waitFor();
    const action = el => { const s=getComputedStyle(el); return [s.backgroundColor,s.color]; };
    assert.deepEqual(await page.locator('.cb-last .cb-stub').evaluate(action),['rgb(239, 191, 112)','rgb(20, 34, 52)']);
    assert.equal(await page.locator('.cb-last').count(),1);
  } finally { await page.close(); }
}

export async function checkComics(browser, base) {
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname), 'Comic history needs a disposable local account');
  await checkShelf(browser, base);
  await checkComicLayouts(browser, base);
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
    assert.equal(await page.locator('.cb-reader footer :is(a,button)').count(),1,'Only the two answers and the way back are offered while choosing');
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
    assert.equal(await page.locator('[data-chapter]:visible').count(),10);
    assert.equal(await page.locator('.cb-key').count(),0,'The key explains a mark only when there is one');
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
    await page.locator('.cb-lab-note:visible',{hasText:/\S/}).waitFor();
    assert.ok(await page.locator('[data-cb="back"].cb-gold').isVisible(),'After a solved puzzle the story is the next step');
    await lab.getByRole('button', {name:'עוד סיבוב'}).tap();
    assert.equal(await lab.getAttribute('data-state'), 'active');
    assert.equal(await page.locator('.cb-gold').count(),0);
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
    // The last page leads into the ending of its chapter, and the ending onwards.
    for (let n=2;n<=6;n++) {
      await page.locator('.cb-next').tap();
      if (n===6) {
        await stage('extra');
        assert.ok((await bubble()).trim());
        assert.equal(await page.locator('.cb-strip a').count(),0);
        await page.keyboard.press('ArrowRight');
        await reading(5);
        await page.locator('.cb-next').tap();
        await stage('extra');
        await page.locator('.cb-next').tap();
      }
      await reading(n);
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
    // A changed decision in a finished chapter leads straight to its ending.
    assert.equal(await button('extra').count(),0);
    await answer('b');
    assert.ok(await button('extra').isVisible());
    await button('extra').tap();
    await stage('extra');
    assert.equal(await page.locator('.cb-strip a').count(),5);
    await jump(51); await page.locator('.cb-library').waitFor();
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
