import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

export async function checkHomeFeature(page, touch) {
  const home = page.locator('.st-home-view');
  const links = home.locator('[data-home-world]'), stage = home.locator('.home-stage');
  const initial = await home.getAttribute('data-feature');
  const initialArtwork = await stage.locator('.home-backdrop').getAttribute('src');
  if (touch) {
    const next = home.locator('[data-home-step="1"]');
    await next.tap();
    assert.notEqual(await home.getAttribute('data-feature'), initial);
    assert.notEqual(await stage.locator('.home-backdrop').getAttribute('src'), initialArtwork);
    await home.locator('[data-home-step="-1"]').tap();
    await home.locator('[data-show-topics]').tap();
    assert.equal(await home.locator('dialog[open] [data-home-world]:visible').count(),11);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    assert.ok(await links.first().evaluate(first => {
      const start = first.getBoundingClientRect(), next = document.activeElement.getBoundingClientRect();
      return next.top > start.top && Math.abs(next.left - start.left) < 1;
    }), 'Down follows the same column in the open picker');
    await home.locator('[data-hide-topics]').tap();
  } else {
    const world = initial === 'astronomy' ? 'physics' : 'astronomy';
    const guide = links.and(page.locator('[data-home-world="' + world + '"]'));
    await guide.hover();
    await home.locator('[data-home-world="'+world+'"][aria-current]').waitFor();
    assert.equal(await guide.getAttribute('aria-current'), 'true');
    assert.equal(await home.getAttribute('data-feature'), world);
    assert.notEqual(await stage.locator('.home-backdrop').getAttribute('src'), initialArtwork);
    await guide.focus();
    await page.keyboard.press('ArrowDown');
    assert.notEqual(await home.getAttribute('data-feature'), world);
    await page.keyboard.press('ArrowUp');
    assert.equal(await home.getAttribute('data-feature'), world);
    await page.keyboard.press('ArrowLeft');
    const selected = home.locator('[data-home-world][aria-current=true]');
    assert.ok(await selected.evaluate(node => node === document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await stage.locator('.st-jump').evaluate(node => node === document.activeElement));
    await page.keyboard.press('Shift+Tab');
    await links.and(page.locator('[data-home-world="' + initial + '"]')).hover();
    await home.locator('[data-home-world="'+initial+'"][aria-current]').waitFor();
  }
  assert.equal(await home.getAttribute('data-feature'), initial);
  assert.equal(await stage.locator('.home-backdrop').getAttribute('src'), initialArtwork);
  assert.equal(await home.locator('.home-world[aria-current=true]').count(), 1);
}

// The trail of the day: replace a stop, choose a level, finish the stops by real
// progress records, and end calmly. The same journey runs with a mouse and by touch.
export async function checkDailyTrail(browser, base, options = {viewport:{width:1280,height:720}}) {
  const page = await newSignedInPage(browser, base, options);
  const press = locator => options.hasTouch ? locator.tap() : locator.click();
  const hero = page.locator('#gm-hero'), stops = page.locator('.gm-games [data-game]');
  const ids = () => stops.evaluateAll(nodes => nodes.map(node => node.dataset.game));
  const station = () => page.evaluate(() => AstroAccounts.load('astromatika.station.v1'));
  // A screen reader hears which game is on the screen now.
  const named = what => page.waitForFunction(() => {
    const said = document.querySelector('.gm-status').textContent;
    return said.startsWith('המסלול של היום · ') && said.includes(document.querySelector('#home-scene-title').textContent);
  }, null, {timeout:5000}).catch(() => assert.fail(what + ' is not announced'));
  const visit = async () => {
    await page.goto(base + '#games');
    await page.locator('.flight-library').waitFor();
    await page.goto(base + '#home');
    await page.locator('.st-home-view[data-feature=today]').waitFor();
  };
  const fits = async what => assert.deepEqual(await page.evaluate(() => {
    const content = document.querySelector('.gm-content').getBoundingClientRect();
    const outside = [...document.querySelectorAll('.st-home-view :is(.gm-copy *,.gm-level,.gm-games button)')].filter(node => {
      const box = node.getBoundingClientRect();
      return box.width && (box.left < content.left - 1 || box.right > content.right + 1 || box.bottom > content.bottom + 1 || box.top < content.top - 1);
    }).map(node => node.className || node.localName);
    return {scroll:document.scrollingElement.scrollHeight - innerHeight, outside};
  }), {scroll:0, outside:[]}, what);
  // A small phone on its side, with the bars of the browser, and a page enlarged three times.
  const lowWindows = async what => {
    const usual = page.viewportSize();
    for (const [width, height] of [[427,240],[568,232],[480,320],[320,420]]) {
      const size = what + ' at ' + width + 'x' + height;
      await page.setViewportSize({width, height});
      await page.waitForFunction(([w, h]) => innerWidth === w && document.querySelector('.academy-shell').clientHeight === h, [width, height]);
      await fits(size);
      assert.deepEqual(await page.evaluate(() => {
        const level = document.querySelector('.gm-level').getBoundingClientRect(), row = [...document.querySelectorAll('.gm-actions :is(a,button)')];
        const covered = [...document.querySelectorAll('.gm-copy :is(h1,p,.gm-label,.gm-progress)'), ...row].filter(node => {
          const words = document.createRange();
          words.selectNodeContents(node);
          return [...words.getClientRects()].some(box => box.width && box.left < level.right - 1 && box.right > level.left + 1 && box.top < level.bottom - 1 && box.bottom > level.top + 1);
        });
        return [...covered, ...row.filter(node => node.scrollWidth > node.clientWidth + 1)].map(node => node.textContent.trim());
      }), [], size + ': words that the level button covers or a button cuts');
    }
    await page.setViewportSize(usual);
  };
  try {
    await page.goto(base + '#home');
    await page.locator('.st-home-view[data-feature=today]').waitFor();
    const first = await ids();
    assert.equal(first.length, 3);
    assert.equal(await hero.locator('.st-jump').count(), 1);
    assert.match(await hero.locator('.gm-progress').innerText(), /עוד לא ניסית · שתי חידות/);
    await fits('first visit');
    await lowWindows('first visit');

    await press(hero.locator('[data-trail-swap]'));
    await page.waitForFunction(old => document.querySelector('#gm-hero [data-trail-swap]')?.dataset.trailSwap !== old, first[0]);
    const swapped = await ids();
    assert.notEqual(swapped[0], first[0]);
    assert.deepEqual(swapped.slice(1), first.slice(1));
    assert.ok(await hero.locator('[data-trail-swap]').evaluate(node => node === document.activeElement), 'another press can follow at once');
    await named('the game that replaced a stop');
    await page.reload();
    await page.locator('.st-home-view[data-feature=today]').waitFor();
    assert.deepEqual(await ids(), swapped, 'the choice survives a reload');

    await press(hero.locator('[data-trail-level]'));
    const levels = page.locator('dialog.gm-levels[open]'), usual = page.viewportSize();
    for (const size of [{width:427, height:240}, {width:568, height:232}, usual]) {
      await page.setViewportSize(size);
      await page.waitForFunction(({width}) => innerWidth === width, size);
      assert.deepEqual(await levels.evaluate(node => { const box = node.getBoundingClientRect(); return {inside:box.top >= 0 && box.bottom <= innerHeight, hidden:Math.max(0, node.scrollHeight - node.clientHeight - 1)}; }),
        {inside:true, hidden:0}, 'the levels at ' + size.width + 'x' + size.height);
    }
    await press(levels.locator('[data-level="3"]'));
    await page.waitForFunction(() => document.querySelector('#gm-hero [data-trail-level]')?.innerText.includes('3x + 2 = 14'));
    assert.equal((await station()).level, 3);
    assert.ok((await ids()).includes('five'), 'a harder level offers algebra');
    assert.ok(await hero.locator('[data-trail-level]').evaluate(node => node === document.activeElement));
    await named('the game that came with a new level');
    await fits('after choosing a level');

    // Finish the stops through the documents that the games themselves write.
    const plan = ['mind','physics','five'].map(id => ({id, kind:'discover', from:0}));
    await page.evaluate(stops => {
      const doc = AstroAccounts.load('astromatika.station.v1');
      AstroAccounts.save('astromatika.station.v1', {...doc, trail:{...doc.trail, at:doc.trail.at + 1, stops}});
      AstroAccounts.save('astromatika.mind.v1', {slots:{'fold/1':{seed:1, at:Date.now(), assisted:false, solved:true, proofs:[[1,'a'.repeat(64)]]}}});
    }, plan);
    await visit();
    assert.equal(await hero.locator('.gm-progress').innerText(), 'שתי חידות · 1 / 2', 'in a stop she has begun, the count replaces the reason for the offer');
    await page.evaluate(() => AstroAccounts.save('astromatika.mind.v1', {slots:{'fold/1':{seed:2, at:Date.now(), assisted:false, solved:true, proofs:[[1,'a'.repeat(64)],[2,'b'.repeat(64)]]}}}));
    await visit();
    assert.equal(await page.locator('.gm-games [data-game=mind][data-done]').count(), 1);
    assert.equal(await page.locator('.gm-trail-seal .is-done').count(), 1);
    assert.equal(await page.locator('.st-home-view').getAttribute('data-choice'), 'physics', 'the next stop is ready');
    await press(page.locator('.gm-games [data-game=mind]'));
    assert.match(await hero.locator('.gm-progress').innerText(), /סיימת את התחנה/);
    await page.evaluate(() => {
      AstroAccounts.save('astromatika.physics.v1', {version:1, scenes:{inertia:{attempts:1, discoveries:1, history:[], clean:[]}}});
      AstroAccounts.save('astromatika.five.v1', {completed:{}, placement:[], transfers:[], slots:{'cups/0/practice':{id:'0000000000000001-trailtrail', at:Date.now(), closed:true}}});
    });
    // The welcome asks her to choose a game. It doesn't belong at the end of the trail.
    const welcomes = [];
    page.on('request', request => { if (/\/assets\/guides\/home(?:-resume)?\./.test(request.url())) welcomes.push(request.url()); });
    // The mouse still rests on a stop, which would open its preview.
    if (!options.hasTouch) await page.mouse.move(2, 2);
    await visit();
    await page.locator('.st-home-view[data-choice=rest]').waitFor();
    await page.waitForTimeout(400);
    assert.deepEqual(welcomes, [], 'a finished trail is not greeted with the welcome');
    assert.equal(await page.locator('.gm-games [data-done]').count(), 3);
    assert.equal(await hero.locator('.st-jump').getAttribute('href'), '#games');
    assert.equal((await hero.innerText()).match(/ברצף|נקודות|פרס/), null, 'a calm ending without a streak or a prize');
    await fits('finished trail');
    await lowWindows('finished trail');

    // The tab was left open overnight. Coming back to it brings the new day. The map asks the
    // account first, and saves the new trail once the account has answered.
    await page.clock.setFixedTime(Date.now() + 26 * 3600000);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForFunction(() => document.querySelectorAll('.gm-games [data-game]').length >= 3 && !document.querySelector('.gm-games [data-done]'));
    await page.waitForFunction(() => AstroAccounts.load('astromatika.station.v1').trail.day === new Date().toLocaleDateString('en-CA'));
    assert.notEqual((await station()).trail.day, new Date().toLocaleDateString('en-CA'));
    assert.deepEqual((await station()).trail.stops.map(stop => stop.id), await ids(), 'the saved trail is the one on screen');
  } finally { await page.close(); }
}

export async function checkGameDirectory(browser, base) {
  const page = await newSignedInPage(browser, base, {viewport:{width:1280,height:720}});
  const pickSubject = async id => {
    await page.locator('[data-flight-subjects]').click();
    const picker = page.locator('dialog.flight-subject-sheet[open]');
    const illustrations = await picker.locator('nav img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode()));
      return images.map(image => image.currentSrc);
    });
    assert.equal(new Set(illustrations).size, 11);
    assert.ok(await picker.evaluate(el=>el.scrollHeight<=el.clientHeight+1), 'The entire palette fits without scrolling');
    assert.equal(await picker.locator('[data-flight-subject="body"] img').count(), 1);
    await picker.locator('[data-flight-subject="' + id + '"]').click();
  };
  try {
    await page.goto(base + '#home');
    await page.locator('[data-home-world="arcade"]').click();
    for (const id of ['sky','cat','reef']) {
      await page.locator('[data-game="'+id+'"]').click();
      await page.locator('#gm-hero .st-jump[href="#arcade/'+id+'"]:not([data-track])').waitFor();
      assert.match(await page.locator('#gm-hero .gm-progress').innerText(), /15 דקות/);
    }
    await page.locator('[data-home-world="math"]').click();
    const games=page.locator('.gm-games button');
    assert.deepEqual(await games.evaluateAll(nodes=>nodes.map(n=>n.dataset.game)), ['times','math','five','quant','daily']);
    const hero=page.locator('#gm-hero .st-jump');
    await games.and(page.locator('[data-game="times"]')).click();
    assert.equal(await hero.getAttribute('href'),'#times');
    const relayCover = await page.locator('#gm-hero .home-backdrop').getAttribute('src');
    await page.locator('[data-game="five"]').click();
    assert.equal(await hero.getAttribute('href'),'#five');
    assert.notEqual(await page.locator('#gm-hero .home-backdrop').getAttribute('src'),relayCover);
    for (const image of await games.locator('img').all())
      assert.ok(await image.evaluate(async i=>{ await i.decode();return i.naturalWidth>0; }));
    await page.reload();
    await page.locator('#gm-hero .st-jump[href="#five"]').waitFor();
    await page.locator('academy-header [data-nav="games"]').click();
    await page.locator('.browse-modes a[href="#games/all/action"]').click();
    await page.locator('.browse-modes a[href="#games/all/action"][aria-current="page"]').waitFor();
    assert.deepEqual(await page.locator('.st-grid a').evaluateAll(tiles=>tiles.map(a=>a.hash)), ['#arcade/sky','#arcade/cat','#arcade/reef']);
    await page.locator('.browse-modes a[href="#games/all/practice"]').click();
    await page.locator('.browse-modes a[href="#games/all/practice"][aria-current="page"]').waitFor();
    const timesTile = page.locator('.st-grid a[data-track="times"]');
    assert.equal(await timesTile.count(),1);
    assert.equal(await timesTile.locator('img').getAttribute('src'),relayCover,'The same relay is recognizable in the catalogue');
    assert.equal(await page.locator('.st-grid a[data-track="physics"]').count(),0);
    await pickSubject('english');
    await page.waitForURL('**/#games/english/practice');
    await page.locator('.st-grid a[data-track="times"]').waitFor({state:'detached'});
    const subjects = page.locator('.st-grid a');
    assert.ok(await subjects.count() >= 2);
    assert.ok(await subjects.evaluateAll(links => links.every(a => a.dataset.track?.startsWith('english-') || a.hash.startsWith('#dialogue/'))));
    await page.goBack();
    await page.waitForURL('**/#games/all/practice');
    await page.locator('.browse-modes a[href="#games/all/explore"]').click();
    await page.locator('.browse-modes a[href="#games/all/explore"][aria-current="page"]').waitFor();
    await pickSubject('knowledge');
    await page.waitForURL('**/#games/knowledge/explore');
    const museum = page.locator('.st-grid a[href="#knowledge"]');
    await museum.waitFor();
    await page.locator('.st-grid a[data-track="physics"]').waitFor({state:'detached'});
    assert.deepEqual(await subjects.evaluateAll(items=>items.map(a=>a.hash)),['#knowledge','#comics','#knowledge/feelings','#knowledge/middot']);

    await page.goto(base + '#times/play/daily');
    await page.locator('[data-mt-answer]').waitFor();
    await page.goto(base + '#home');
    await page.locator('#gm-hero [data-track="times"][href="#times/resume"]').waitFor();
    assert.equal(await page.locator('.home-stage .st-jump').getAttribute('href'), '#times/resume');
    assert.equal(await page.locator('.home-stage .home-backdrop').getAttribute('src'), relayCover);
    for(const [width,height] of [[480,320],[320,480]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=> {
        const stage=document.querySelector('#gm-hero').getBoundingClientRect();
        const actions=document.querySelectorAll('#gm-hero .gm-actions a');
        return Math.abs(document.body.clientHeight-innerHeight)<=1 && actions.length===2 && [...actions].every(a=>{
          const r=a.getBoundingClientRect();
          return r.width>0 && r.bottom<=stage.bottom && r.left>=stage.left && r.right<=stage.right && a.scrollWidth<=a.clientWidth+1;
        });
      });
    }
    await page.setViewportSize({width:1280,height:720});

    await page.goto(base + '#physics/inertia/mission');
    await page.waitForFunction(() => AstroAccounts.load('astromatika.physics.v1').last === 'inertia');
    await page.goto(base + '#home');
    const physics = page.locator('#gm-hero .st-jump[data-track="physics"]');
    await physics.waitFor();
    assert.equal(await physics.getAttribute('href'), '#physics/inertia/mission');
    assert.equal(await page.locator('.home-stage .st-jump').getAttribute('href'), '#physics/inertia/mission');
    assert.match(await page.locator("#gm-hero .gm-progress").innerText(), /עצרת כאן/);
    assert.ok(await page.locator('#gm-hero .home-backdrop').evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
  } finally { await page.close(); }
}
