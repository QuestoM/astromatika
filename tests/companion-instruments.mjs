import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { encounters } from '../companion-encounters.js';

export async function checkInstruments(browser, base) {
  // Each actual area opens its host's set; a visit by a guest keeps both actors available.
  for (const [area, speaker] of Object.entries({
    thinking: 'kepler',
    physics: 'nitza',
    skills: 'roni',
    astronomy: 'lyra',
    classroom: 'luma',
    english: 'pip',
  })) {
    const compact = speaker === 'pip' || speaker === 'luma';
    const page = await newSignedInPage(browser, base, {
      viewport: compact ? { width: 320, height: 480 } : { width: 1280, height: 800 },
      reducedMotion: 'reduce',
      hasTouch: compact,
    });
    try {
      await page.goto(base + '#area/' + area);
      const figure = page.locator('.crew-appearance[data-area="' + area + '"] .crew-face[data-pal-open]');
      await figure.waitFor();
      // The name provides a keyboard route to the same instrument.
      if (speaker === 'lyra') {
        await page.locator('.crew-appearance .pal-name').press('Enter');
        await page.locator('[data-pal-encounter="lyra"]').press('Enter');
      } else if (compact) await figure.tap();
      else await figure.click();
      const panel = page.locator('.pal-dialog[open].pal-at-bench');
      await panel.waitFor();
      const record = encounters[speaker];
      assert.match(await panel.getByRole('heading').innerText(), new RegExp(record.title));
      const canvas = panel.locator('canvas');
      const observedBefore = await canvas.evaluate((el) => el.toDataURL());
      const face = panel.locator('.pal-actor-face');
      await face.evaluate((el) => el.decode());
      if (speaker === 'nitza') {
        // Both dolls start at the ends. Slide the blue doll in by one seat.
        const bounds = await canvas.boundingBox();
        const x = (world) => bounds.x + (bounds.width * world) / 640;
        const y = bounds.y + (bounds.height * 112) / 235;
        await page.mouse.move(x(574), y);
        await page.mouse.down();
        await page.mouse.move(x(526), y, { steps: 4 });
        await page.mouse.up();
        assert.equal(await panel.getByRole('slider').inputValue(), '2');
      } else if (speaker === 'luma') {
        const bounds = await canvas.boundingBox();
        await canvas.tap({ position: { x: (bounds.width * 277) / 640, y: (bounds.height * 23) / 235 } });
        assert.equal(await panel.getByRole('slider').inputValue(), '4');
      } else if (record.states) {
        const input = panel.getByRole('slider');
        await input.focus();
        await input.press('Home');
        for (let i = 0; i < record.target; i++) await input.press('ArrowRight');
      } else if (speaker === 'roni') {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await panel.getByRole('button', { name: 'לשדר אות' }).press('Enter');
        await panel.getByText('התחנה הקרובה קלטה. האות ממשיך.', { exact: true }).waitFor();
        await panel.getByText('1 · התחנה הקרובה קלטה. 2 · התחנה הרחוקה קלטה.', { exact: true }).waitFor();
        await page.emulateMedia({ reducedMotion: 'reduce' });
      } else {
        await panel.getByRole('button', { name: 'FISH', exact: true }).tap();
        assert.match(await panel.locator('output').innerText(), /starfish/);
      }
      assert.equal(await panel.getAttribute('data-pal-line'), 'encounter-' + speaker + '-notice');
      assert.equal(await panel.locator('.pal-directions').innerText(), record.notice);
      assert.notEqual(await canvas.evaluate((el) => el.toDataURL()), observedBefore);
      assert.match(await face.getAttribute('src'), /crew-gestures/);
      const fit = await panel.evaluate(
        (el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1
      );
      assert.ok(fit, 'whole set and its controls fit for ' + speaker);
      if (speaker === 'pip') {
        for (const word of ['LIGHT', 'FRUIT']) {
          await panel.getByRole('button', { name: word, exact: true }).tap();
          assert.equal(await panel.getAttribute('data-pal-line'), 'encounter-pip-' + word.toLowerCase());
        }
        assert.match(await panel.locator('output').innerText(), /starfruit/);
      }
      const next = panel.locator('.pal-next');
      await next.click();
      if (speaker === 'nitza') {
        const seat = panel.getByRole('slider');
        await seat.press('Home');
        assert.equal(await next.isVisible(), false);
        await seat.press('ArrowRight');
        assert.equal(await panel.getAttribute('data-pal-line'), 'encounter-nitza-half');
        await next.click();
        assert.equal(await seat.inputValue(), '0');
        await seat.press('ArrowRight');
        assert.equal(await panel.locator('.pal-lab').getAttribute('href'), '#physics/lever-balance');
        assert.match(await panel.locator('output').innerText(), /מאוזנת/);
      } else if (speaker === 'roni') {
        await panel.locator('.pal-send').click();
      } else if (speaker === 'pip') {
        await panel.getByRole('button', { name: 'FISH', exact: true }).tap();
        assert.equal(await next.isVisible(), false);
        await panel.getByRole('button', { name: 'LIGHT', exact: true }).tap();
        assert.match(await panel.locator('output').innerText(), /starlight/);
      } else {
        const input = panel.getByRole('slider');
        await input.press('Home');
        if (speaker !== 'lyra') {
          await input.press('ArrowRight');
          await input.press('ArrowRight');
        }
      }
      const result = {kepler:'twice', nitza:'solved', roni:'back', lyra:'finger', luma:'marked', pip:'skyline'}[speaker];
      assert.equal(await panel.getAttribute('data-pal-line'), 'encounter-' + speaker + '-' + result);
      assert.equal(await panel.locator('.pal-directions').innerText(), record[result]);
      assert.ok(await panel.evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1),
        'the full follow-up fits for ' + speaker);
      if (process.env.CREW_SCREENSHOTS)
        await panel.screenshot({ path: process.env.CREW_SCREENSHOTS + '/' + speaker + '.png' });
      await panel.getByRole('button', { name: 'סגירת השיחה' }).click();
      await panel.waitFor({ state: 'detached' });
      const trigger = speaker === 'lyra' ? page.locator('.crew-appearance .pal-name') : figure;
      assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);
      assert.equal(
        await page.evaluate(() => window.AstroAccounts.load('astromatika.secrets.v1')?.found?.length ?? 0),
        0
      );
      if (speaker === 'nitza') {
        // Regression: the journey action must show actual progress for this
        // station, not one of the character's collectible stories.
        await page.goto(base + '#physics/map/1/thermal-particles');
        const talk = page.locator('.voy-guide .pal-name');
        await talk.press('Enter');
        const dialog = page.locator('dialog.pal-dialog[open]');
        await dialog.locator('.pal-progress').click();
        assert.equal(await dialog.locator('.pal-tally').innerText(), '0 מתוך 30 חותמי חקר');
        assert.match(await dialog.locator('.pal-milestone').innerText(), /חותם אחד/);
        const destination = dialog.locator('.pal-itinerary .pal-next');
        const launch = page.locator('[data-journey-launch]');
        assert.match(await destination.innerText(), /תא החלקיקים/);
        assert.equal(await destination.getAttribute('href'), await launch.getAttribute('href'));
        await destination.click();
        await page.waitForURL('**/#physics/thermal-particles*');
        await dialog.waitFor({state:'detached'});
      }
    } finally {
      await page.close();
    }
  }
}
