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
        constructor(...args) {
          super(...args);
          window.testAcademyAudio = this;
          const captureMirror = event => {
            if (event.type === 'playing' && this.currentSrc.includes('/encounter-kepler-notice')) {
              window.testMirrorSpoke = true;
            }
            if (!this.currentSrc.includes('/assets/sounds/encounter-kepler.')) return;
            window.testMirrorSound = {event:event.type, src:this.currentSrc, error:this.error?.message};
            window.testMirrorPlayer = this;
          };
          this.addEventListener('playing', captureMirror);
          this.addEventListener('error', captureMirror);
        }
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
    // Open the mirror as a learner and slide it until the wings meet. Listen for the
    // native playback event before the key press so a short sound can finish in CI.
    await page.goto(base + '#area/thinking');
    const tools = page.locator('academy-header .ac-trigger');
    await tools.click();
    await page.locator('#voice-follow').click();
    assert.equal(await page.evaluate(() => window.AstroVoice.follow), true);
    assert.equal(await page.evaluate(() => window.AstroVoice.effect('encounter-kepler')), false, 'Voice gets priority');
    await page.locator('.crew-appearance[data-area="thinking"] img[data-pal-open="kepler"]').click();
    const mirror = page.locator('.pal-dialog[open].pal-at-bench');
    await mirror.getByRole('slider').waitFor();
    await mirror.getByRole('slider').press('Home');
    assert.equal(await mirror.getAttribute('data-pal-line'), 'encounter-kepler-notice');
    const started = await (await page.waitForFunction(() => window.testMirrorSound)).jsonValue();
    assert.equal(started.event, 'playing', started.error || started.src);
    await mirror.locator('.av-mute').click();
    assert.equal(await page.evaluate(() => window.testMirrorPlayer.paused), true);
    assert.equal(await page.evaluate(() => window.testMirrorPlayer.onended), null, 'Mute clears queued speech');
    assert.equal(await page.evaluate(() => !!window.testMirrorSpoke), false);
    assert.equal(await page.evaluate(() => window.AstroVoice.effect('encounter-kepler')), false, 'Global mute');
    assert.equal(await page.evaluate(() => {
      window.AstroVoice.setFollow(true);
      window.AstroVoice.stop();
      window.AstroCrew.quietMode(true);
      return window.AstroVoice.effect('encounter-kepler');
    }), false, 'Quiet companions');
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

// Verify the persistent option through real playback, including a transition
// within a game and cancellation of delayed work when the child moves on.
export async function checkFollow(browser, base) {
  const page = await newSignedInPage(browser, base, { viewport: {width:1366,height:768}, reducedMotion:'reduce' });
  try {
    await page.addInitScript(() => {
      const Native = Audio;
      window.heard = [];
      window.Audio = class extends Native {
        constructor(...args) {
          super(...args);
          this.addEventListener('playing', () => {
            window.heard.push(this.currentSrc);
            window.currentReader = this;
          });
        }
      };
    });
    const header = page.locator('academy-header');
    const follow = header.locator('.av-follow');
    const mute = header.locator('.av-mute');
    const waitFor = async id => {
      await page.waitForFunction(key => {
        const src = new URL(window.AstroVoiceLines[key].src, location.href).href;
        return window.heard.at(-1) === src && !window.currentReader.paused;
      }, id, {timeout:8000});
    };
    const go = route => page.evaluate(hash => { window.heard = []; location.hash = hash; }, route);
    await page.goto(base+'#area/english');
    await follow.click();
    await waitFor('area-english');
    assert.equal(await follow.getAttribute('aria-checked'), 'true');
    for (const [route,id] of [
      ['physics/map/trail','voyage-physics-trail'], ['physics/thermal-particles','tour-thermal-particles-intro'],
      ['astronomy/map/trail','voyage-astronomy-trail'], ['five','five-road-trail'], ['five/balance','five-levels'],
      ['area/thinking/math','journey-math'], ['english-vocabulary','vocabulary-pip-city'],
    ]) {
      await go(route);
      await waitFor(id);
      assert.equal(await page.evaluate(()=>window.heard.length),1, route);
    }
    await page.evaluate(() => {
      const voice = window.AstroVoice;
      window.heard = [];
      voice.setNarration({id:'area-english',speaker:'pip'});
      voice.setNarration({id:'area-thinking',speaker:'kepler'});
      voice.setNarration({id:'log',speaker:'kepler'});
    });
    await waitFor('log');
    assert.equal(await page.evaluate(()=>window.heard.length),1, 'Only the last screen plays');
    await mute.click();
    assert.equal(await page.evaluate(()=>window.currentReader.paused),true);
    await go('typing');
    await page.waitForTimeout(350);
    assert.deepEqual(await page.evaluate(()=>window.heard),[]);
    await page.setViewportSize({width:375,height:667});
    await header.locator('.ac-trigger').click();
    const setting = page.locator('#voice-follow');
    assert.equal(await setting.getAttribute('aria-checked'),'false');
    await setting.click();
    await waitFor('typing-ready-0');
    await page.reload();
    await waitFor('typing-ready-0');
    await header.locator('.av-play').click();
    assert.equal(await page.evaluate(()=>window.currentReader.paused),true);
    await go('area/skills');
    await waitFor('area-skills');
    await page.evaluate(() => {
      const voice = window.AstroVoice;
      window.heard = [];
      const transient = {};
      voice.setNarration({id:'area-physics',speaker:'nitza'},transient);
      voice.clearLayer(transient);
    });
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(()=>window.heard),[],'Closing a sheet cancels its reading without replaying the previous screen');
    await header.locator('.ac-trigger').click();
    await setting.click();
    assert.equal(await page.evaluate(()=>window.AstroVoice.follow),false);
    await go('area/english');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(()=>window.heard),[]);
  } finally { await page.close(); }
}
