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
  try {
    await page.goto(base + '#home');
    const links = page.locator('.learning-desk .desk-activity');
    await links.first().waitFor();
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(n=>n.hash)), ['#times','#physics/lever-balance','#five/linear/transfer/1']);
    for (const link of await links.all()) {
      assert.equal(await link.locator('img').evaluate(async i => { await i.decode(); return i.naturalWidth > 0; }), true);
    }
    await page.locator('.learning-desk a[href="#games"]').click();
    await page.locator('.browse-modes a[href="#games/all/practice"]').click();
    await page.locator('.browse-modes a[href="#games/all/practice"][aria-current="page"]').waitFor();
    assert.equal(await page.locator('.st-grid a[data-track="times"]').count(),1);
    assert.equal(await page.locator('.st-grid a[data-track="physics"]').count(),0);
    await page.locator('[data-library-area]').selectOption('english');
    await page.waitForURL('**/#games/english/practice');
    await page.locator('.st-grid a[data-track="times"]').waitFor({state:'detached'});
    const subjects = page.locator('.st-grid a');
    assert.ok(await subjects.count() >= 2);
    assert.ok(await subjects.evaluateAll(links => links.every(a => a.dataset.track.startsWith('english-'))));
    await page.goBack();
    await page.waitForURL('**/#games/all/practice');
    await page.locator('.browse-modes a[href="#games/all/explore"]').click();
    await page.locator('.browse-modes a[href="#games/all/explore"][aria-current="page"]').waitFor();
    await page.locator('[data-library-area]').selectOption('knowledge');
    await page.waitForURL('**/#games/knowledge/explore');
    const museum = page.locator('.st-grid a[href="#knowledge"]');
    await museum.waitFor();
    await page.locator('.st-grid a[data-track="physics"]').waitFor({state:'detached'});
    assert.equal(await page.locator('.st-grid a').count(),1);
  } finally { await page.close(); }
}
