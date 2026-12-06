import assert from 'node:assert/strict';
import { checkUnitReadings } from './science-unit-play.mjs';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { scienceConcepts } from '../science-glossary.js';

// The same exercise runs with a mouse/keyboard and in a touch viewport.
export async function checkConceptHelp(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {locale:'he-IL', reducedMotion:'reduce', ...device});
  try {
    await exerciseConceptHelp(page, base);
    await checkUnitReadings(page, base);
  } finally {
    await page.close();
  }
}

async function exerciseConceptHelp(page, base) {
  await page.goto(new URL('#physics/thermal-particles', base).href);
  const app = page.locator('.sc-app');
  const card = page.locator('dialog.concept-card[open]');
  const marker = app.locator('button.concept-point[data-concept="thermometer"]');
  await marker.waitFor();
  const voiceMute = page.locator('academy-header academy-voice .av-mute');
  const wasMuted = await page.evaluate(() => AstroVoice.muted);
  if (!wasMuted) await voiceMute.click();
  const state = async () => page.evaluate(() => {
    const record = AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles'];
    return {lesson: record?.lesson, run: record?.run, mastered: record?.mastered};
  });
  const before = await state();
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (touch) await marker.tap();
  else {
    await marker.hover();
    const tip = page.locator('[role=tooltip].concept-preview');
    assert.equal(await tip.textContent(), scienceConcepts.thermometer.brief);
    await page.keyboard.press('Escape');
    assert.ok(await tip.isHidden());
    await marker.focus();
    await marker.press('Enter');
  }
  await card.waitFor();
  assert.equal(await card.locator('h2').textContent(), scienceConcepts.thermometer.label);
  assert.equal(await card.locator('.concept-copy').textContent(), scienceConcepts.thermometer.brief);
  assert.ok(await card.locator('[data-concept-listen]').isDisabled());
  await card.locator('[data-concept-prev]').click();
  assert.equal(await card.locator('.concept-copy').textContent(), scienceConcepts.kelvin.brief);
  await card.locator('[data-concept-depth]').click();
  assert.equal(await card.locator('.concept-copy').textContent(), scienceConcepts.kelvin.more);
  const fits = await card.evaluate(node => {
    const bounds = node.getBoundingClientRect();
    return bounds.left >= 0 && bounds.top >= 0 && bounds.right <= innerWidth + 1 &&
      bounds.bottom <= innerHeight + 1 && node.scrollHeight <= node.clientHeight + 1;
  });
  assert.ok(fits, 'All controls and the full expanded explanation fit in the viewport');
  if (touch) await card.locator('[data-concept-close]').tap();
  else await page.keyboard.press('Escape');
  assert.ok(await card.isHidden());
  assert.ok(await marker.evaluate(node => node === document.activeElement));
  assert.deepEqual(await state(), before, 'Looking up a unit preserves the phase and earned evidence');
  await voiceMute.click();
  await marker.click();
  await card.locator('[data-concept-prev]').click();
  const listen = card.locator('[data-concept-listen]');
  for (const cue of ['concept-kelvin', 'concept-kelvin-more']) {
    if (cue.endsWith('-more')) await card.locator('[data-concept-depth]').click();
    const src = await page.evaluate(id => new URL(AstroVoiceLines[id].src, location.href).href, cue);
    const [request] = await Promise.all([page.waitForRequest(src), listen.click()]);
    assert.equal(request.url(), src);
    await page.waitForFunction(() => AstroVoice.active);
  }
  await card.locator('[data-concept-close]').click();
  assert.equal(await page.evaluate(() => AstroVoice.active), false);
  if (wasMuted) await voiceMute.click();

  // A free experiment can have several real controls in the drawing's corners.
  await page.goto(new URL('#physics/inertia', base).href);
  await app.locator('.sc-instrument').waitFor();
  const skip = app.locator('[data-sc="lesson-skip"]');
  if (await skip.count()) await skip.click();
  await app.locator('[data-sc="pin"]').waitFor();
  const clear = await app.evaluate(el => {
    const icon = el.querySelector('.concept-point').getBoundingClientRect();
    return [...el.querySelectorAll('.sc-display button:not(.concept-point)')].every(button => {
      const box = button.getBoundingClientRect();
      return !box.width || !box.height || box.left >= icon.right || box.right <= icon.left ||
        box.top >= icon.bottom || box.bottom <= icon.top;
    });
  });
  assert.ok(clear, 'The object explanation cannot intercept camera, zoom, or thrust controls');
  await app.locator('[data-sc="pin"]').click();
}
