import assert from 'node:assert/strict';
import { scienceUnits } from '../science-units.js';
import { scienceTipPreview } from '../science-tip-previews.js';
import { checkAnchoredPreview } from './science-tooltip-play.mjs';

export async function checkUnitReadings(page, base, touch) {
  await page.goto(new URL('#physics/thermal-particles', base).href);
  const app = page.locator('.sc-app');
  const card = page.locator('dialog.concept-card[open]');
  const trigger = app.locator('.sc-reading [data-unit=speed]');
  const close = card.locator('[data-concept-close]');
  const action = name => app.locator('[data-sc="' + name + '"]:visible').first();
  await trigger.waitFor();
  const open = async button => {
    if (touch) await button.tap();
    else await button.press('Enter');
    assert.equal(await card.locator('h2').innerText(), 'מטרים בשנייה');
    assert.equal(await card.locator('.concept-copy').textContent(), scienceTipPreview('unit-speed'));
  };
  const kelvin = app.locator('.sc-reading [data-unit=kelvin]');
  const meaning = scienceTipPreview('unit-kelvin');
  assert.ok(meaning.includes('טמפרטורה') || meaning.includes('חום'), 'Kelvin is explained beyond its name');
  assert.ok(scienceTipPreview('unit-speed').length > 'מטרים בשנייה'.length, 'speed needs an explanation beyond expanding its abbreviation');
  const conversion = /200\s*K\s*=\s*[−-]73\.15\s*°C/;
  const normalized = value => value.replace(/[\u2066-\u2069]/g, '');
  if (!touch) {
    await kelvin.hover();
    const tip = await checkAnchoredPreview(page, kelvin, meaning);
    assert.match(normalized(await tip.locator('.concept-reading').innerText()), conversion);
    // The readout sits at the bottom edge of the desktop instrument.
    const bottomMargin = await kelvin.evaluate(n => innerHeight - n.getBoundingClientRect().bottom);
    if ((await tip.boundingBox()).height > bottomMargin) assert.notEqual(await tip.getAttribute('data-side'), 'below');
    await trigger.hover();
    await checkAnchoredPreview(page, trigger, scienceTipPreview('unit-speed'));
    const speedExample = normalized(await tip.locator('.concept-reading').innerText()).replace(/[,٬]/g, '');
    assert.match(speedExample, /1116/);
    await page.keyboard.press('Escape');
  }
  if (touch) await kelvin.tap();
  else await kelvin.press('Enter');
  await card.waitFor();
  assert.equal(await card.locator('.concept-copy').innerText(), meaning);
  assert.match(normalized(await card.locator('.concept-reading').innerText()), conversion);
  assert.equal(await card.locator('[data-concept-listen]').getAttribute('aria-pressed'), 'false');
  await card.locator('[data-concept-depth]').click();
  assert.match(await card.locator('.concept-copy').innerText(), /273[.]15/);
  if (touch) await close.tap();
  else await close.click();
  await open(trigger);
  const listen = card.locator('[data-concept-listen]');
  const src = await page.evaluate(() => new URL(AstroVoiceLines['tip-unit-speed'].src, location.href).href);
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
  // It lists the drawing beside it, so nothing there may move the drawing on.
  assert.ok(await app.locator('.sc-instrument').isVisible());
  assert.equal(await app.locator('[data-scrub], .sc-tools button').count(), 0);
  await action('close').click();
  await trigger.waitFor();

  if (await action('lesson-skip').isVisible()) await action('lesson-skip').click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await action('play').click();
  const sameNode = await trigger.elementHandle();
  await trigger.focus();
  await page.waitForFunction(node => node.isConnected && node === document.activeElement &&
    Number(document.querySelector('[data-scrub]')?.value) > 1, sameNode);
  if (!touch) {
    await trigger.hover();
    await checkAnchoredPreview(page, trigger, scienceTipPreview('unit-speed'));
    const elapsed = Number(await app.locator('[data-scrub]').inputValue());
    await page.waitForFunction(value => Number(document.querySelector('[data-scrub]').value) > value, elapsed);
    assert.equal(await page.evaluate(() => AstroVoice.active), false, 'passive hover plays no narration');
  }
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
  assert.ok(await card.locator('.concept-reading').isHidden(), 'independent predictions explain units without converting the answer');
  await close.click();
  const run = await page.evaluate(() => AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles'].run);
  assert.equal(run.guided, false);
  assert.equal(run.helped, false);
}
