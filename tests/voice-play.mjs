import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';

export async function checkVoice(browser, base) {
  const page = await newSignedInPage(browser, base, { viewport: {width: 375, height: 667}, reducedMotion: 'reduce' });
  try {
    const errors = [], requests = [];
    page.on('request', req => { if (/\/assets\/(voices|guides)\//.test(req.url())) requests.push(req.url()); });
    page.on('pageerror', error => errors.push(error.message));
    // Observe real HTMLMediaElement playback even though the player doesn't add it to the DOM.
    await page.addInitScript(() => {
      const RealAudio = window.Audio;
      window.Audio = class extends RealAudio {
        constructor(...args) { super(...args); window.testAcademyAudio = this; }
      };
    });
    const hdr = page.locator('academy-header academy-voice');
    for (const [route, speaker, secret] of [
      ['area/thinking','kepler','folded-fox'], ['area/english','pip','fire-fly'], ['area/classroom','luma','moon-stone'],
      ['area/skills','roni','echo-dial'], ['physics','nitza','two-suns'], ['astronomy','lyra','queens-crown'],
    ]) {
      await page.goto(base + '#' + route);
      await page.waitForFunction(() => !document.querySelector('main[aria-busy]'));
      await hdr.locator('img[data-speaker="' + speaker + '"]').waitFor();
      if (speaker === 'kepler') assert.equal(requests.length, 0, 'A first visit is quiet and downloads no recordings');
      await hdr.locator('.av-play').click();
      await page.waitForFunction(() => window.testAcademyAudio?.currentTime > 0 && !window.testAcademyAudio?.paused);
      const recording = route.startsWith('area/') ? route.replace('/', '-') : 'voyage-' + route + '-1';
      assert.equal(await page.evaluate(() => window.testAcademyAudio.currentSrc),
        await page.evaluate(id => new URL(window.AstroVoiceLines[id].src, location.href).href, recording));
      await hdr.locator('.av-mute').click();
      assert.equal(await page.evaluate(() => window.testAcademyAudio.paused), true);
      assert.equal(await hdr.locator('.av-mute').getAttribute('aria-pressed'), 'true');

      await page.locator('[data-secret-clue="' + secret + '"]').click();
      const find = page.locator('.ss-dialog[open]');
      await find.locator('[data-speaker="' + speaker + '"]').waitFor();
      assert.equal(await page.evaluate(() => window.testAcademyAudio.paused), true);
      async function hear(id) {
        await find.locator('.av-play').click();
        await page.waitForFunction(expected => {
          const audio = window.testAcademyAudio;
          return !audio.paused && audio.currentTime > 0 && audio.currentSrc.endsWith('/' + expected + '.mp3');
        }, id);
      }
      await hear('secret-' + secret);
      if (secret === 'two-suns') {
        await find.locator('[data-channel="red"]').click();
        await find.locator('[data-channel="green"]').click();
        await find.locator('[data-ss-action="check"]').click();
        await find.locator('[data-ss-action="replay"]').waitFor();
        await hear('secret-' + secret + '-discovery');
      }
      await find.locator('.av-mute').click();
      assert.equal(await page.evaluate(() => window.testAcademyAudio.paused), true);
      await find.locator('[data-ss-action="close"]').click();
      await hdr.locator('.av-mute[aria-pressed=true]').waitFor();
    }
    // Optional physical feedback shares the narration player's mute and interruption rules.
    await page.evaluate(() => window.AstroVoice.setNarration({id:'encounter-kepler-notice',speaker:'kepler',auto:false}));
    assert.equal(await page.evaluate(() => window.AstroVoice.effect('encounter-kepler')), false);
    await page.evaluate(() => window.AstroVoice.setFollow(true));
    assert.equal(await page.evaluate(() => window.AstroVoice.effect('encounter-kepler')), false, 'Voice gets priority');
    await page.evaluate(() => window.AstroVoice.stop());
    assert.equal(await page.evaluate(() => window.AstroVoice.effect('encounter-kepler')), true);
    await page.waitForFunction(() => window.testAcademyAudio.currentSrc.includes('/assets/sounds/encounter-kepler.')
      && window.testAcademyAudio.currentTime > 0);
    await hdr.locator('.av-mute').click();
    assert.equal(await page.evaluate(() => window.testAcademyAudio.paused), true);
    await page.evaluate(() => window.AstroVoice.setFollow(false));
    await page.reload();
    await page.locator('.sc-map').waitFor();
    await hdr.locator('img[data-speaker="lyra"]').waitFor();
    await hdr.locator('.av-mute[aria-pressed=true]').waitFor();
    // During an Azure rollout, the Pages URL may briefly precede the
    // corresponding Pages deployment. Exercise the backup with real audio.
    const backup = await page.evaluate(() => {
      const line = window.AstroVoiceLines.knowledge;
      window.AstroVoiceLines = Object.freeze({ ...window.AstroVoiceLines,
        'rollout-test': { ...line, src: './rollout-test-primary.mp3', backupSrc: line.src } });
      window.AstroVoice.setNarration({ id: 'rollout-test', speaker: line.speaker });
      return new URL(line.src, location.href).href;
    });
    await hdr.locator('.av-play').click();
    await page.waitForFunction(url => {
      const audio = window.testAcademyAudio;
      return !audio.paused && audio.currentSrc === url && audio.currentTime > 0;
    }, backup);
    await hdr.locator('.av-mute').click();
    await page.goto(base + 'math.html?world=0');
    const panel = page.locator('dialog[open]');
    await panel.locator('academy-voice .av-play').click();
    await page.waitForFunction(() => !window.testAcademyAudio.paused);
    await panel.locator('[data-level="0"]').click();
    const flight = page.locator('.flight-dialog[open]');
    await flight.locator('academy-voice .av-mute').click();
    assert.equal(await page.evaluate(() => window.AstroVoice.muted), true);
    assert.equal(await page.evaluate(() => window.testAcademyAudio.paused), true);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
