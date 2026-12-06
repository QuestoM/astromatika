import assert from 'node:assert/strict';
import { physicsObservations } from '../physics-observations.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

const action = (page, id) => page.locator('[data-sc="' + id + '"]:visible').first();
const phase = (page, name) => page.locator('.sc-app[data-phase="lesson-' + name + '"]');

export async function visibleScienceChoice(page, kind, index) {
  const choice = page.locator('[data-sc="' + kind + '"][data-choice="' + index + '"]:visible');
  const open = page.locator('.sc-pages[data-expand] [data-sc=read-next]:visible');
  // A resize can put the choices on their own sheet while Playwright is
  // checking the button. Follow the pager whenever it appears during that check.
  await page.addLocatorHandler(open, button => button.click());
  try {
    await choice.click({ trial: true });
    return choice;
  } finally {
    await page.removeLocatorHandler(open);
  }
}

export async function finishFirstReading(page, sceneId) {
  await phase(page, 'reading').waitFor();
  const option = await visibleScienceChoice(page, 'reading-answer', physicsObservations[sceneId].answer);
  await option.click();
  await phase(page, 'readback').waitFor();
  await action(page, 'reading-next').click();
}

async function assertTouchable(locator) {
  assert.ok(await locator.evaluate(node => {
    const r = node.getBoundingClientRect();
    return r.top >= -1 && r.bottom <= innerHeight + 1 &&
      node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }), 'The complete action must fit on screen and receive a tap: ' + await locator.innerText());
}

// Follow a real first-visit route with no prepared progress. A mistake and
// voluntary help can both be revisited and do not award a mission seal.
export async function checkPhoneObservation(browser, base, options) {
  const page = await newSignedInPage(browser, base, {...options, reducedMotion:'reduce', viewport:{width:320, height:480}});
  try {
    const sceneId = 'electric-loop';
    const task = physicsObservations[sceneId];
    const record = () => page.evaluate(id => AstroAccounts.load('astromatika.physics.v1').scenes[id], sceneId);
    await page.goto(new URL('#physics/' + sceneId, base).href);
    for (const next of ['lesson-start', 'lesson-observe', 'play']) await action(page, next).tap();
    await phase(page, 'reading').waitFor();
    const caption = action(page, 'reading-caption');
    const words = page.locator('#sc-measurement-words');
    assert.ok(await words.isHidden());
    await caption.tap();
    assert.ok(await words.isVisible());
    assert.equal(await caption.getAttribute('aria-expanded'), 'true');
    await caption.tap();
    assert.ok(await words.isHidden());
    const zoom = action(page, 'reading-zoom');
    const originalDrawing = await page.locator('.sc-instrument').evaluate(el => el.toDataURL());
    await zoom.tap();
    assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
    assert.notEqual(await page.locator('.sc-instrument').evaluate(el => el.toDataURL()), originalDrawing);
    await zoom.tap();
    const correct = await visibleScienceChoice(page, 'reading-answer', task.answer);
    const question = phase(page, 'reading').locator('.sc-visible p').first();
    assert.equal(await question.innerText(), task.prompt);
    const wrong = await visibleScienceChoice(page, 'reading-answer', (task.answer + 1) % task.choices.length);
    for (const button of await page.locator('.sc-actions [data-sc=reading-answer]:visible').all()) await assertTouchable(button);
    await wrong.tap();
    assert.equal((await record()).lesson.readingClue, true);
    await page.reload();
    await phase(page, 'reading').waitFor();
    await visibleScienceChoice(page, 'reading-answer', task.answer);
    assert.equal(await phase(page, 'reading').locator('.sc-field-clue:visible').innerText(), task.clue);
    await correct.tap();
    await phase(page, 'readback').waitFor();
    assert.equal((await record()).discoveries, 0);
    assert.deepEqual((await record()).clean, []);
    await page.reload();
    await phase(page, 'readback').waitFor();
    await action(page, 'reading-next').tap();
    await phase(page, 'change').waitFor();
    assert.equal((await record()).mastered, false);
  } finally {
    await page.close();
  }
}
