import assert from 'node:assert/strict';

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
