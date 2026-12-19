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
      // Exercise the explicit opt-out and manual play controls in this journey.
      if (localStorage.getItem('astromatika.audio.follow.v1') === null)
        localStorage.setItem('astromatika.audio.follow.v1', '0');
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
      if (speaker === 'kepler') {
        await page.waitForTimeout(250);
        assert.equal(requests.length, 0, 'An explicit opt-out stays quiet and downloads no recordings');
      }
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
          return !audio.paused && audio.currentTime > 0 && new URL(audio.currentSrc).pathname.endsWith('/' + expected + '.mp3');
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
    assert.doesNotMatch(await page.evaluate(() => AstroVoice.notice), /Chrome/, 'A missing file is not a codec issue');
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
  await checkMissingMP3(browser, base);
  await checkDeviceReader(browser, base);
}

// Even when the OS offers a Hebrew voice, an automatic explanation is a real
// recording. A separate, reachable action can read the exact changing values.
export async function checkDeviceReader(browser, base) {
  const page = await newSignedInPage(browser, base, {viewport:{width:320,height:480},hasTouch:true});
  try {
    await page.addInitScript(() => {
      window.said = [];
      Object.defineProperty(window, 'speechSynthesis', {configurable:true,value:{
        getVoices:()=>[{lang:'he-IL',localService:true}],
        speak:utterance=>window.said.push(utterance.text), cancel(){}
      }});
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text=text; } };
    });
    await page.goto(base+'#area/thinking');
    await page.locator('academy-header .av-play img[data-speaker=kepler]').waitFor();
    await page.mouse.click(1,1);
    const guide = await page.evaluate(() => new URL(AstroVoiceLines['five-phase-equation'].src,location.href).href);
    const request = page.waitForResponse(r=>r.url()===guide && r.ok());
    await page.evaluate(()=>AstroVoice.setNarration({id:'dynamic',speaker:'kepler',
      guideId:'five-phase-equation',text:'המספר שבחרת הוא תשע.'}));
    await request;
    const controls = page.locator('academy-header academy-voice');
    const device = controls.getByRole('button',{name:'הקראה בקול המכשיר'});
    assert.equal(await device.count(),0);
    assert.deepEqual(await page.evaluate(()=>window.said),[]);
    const play=controls.locator('.av-play');
    await play.tap();
    await play.tap();
    await device.tap();
    assert.deepEqual(await page.evaluate(()=>window.said),['המספר שבחרת הוא תשע.']);
    assert.equal(await device.count(),0);
    await controls.locator('.av-mute').tap();
    assert.equal(await page.evaluate(()=>AstroVoice.active),false);
  } finally { await page.close(); }
}

async function checkMissingMP3(browser, base) {
  const page = await newSignedInPage(browser, base, { viewport:{width:320,height:480} });
  try {
    await page.addInitScript(() => {
      const native = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function(type) {
        return type === 'audio/mpeg' ? '' : native.call(this, type);
      };
      Object.defineProperty(window, 'speechSynthesis', {value:undefined, configurable:true});
    });
    await page.goto(base + '#area/thinking');
    const controls = page.locator('academy-header academy-voice');
    const notice = controls.locator('.av-notice');
    const mute = controls.locator('.av-mute');
    await controls.locator('img[data-speaker="kepler"]').waitFor();
    await mute.click();
    await mute.click();
    assert.equal(await notice.isVisible(), false);
    await controls.locator('.av-play').click();
    await notice.waitFor();
    assert.match(await notice.textContent(), /לעדכן.*Chrome/);
    assert.ok(await notice.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
    await notice.getByRole('button').click();
    assert.equal(await notice.isVisible(), false);
    assert.ok(await controls.locator('.av-play').evaluate(button => button === document.activeElement));
  } finally { await page.close(); }
}

async function checkComicContinuation(page, go, waitFor) {
  const main = 'comic-nitza-1', options = main + '-pick';
  const button = id => page.locator('[data-cb="'+id+'"]');
  const mute = page.locator('academy-header .av-mute');
  // Re-deliver the native handler saved from a previous clip. A late completion
  // must not start old options or clear the currently playing reply.
  const rememberEnd = () => page.evaluate(() => {
    if (typeof window.currentReader.onended !== 'function') throw Error('No completion handler for this recording');
    window.previousComicEnd = window.currentReader.onended;
  });
  async function checkLateEnd() {
    const unchanged = await page.evaluate(() => {
      const reader = window.currentReader;
      const before = [reader.src, reader.paused, AstroVoice.active, reader.onended];
      window.previousComicEnd.call(reader, new Event('ended'));
      const after = [reader.src, reader.paused, AstroVoice.active, reader.onended];
      return before.every((value, i) => value === after[i]);
    });
    assert.equal(unchanged, true, 'A late comic recording changed the current voice or player');
  }

  await go('comics/nitza/1');
  await page.locator('.cb-reader[data-stage="read"]').waitFor();
  await waitFor(main);
  // Reading aloud follows the story directly into its visible outcome.
  // Only opening the branch menu should announce a numbered pair of choices.
  await waitFor(main+'-a',25000);
  assert.equal(await button('a').count(),0);
  await rememberEnd();
  await button('choose').click();
  await waitFor(options);
  await checkLateEnd();
  const spokenOptions = await page.evaluate(id => AstroVoiceLines[id].text, options);
  for (const id of ['a','b']) assert.ok(spokenOptions.includes((await button(id).innerText()).trim()));
  await rememberEnd();
  await button('a').click();
  await waitFor(main + '-a');
  await checkLateEnd();

  await button('choose').click();
  await waitFor(options);
  await rememberEnd();
  await button('b').click();
  await waitFor(main + '-b');
  await checkLateEnd();

  await button('choose').click();
  await waitFor(options);
  await rememberEnd();
  await mute.click();
  assert.equal(await page.evaluate(() => AstroVoice.muted && window.currentReader.paused), true);
  await checkLateEnd();

  await mute.click();
  await waitFor(options);
  await rememberEnd();
  await page.locator('.cb-mast a[href="#comics"]').click();
  await waitFor('comic-library');
  await checkLateEnd();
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
    const waitFor = async (id, timeout = 8000) => {
      await page.waitForFunction(key => {
        const src = new URL(window.AstroVoiceLines[key].src, location.href).href;
        return window.heard.at(-1) === src && !window.currentReader.paused;
      }, id, {timeout});
    };
    const go = route => page.evaluate(hash => { window.heard = []; location.hash = hash; }, route);
    await page.goto(base+'#area/english');
    // A clean browser profile can require one ordinary gesture. Wait for
    // playback or its refusal first and leave the voice controls untouched.
    await page.waitForFunction(() => window.heard.length ||
      document.querySelector('academy-header .av-label')?.textContent === 'להשמעה');
    if (!await page.evaluate(() => window.heard.length)) await page.keyboard.press('Tab');
    await waitFor('area-english');
    assert.equal(await follow.getAttribute('aria-checked'), 'true');

    // Crossing a landmark leaves the area welcome alone. Dwelling or moving
    // between pins with the keyboard reads the description actually on screen.
    const vocabulary = page.locator('[data-pin-cue="map-pin-english-vocabulary"]');
    await page.evaluate(() => { window.heard = []; });
    await vocabulary.hover();
    await page.mouse.move(0,0);
    await page.waitForTimeout(700);
    assert.deepEqual(await page.evaluate(() => window.heard), []);
    await vocabulary.hover();
    await waitFor('map-pin-english-vocabulary');
    await vocabulary.focus();
    await vocabulary.press('ArrowLeft');
    await waitFor('map-pin-english-instructions');
    if (['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname))
      await checkComicContinuation(page, go, waitFor);
    await go('area/classroom');
    await waitFor('area-classroom');
    const measurement = page.locator('[data-pin-cue="map-pin-classroom-measurement"]');
    await measurement.hover();
    await go('area/skills');
    await waitFor('area-skills');
    await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => window.heard.length), 1, 'Leaving the map cancels a pending landmark');
    await page.mouse.move(0,0);

    for (const [route,id] of [
      ['physics/map/trail','voyage-physics-trail'], ['physics/thermal-particles','tour-thermal-particles-intro'],
      ['astronomy/map/trail','voyage-astronomy-trail'], ['five','five-road-trail'], ['five/balance','five-levels'],
      ['area/thinking/math','journey-math'], ['english-vocabulary','vocabulary-pip-city'],
    ]) {
      await go(route);
      await waitFor(id);
      assert.equal(await page.evaluate(()=>window.heard.length),1, route);
      if (route === 'five') {
        const second = page.locator('[data-ft-stop="2"]');
        await second.click();
        await waitFor('five-pin-linear-1');
        await second.press('ArrowLeft');
        await waitFor('five-pin-linear-2');
        const text = await page.locator('.ft-brief p').textContent();
        assert.equal(text, await page.evaluate(() => window.AstroVoiceLines['five-pin-linear-2'].text));
      }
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
    await page.keyboard.press('Tab');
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
    await page.reload();
    await follow.waitFor({state:'attached'});
    assert.equal(await follow.getAttribute('aria-checked'),'false');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(()=>window.heard),[],'Opt-out survives a reload');
  } finally { await page.close(); }
}
