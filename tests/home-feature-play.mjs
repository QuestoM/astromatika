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
    assert.equal(await home.locator('dialog[open] [data-home-world]:visible').count(),10);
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
