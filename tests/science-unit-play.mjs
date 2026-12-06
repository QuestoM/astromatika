import assert from 'node:assert/strict';
import { scienceUnits } from '../science-units.js';

export async function checkUnitReadings(page, base) {
  await page.goto(new URL('#physics/thermal-particles', base).href);
  const app = page.locator('.sc-app');
  const card = page.locator('dialog.concept-card[open]');
  const trigger = app.locator('.sc-reading [data-unit=speed]');
  const close = card.locator('[data-concept-close]');
  const action = name => app.locator('[data-sc="' + name + '"]:visible').first();
  await trigger.waitFor();
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const open = async button => {
    if (touch) await button.tap();
    else await button.press('Enter');
    assert.equal(await card.locator('.concept-copy').textContent(), 'מטרים בשנייה');
  };
  await open(trigger);
  const listen = card.locator('[data-concept-listen]');
  const src = await page.evaluate(() => new URL(AstroVoiceLines['unit-speed'].src, location.href).href);
  await Promise.all([page.waitForRequest(src), listen.click()]);
  await card.locator('[data-concept-depth]').click();
  assert.equal(await card.locator('.concept-copy').textContent(), scienceUnits.speed.more);
  assert.equal(await card.locator('.concept-notation bdi').textContent(), '2 m/s');
  await close.click();

  // The auxiliary sheet includes the instrument's own unit-bearing inscriptions.
  await page.locator('academy-header .ac-trigger').click();
  await page.getByText('הקריאות שבאיור', {exact:true}).last().click();
  await app.getByRole('heading',{name:'הקריאות שבאיור'}).waitFor();
  assert.ok(await app.locator('.sc-visible [data-unit]').count());
  await action('close').click();
  await trigger.waitFor();

  if (await action('lesson-skip').isVisible()) await action('lesson-skip').click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await action('play').click();
  const sameNode = await trigger.elementHandle();
  await trigger.focus();
  await page.waitForFunction(node => node.isConnected && node === document.activeElement &&
    Number(document.querySelector('[data-scrub]')?.value) > 1, sameNode);
  await open(trigger);
  const t = await app.locator('[data-scrub]').inputValue();
  // Wait longer than the time it would take the scrubber to advance.
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 200)));
  assert.equal(await app.locator('[data-scrub]').inputValue(), t);
  await close.click();
  assert.ok(await sameNode.evaluate(node => node === document.activeElement));
  await action('pin').click();
  const dial = app.locator('.sc-visible [data-param=temperature]');
  while (!await dial.isVisible()) await action('read-next').click();
  await dial.fill('500');
  await action('compare-free').click();
  const values = app.locator('[data-duet-value] [data-unit=speed]');
  assert.equal(await values.count(), 2);
  await open(values.last());
  await close.click();
  await action('close').click();

  // Seed a learner who has finished coaching, then enter a fresh independent
  // round through its normal URL. Looking up notation must earn no help flag.
  if (!await page.evaluate(() => window.__astroLocalAccounts === true)) return;
  await page.evaluate(() => {
    const key = 'astromatika.physics.v1';
    const doc = AstroAccounts.load(key);
    const station = doc.scenes['thermal-particles'];
    AstroAccounts.save(key, {...doc,scenes:{...doc.scenes,'thermal-particles':{
      ...station, guidedDone:true, needsCoach:false, attempts:1, run:null,
    }}});
  });
  await page.goto(new URL('#physics/thermal-particles/mission', base).href);
  await app.locator('.sc-reading [data-unit=speed]').waitFor();
  await open(trigger);
  assert.ok(await card.locator('[data-concept-depth]').isHidden());
  assert.ok(await card.locator('nav').isHidden());
  await close.click();
  const run = await page.evaluate(() => AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles'].run);
  assert.equal(run.guided, false);
  assert.equal(run.helped, false);
}
