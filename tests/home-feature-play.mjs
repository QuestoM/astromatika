import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

export async function checkHomeFeature(page, touch) {
  const home = page.locator('.st-home-view');
  const links = home.locator('[data-home-world]'), stage = home.locator('.home-stage');
  const initial = await home.getAttribute('data-feature');
  const initialArtwork = await stage.locator('.home-backdrop').getAttribute('src');
  if (touch) {
    const next = stage.locator('[data-home-step="1"]');
    await next.tap();
    assert.notEqual(await home.getAttribute('data-feature'), initial);
    assert.notEqual(await stage.locator('.home-backdrop').getAttribute('src'), initialArtwork);
    await stage.locator('[data-home-step="-1"]').tap();
  } else {
    const world = initial === 'astronomy' ? 'physics' : 'astronomy';
    const guide = links.and(page.locator('[data-home-world="' + world + '"]'));
    await guide.hover();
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
    await links.and(page.locator('[data-home-world="' + initial + '"]')).hover();
  }
  assert.equal(await home.getAttribute('data-feature'), initial);
  assert.equal(await stage.locator('.home-backdrop').getAttribute('src'), initialArtwork);
  assert.equal(await home.locator('.home-world[aria-current=true]').count(), 1);
}

export async function checkLearningDesk(browser, base) {
  const page = await newSignedInPage(browser, base, {viewport:{width:1280,height:720}});
  const pickSubject = async id => {
    await page.locator('[data-flight-subjects]').click();
    const picker = page.locator('dialog.flight-subject-sheet[open]');
    const illustrations = await picker.locator('nav img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode()));
      return images.map(image => image.currentSrc);
    });
    assert.equal(new Set(illustrations).size, 9);
    assert.equal(await picker.locator('[data-flight-subject="body"] img').count(), 1);
    await picker.locator('[data-flight-subject="' + id + '"]').click();
  };
  try {
    await page.goto(base + '#home');
    const links = page.locator('.learning-desk .desk-activity');
    await links.first().waitFor();
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(n=>n.hash)), ['#times','#physics/lever-balance','#five/linear/transfer/1']);
    for (const link of await links.all()) {
      assert.equal(await link.locator('img').evaluate(async i => { await i.decode(); return i.naturalWidth > 0; }), true);
    }
    const firstWorldCover = await page.locator('.home-stage .home-backdrop').getAttribute('src');
    const relayCover = await links.and(page.locator('[data-track="times"]')).locator('img').getAttribute('src');
    assert.notEqual(relayCover,firstWorldCover,'A game cover should distinguish the relay from its whole world');
    await page.locator('.learning-desk a[href="#games"]').click();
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
    assert.ok(await subjects.evaluateAll(links => links.every(a => a.dataset.track.startsWith('english-'))));
    await page.goBack();
    await page.waitForURL('**/#games/all/practice');
    await page.locator('.browse-modes a[href="#games/all/explore"]').click();
    await page.locator('.browse-modes a[href="#games/all/explore"][aria-current="page"]').waitFor();
    await pickSubject('knowledge');
    await page.waitForURL('**/#games/knowledge/explore');
    const museum = page.locator('.st-grid a[href="#knowledge"]');
    await museum.waitFor();
    await page.locator('.st-grid a[data-track="physics"]').waitFor({state:'detached'});
    assert.equal(await page.locator('.st-grid a').count(),1);

    await page.goto(base + '#times/play/daily');
    await page.locator('[data-mt-answer]').waitFor();
    await page.goto(base + '#home');
    await page.locator('.desk-activity[data-track="times"][data-saved][href="#times/resume"]').waitFor();
    assert.equal(await page.locator('.home-stage .st-jump').getAttribute('href'), '#times/resume');
    assert.match(await page.locator('.home-stage .home-backdrop').getAttribute('src'), /desk-practice\.webp$/);

    await page.goto(base + '#physics/inertia/mission');
    await page.waitForFunction(() => AstroAccounts.load('astromatika.physics.v1').last === 'inertia');
    await page.goto(base + '#home');
    const physics = page.locator('.desk-activity[data-track="physics"][data-saved]');
    await physics.waitFor();
    assert.equal(await physics.getAttribute('href'), '#physics/inertia/mission');
    assert.equal(await page.locator('.home-stage .st-jump').getAttribute('href'), '#physics/inertia/mission');
    assert.match(await physics.innerText(), /הניסוי שלי בפיזיקה/);
    assert.ok(await physics.locator('img').evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
  } finally { await page.close(); }
}
