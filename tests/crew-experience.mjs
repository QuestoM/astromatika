import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { checkInstruments } from './companion-instruments.mjs';
import { companionLines } from '../companion-lines.js';

export async function checkCrew(browser, base) {
  await checkInstruments(browser,base);
  const page = await newSignedInPage(browser, base, {
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  try {
    await page.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.crewPlayEvents = [];
      window.Audio = class extends NativeAudio {
        constructor(...args) {
          super(...args);
          this.addEventListener('playing', () => window.crewPlayEvents.push(this.currentSrc));
        }
      };
    });
    await page.goto(base + '#home');
    const hostPortraits = page.locator('.st-card .st-cast-portrait');
    await hostPortraits.first().waitFor();
    const sources = await hostPortraits.evaluateAll(async (portraits) => {
      await Promise.all(portraits.map((img) => img.decode()));
      return portraits.map((img) => new URL(img.src).pathname.split('/').pop());
    });
    assert.deepEqual(
      new Set(sources),
      new Set([
        'crew-kepler.webp',
        'crew-roni.webp',
        'crew-luma.webp',
        'crew-pip.webp',
        'crew-nitza.webp',
        'crew-lyra.webp',
      ]),
    );
    // Each map portrait greets once on focus or hover. At rest the crew takes no motion budget.
    await page.emulateMedia({reducedMotion: 'no-preference'});
    const greetings = new Set();
    for (const host of await hostPortraits.all()) {
      await host.hover();
      const style = await host.evaluate(img => {
        const css = getComputedStyle(img);
        return {name: css.animationName, times: css.animationIterationCount, pose: css.getPropertyValue('--lean')};
      });
      assert.equal(style.name, 'crew-hello');
      assert.equal(style.times, '1');
      greetings.add(style.pose);
    }
    assert.equal(greetings.size, 6);
    await page.mouse.move(0, 0);
    await page.emulateMedia({reducedMotion: 'reduce'});
    const meet = async (area) => {
      await page.goto(base + '#area/' + area);
      const character = page.locator('[data-area-host="' + area + '"] .crew-appearance');
      await character.waitFor();
      await character.locator('.crew-face').evaluate((img) => img.decode());
      return character;
    };
    for (const [area, speaker] of [
      ['skills', 'roni'],
      ['classroom', 'luma'],
      ['english', 'pip'],
    ]) {
      const first = await meet(area);
      assert.equal(await first.getAttribute('data-speaker'), speaker);
      assert.equal(await first.getAttribute('data-visit'), 'host');
      assert.equal(
        await first.locator('.crew-face').evaluate((img) => getComputedStyle(img).animationName),
        'none',
      );
    }
    assert.equal(await (await meet('skills')).getAttribute('data-visit'), 'host');
    const visit = await meet('classroom');
    assert.equal(await visit.getAttribute('data-visit'), 'guest');
    assert.equal(await visit.locator('.crew-home-face').count(), 1);
    const guestName = await visit.locator('.crew-copy b').innerText();
    await page.reload();
    await page.locator('.crew-appearance[data-visit=guest]').waitFor();
    assert.equal(await page.locator('.crew-copy b').innerText(), guestName);
    const talk = page.locator('.crew-appearance[data-visit=guest] .pal-name');
    await talk.press('Enter');
    const chat = page.locator('.pal-dialog[open]');
    const speaker = await chat.getAttribute('data-speaker');
    async function selected() {
      const id = await chat.getAttribute('data-pal-line');
      const record = companionLines.find(item => item.id === id && item.character === speaker);
      assert.ok(record, 'the guest uses their own notebook and voice');
      assert.equal(await chat.locator('.pal-bubble').innerText(), record.text);
      return record;
    }
    assert.ok(await selected());
    const pocket = chat.locator('button[data-pal-kind=pocket]');
    await pocket.click();
    const first = await selected();
    assert.equal(first.kind, 'pocket');
    await chat.locator('.pal-avatar').evaluate(img => img.decode());
    assert.ok((await chat.locator('.pal-avatar').getAttribute('src')).includes('crew-gestures/' + speaker));
    await page.waitForFunction(id => window.crewPlayEvents.some(src => src.includes('/' + id + '.')), first.id);
    await chat.locator('academy-voice .av-mute').click();
    const plays = await page.evaluate(() => window.crewPlayEvents.length);
    await pocket.click();
    assert.notEqual((await selected()).id, first.id);
    assert.equal(await chat.locator('.av-mute').getAttribute('aria-pressed'), 'true');
    assert.equal(await chat.locator('.av-play').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => window.crewPlayEvents.length), plays);
    assert.equal(await chat.locator('.pal-avatar').evaluate(img => getComputedStyle(img).animationName), 'none');
    await page.keyboard.press('Escape');
    await chat.waitFor({ state: 'detached' });
    assert.equal(await talk.evaluate(button => document.activeElement === button), true);
    await page.goto(base + '#home');
    await page.locator('.ac-trigger').click();
    const preference = page.getByRole('switch', { name: 'בדיחות וביקורי אורחים' });
    await preference.click();
    await page.locator('.ac-trigger').click();
    assert.equal(await preference.getAttribute('aria-checked'), 'false');
    await page.reload();
    await page.emulateMedia({reducedMotion: 'no-preference'});
    const quiet = await meet('skills');
    assert.equal(await quiet.locator('[data-pal-open]').count(), 0);
    assert.equal(await quiet.locator('.crew-face').evaluate(img => getComputedStyle(img).animationName), 'none');
    assert.equal(await quiet.getAttribute('data-visit'), 'host');
    assert.equal(await quiet.locator('.crew-copy span').count(), 0);
    await page.goto(base + 'brand.html#crew');
    await page.waitForFunction(() => document.querySelector('#book-index')?.value === 'crew');
    assert.equal(
      await page
        .locator('template[data-chapter="crew"]')
        .evaluate((t) => t.content.querySelectorAll('img[src*="crew-"]').length),
      6,
    );
  } finally {
    await page.close();
  }
}
