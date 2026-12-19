import assert from 'node:assert/strict';
import { checkUnitReadings } from './science-unit-play.mjs';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { scienceConcepts } from '../science-glossary.js';
import { scienceTipPreview } from '../science-tip-previews.js';
import { checkKeyboardAndPointer } from './science-tooltip-play.mjs';

// The same exercise runs with a mouse/keyboard and in a touch viewport.
export async function checkConceptHelp(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {locale:'he-IL', reducedMotion:'reduce', ...device});
  try {
    const touch = Boolean(device.hasTouch);
    await exerciseConceptHelp(page, base, touch);
    await checkUnitReadings(page, base, touch);
  } finally {
    await page.close();
  }
}

async function exerciseConceptHelp(page, base, touch) {
  await page.goto(new URL('#physics/thermal-particles', base).href);
  const app = page.locator('.sc-app');
  const card = page.locator('dialog.concept-card[open]');
  const marker = app.locator('button.concept-point[data-concept="thermometer"]');
  await marker.waitFor();
  // Test on-demand playback and passive hover independently of the automatic guide.
  await page.evaluate(() => AstroVoice.setFollow(false));
  const voiceMute = page.locator('academy-header academy-voice .av-mute');
  const wasMuted = await page.evaluate(() => AstroVoice.muted);
  if (!wasMuted) await voiceMute.click();
  const state = async () => page.evaluate(() => {
    const record = AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles'];
    return {lesson: record?.lesson, run: record?.run, mastered: record?.mastered};
  });
  const before = await state();
  if (touch) await marker.tap();
  else {
    await checkKeyboardAndPointer(page, marker, scienceTipPreview('thermometer'));
    await marker.press('Enter');
  }
  await card.waitFor();
  assert.equal(await marker.getAttribute('aria-expanded'), 'true');
  assert.equal(await marker.getAttribute('aria-controls'), await card.getAttribute('id'));
  assert.equal(await card.evaluate(el => el.matches(':modal')), false, 'help stays beside the experiment');
  assert.equal(await card.locator('h2').textContent(), scienceConcepts.thermometer.label);
  assert.equal(await card.locator('.concept-copy').textContent(), scienceTipPreview('thermometer'));
  assert.ok(await card.locator('[data-concept-listen]').isDisabled());
  await card.locator('[data-concept-prev]').click();
  assert.equal(await card.locator('.concept-copy').textContent(), scienceTipPreview('kelvin'));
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
  for (const cue of ['tip-unit-kelvin', 'concept-kelvin-more']) {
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
