import { subjects } from '../game-directory.js';
import { checkDailyTrail, checkHomeFeature } from './home-feature-play.mjs';
import { checkParents } from './parents-play.mjs';
import { checkMind } from './mind-play.mjs';
import { checkBody } from './body-play.mjs';
import { checkDialogue } from './dialogue-play.mjs';
import { checkPhoneObservation } from './physics-observations-play.mjs';
import { checkConceptHelp } from './science-concepts-play.mjs';
import { checkCompactTransferTargets } from './science-prediction-play.mjs';
import { checkScienceJourneys } from './science-journey-play.mjs';
import { checkPassportArt } from './passport-art-play.mjs';
import { scienceFieldNotes } from '../science-field-notes.js';
import { checkTimesRoom } from './times-play.mjs';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium, webkit, devices } from 'playwright';
import { checkVocabulary } from './vocabulary-play.mjs';
import { checkDiscoveries } from './discovery-play.mjs';
import { checkKnowledge } from './knowledge-play.mjs';
import { checkFiveTransfer } from './five-transfer-play.mjs';
import { checkFiveRoad } from './five-road-play.mjs';
import { checkPracticeRoom } from './practice-play.mjs';
import { checkFiveInstruments } from './five-instruments-play.mjs';
import { checkFiveWalkthrough } from './five-walkthrough-play.mjs';
import { checkFeelings } from './feelings-play.mjs';
import { checkMiddot } from './middot-play.mjs';

const root = new URL('../', import.meta.url);
const fileTypes = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
  json: 'application/json',
};

async function serve() {
  const server = createServer(withSignedInAccounts(async (req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (!/^(?:assets\/(?:(?:voices|knowledge|guides|sounds|journeys|english-town|passport|field-atlas|constellations|crew-gestures|comic|dialogue\/(?:runway|midnight|scoop|radio|balloon|frame|words)(?:\/(?:it|en))?|vendor\/(?:fflate|ogl|anime|whisper))\/)?)?[\w.-]+$/.test(name)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(new URL(name, root));
      res
        .writeHead(200, {
          'Content-Type': fileTypes[name.split('.').at(-1)] || 'application/octet-stream',
        })
        .end(body);
    } catch {
      res.writeHead(404).end();
    }
  }));
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  return server;
}
const afterLayout = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
async function fits(page, label, scope = 'main') {
  await afterLayout(page);
  const failures = await page.evaluate((scope) => {
    const vv = window.visualViewport,
      r = {
        left: vv.offsetLeft,
        top: vv.offsetTop,
        right: vv.offsetLeft + vv.width,
        bottom: vv.offsetTop + vv.height,
      };
    const bad = [],
      main = document.querySelector(scope);
    if (!main) return ['missing ' + scope];
    if (
      document.documentElement.scrollWidth > innerWidth + 1 ||
      document.documentElement.scrollHeight > innerHeight + 1
    )
      bad.push('document overflow');
    for (const el of main.querySelectorAll(
      'button:not(:disabled),a[href],input:not([type="hidden"]),select,textarea,.ty-reader,.sc-reading,.mi-progress,.rq-visible,#book-page',
    )) {
      if (
        el.closest('template,[inert],[aria-hidden="true"],[hidden]') ||
        getComputedStyle(el).visibility === 'hidden'
      )
        continue;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const name =
        el.getAttribute('aria-label') || el.textContent.trim().slice(0, 35) || el.className;
      if (
        b.left < r.left - 1 ||
        b.top < r.top - 1 ||
        b.right > r.right + 1 ||
        b.bottom > r.bottom + 1
      )
        bad.push('outside visible viewport: ' + name);
      if (
        el.matches('button,a,input,select,textarea') &&
        !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
      )
        bad.push('tap intercepted: ' + name);
    }
    return bad;
  }, scope);
  assert.deepEqual(failures, [], label);
}
// Headless mobile profiles do not show an operating-system keyboard. Exercise the
// browser's visualViewport resize consumer while the layout viewport stays put.
async function keyboardViewport(page, height) {
  await page.evaluate((value) => {
    const vv = window.visualViewport;
    if (value === null) delete vv.height;
    else Object.defineProperty(vv, 'height', { configurable: true, get: () => value });
    vv.dispatchEvent(new Event('resize'));
  }, height);
  await afterLayout(page);
}
async function nativeText(page, field, text) {
  await field.tap();
  assert.ok(
    await field.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize) >= 16),
    'phone text input should remain readable while focused',
  );
  await page.keyboard.insertText(text);
}
const tap = (page, selector) =>
  page
    .locator(selector + ':visible')
    .first()
    .tap();
async function findOnPages(page, selector, nextSelector) {
  for (let i = 0; i < 36; i++) {
    const target = page.locator(selector + ':visible').first();
    if (await target.isVisible()) return target;
    const next = page.locator(nextSelector + ':visible').first();
    assert.ok(
      (await next.isVisible()) &&
        (await next.isEnabled()) &&
        (await next.getAttribute('aria-disabled')) !== 'true',
      'not reachable: ' + selector,
    );
    await next.tap();
  }
  throw new Error('pager did not converge for ' + selector);
}
async function openHelp(page, label) {
  await tap(page, 'academy-header .ac-trigger');
  await fits(page, 'open game tools', 'academy-header .ac-menu');
  await page.getByRole('button', { name: label, exact: true }).tap();
}
async function inspectHome(page, base) {
  await page.goto(base + '#home');
  await page.waitForFunction(() => window.AstroAccounts?.readyToPlay(), undefined, {timeout:30_000});
  await page.locator('[data-show-topics]').waitFor();
  await afterLayout(page);
  const primary = page.locator('.st-home-view .home-stage .st-jump');
  assert.equal(await primary.count(), 1, 'one starting suggestion');
  assert.equal(await page.locator('.learning-desk').count(), 0, 'no separate game desk');
  assert.equal(await page.locator('.st-home-view').getAttribute('data-feature'), 'today');
  assert.equal(await page.locator('.gm-games [data-game]:visible').count(), 3, 'three stops for today');
  await checkHomeFeature(page, true);
  await page.locator('academy-header [data-nav=games][href="#games"]').waitFor();
  await page.locator('.gm-stars[href="#log/stars"]:visible').waitFor();
  await tap(page, '[data-show-topics]');
  await fits(page, 'topic chooser', 'dialog.gm-dialog[open]');
  assert.deepEqual(await page.locator('.home-worlds button:visible')
    .evaluateAll(buttons => buttons.map(b => b.dataset.homeWorld)), ['today', ...subjects.map(t => t.id)]);
  await tap(page, '[data-hide-topics]');
  async function chooseTopic(id) {
    await tap(page, '[data-show-topics]');
    await tap(page, 'dialog[open] [data-home-world="' + id + '"]');
    await page.locator('.st-home-view[data-feature="' + id + '"] [data-show-topics][aria-expanded="false"]').waitFor();
  }
  for (const {id, keys} of subjects) {
    await chooseTopic(id);
    await fits(page, id + ' on the game map');
    assert.deepEqual(await page.locator('.gm-games [data-game]:visible')
      .evaluateAll(buttons => buttons.map(b => b.dataset.game)), keys.length > 1 ? keys : []);
    if (id === 'math') {
      await tap(page, '.gm-games [data-game="daily"]');
      assert.equal(await primary.getAttribute('href'), './math.html?mode=daily');
    }
  }
  await chooseTopic('skills');
  await tap(page, '.gm-games [data-game="typing"]');
  const typingLaunch = page.locator('.st-home-view[data-feature="skills"][data-choice="typing"] .st-jump[href="#typing"]');
  await typingLaunch.waitFor();
  await page.reload();
  await typingLaunch.waitFor();
  await typingLaunch.tap();
  await page.locator('[data-ty="practice"]').waitFor();
  await page.goBack();
  await typingLaunch.waitFor();
  assert.equal(new URL(page.url()).hash, '#home');
  for (const area of ['skills', 'classroom', 'english']) {
    await page.goto(base + '#area/' + area);
    await page.locator('.st-grid').waitFor();
    await fits(page, area + ' map');
  }
  await page.goto(base + '#home');
  await page.locator('.st-home-view[data-feature="today"]').waitFor();
  await page.goto(base + '#log');
  await page.locator('.st-journal-links [href="#passport"]').waitFor();
  await fits(page, 'flight journal');
}
async function typing(page, base, portrait, landscape) {
  await page.goto(base + '#typing');
  await tap(page, '[data-ty="practice"]');
  const input = page.locator('.ty-input');
  const target = page.locator('.ty-reader .ty-current');
  const first = await target.innerText();
  assert.match(first, /[כח]/);
  await keyboardViewport(page, Math.min(305, portrait.height - 230));
  await nativeText(page, input, first); // committed software text (no physical KeyboardEvent.code)
  const next = await target.innerText();
  assert.equal(await page.locator('.ty-reader .ty-correct').count(), 1);
  await fits(page, 'Hebrew typing, portrait keyboard');
  await page.setViewportSize(landscape);
  await keyboardViewport(page, 173);
  await fits(page, 'Hebrew typing, landscape keyboard');
  await nativeText(page, input, 'א'); // the first station contains only כ, ח and spaces
  assert.ok((await page.locator('.ty-feedback').innerText()).trim());
  assert.equal(await target.innerText(), next);
  await fits(page, 'landscape typing after error');
  await keyboardViewport(page, null);
  // Android Chrome can resize both viewports, leaving just one 41px row.
  await page.setViewportSize({width: landscape.width, height: 41});
  await fits(page,'one-row landscape typing');
  assert.ok(await input.evaluate(e=>e===document.activeElement));
  await page.setViewportSize(landscape);
  await afterLayout(page);
  assert.ok(await page.locator('academy-header .ac-trigger').isVisible(), 'navigation restored after typing keyboard');
  await page.setViewportSize(portrait);
  await page.reload();
  await tap(page, '[data-ty="resume"]');
  assert.equal(await target.innerText(), next, 'resumed at a different character');
  assert.equal(await page.locator('.ty-reader .ty-correct').count(), 1);
  await tap(page, '[data-ty="pause"]');
  await fits(page, 'resumed typing');
  await tap(page, '[data-ty="resume"]');
  for (let typed = 0; await target.count(); typed++) {
    assert.ok(typed < 100, 'first typing station terminates');
    const char = await target.innerText();
    await nativeText(page, input, char === '·' ? ' ' : char);
  }
  await fits(page, 'completed touch practice');
  await tap(page, '[data-ty="next-practice"]');
  assert.match(await page.locator('.ty-console h2').innerText(), /שורת הבית/);
  const saved = await page.evaluate(() => AstroAccounts.load('astromatika.typing.v1'));
  assert.deepEqual(saved.practiced, [0]);
  assert.deepEqual(saved.passed, []);
}
async function morse(page, base, portrait, landscape, chromiumTouch) {
  await page.goto(base + '#morse');
  await tap(page, '[data-mi="start"]');
  const key = page.locator('[data-mi="key"]');
  await key.waitFor();
  if (chromiumTouch) {
    // Chromium's trusted touch protocol supports holding as well as tapping.
    const cdp = await page.context().newCDPSession(page),
      bounds = await key.boundingBox();
    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }],
      });
      await new Promise((r) => setTimeout(r, 560));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await cdp.detach();
    }
    await tap(page, '[data-mi="coach"]');
    await key.waitFor();
    assert.equal(await page.locator('.mi-progress').getAttribute('aria-valuenow'), '0');
  }
  await key.tap();
  await key.tap();
  assert.equal(
    await page.locator('.mi-progress').getAttribute('aria-valuenow'),
    '1',
    'a touch pulse must work independently',
  );
  await page.reload();
  await key.waitFor();
  assert.equal(await page.locator('.mi-progress').getAttribute('aria-valuenow'), '1');
  await page.setViewportSize(landscape);
  await fits(page, 'Morse touch signal after rotation');
  await page.setViewportSize(portrait);
  await openHelp(page, 'עזרה בתרגיל');
  await tap(page, '[data-mi="exit"]');
  await tap(page, '[data-m="lab"]');
  const input = page.locator('#ms-lab-text');
  await input.fill('');
  await nativeText(page, input, 'שלום');
  await keyboardViewport(page, 305);
  await fits(page, 'telegram, portrait keyboard');
  await page.setViewportSize(landscape);
  await keyboardViewport(page, 173);
  assert.equal(await input.inputValue(), 'שלום');
  await fits(page, 'telegram, landscape keyboard');
  await tap(page, '.ms-lab-form button[type="submit"]');
  assert.ok(
    (await page.locator('.ms-lab-output').innerText()).trim(),
    'telegram did not produce a signal',
  );
  await fits(page, 'telegram output with landscape keyboard');
  await keyboardViewport(page, 103);
  await fits(page, 'telegram output in the shortest landscape keyboard viewport');
  await keyboardViewport(page, null);
  await input.tap();
  await page.setViewportSize({width:landscape.width,height:41});
  await fits(page,'one-row landscape telegram');
  await page.setViewportSize(landscape);
  await afterLayout(page);
  assert.ok(await page.locator('academy-header .ac-trigger').isVisible(), 'navigation restored after Morse keyboard');
  await page.setViewportSize(portrait);
}
async function research(page, base, portrait, landscape, rounds = ['analogies/measure','context','quant','expedition']) {
  for (const [index, route] of rounds.entries()) {
    const [mode, family] = route.split('/');
    await page.goto(base + '#' + mode);
    // Mixed rounds can open on either format. Pick the actual lesson whose
    // layout we are testing, keeping the random item and choice order.
    if (family) {
      await tap(page, '[data-rq="topics"]');
      await tap(page, '[data-rq="start"][data-route="'+route+'"]');
    } else await tap(page, '[data-rq="start"]');
    await page.locator('.rq-play').waitFor();
    await page.setViewportSize(index % 2 ? landscape : portrait);
    await fits(page, mode + ' prompt');
    const open = page.locator('[data-rq="choices"]:visible').first();
    if (await open.isVisible()) await open.tap();
    const seen = new Set();
    let last;
    for (let i = 0; i < 4; i++) {
      await fits(page, mode + ' answer page ' + i);
      const choices = page.locator('[data-choice]:visible');
      for (const b of await choices.all()) {
        const n = await b.getAttribute('data-choice');
        seen.add(n);
        last = b;
      }
      if (seen.size === 4) break;
      await tap(page, '[data-rq="choices-next"]');
    }
    assert.equal(seen.size, 4, mode + ' must expose all four choices');
    if (family === 'missing') {
      assert.equal(await page.locator('.rq-choice-pair').count(), 0);
      assert.equal(await page.locator('.rq-play').getAttribute('data-instruction'), 'בחרי השלמה ששומרת על הקשר');
    } else if (mode === 'analogies') {
      const direction = await page
        .locator('.rq-choice-pair:visible')
        .first()
        .evaluate((e) => {
          const a = e.firstElementChild.getBoundingClientRect(),
            b = e.lastElementChild.getBoundingClientRect();
          return a.x > b.x && getComputedStyle(e).direction === 'rtl';
        });
      assert.ok(direction, 'the first Hebrew phrase must stay on the right');
    }
    await last.tap();
    // A wrong answer leaves the question open for a second try.
    await page.locator('[data-rq="next"],[data-rq="reveal"]').first().waitFor();
    if (await page.locator('[data-rq="reveal"]').isVisible()) {
      await fits(page, mode + ' second try');
      await tap(page, '[data-rq="reveal"]');
    }
    await page.locator('[data-rq="next"]').waitFor();
    const feedback = await page.locator('.rq-document h2').innerText();
    await fits(page, mode + ' feedback');
    await page.reload();
    await page.locator('[data-rq="next"]').waitFor();
    assert.equal(
      await page.locator('.rq-document h2').innerText(),
      feedback,
      'feedback not restored',
    );
    await tap(page, '[data-rq="next"]');
    await page.setViewportSize(portrait);
  }
}
async function science(page, base, portrait, landscape, chromiumTouch) {
  await page.goto(base + '#physics');
  await page.locator('.sc-map').waitFor();
  await fits(page, 'physics atlas');
  await tap(page, '[data-chapter="2"]');
  await tap(page, '[data-journey-stations][href="#physics/map/2/stations"]');
  const lockedStation = page.locator('[data-station="free-fall"][aria-disabled="true"]');
  await lockedStation.waitFor();
  assert.equal(await lockedStation.getAttribute('href'), null);
  await page.goto(base + '#physics/free-fall');
  await page.locator('.sc-app[data-phase="locked"]').waitFor();
  await fits(page, 'locked physics station');
  await page.setViewportSize(landscape);
  await fits(page, 'locked physics station in landscape');
  await tap(page, '.sc-station-head a');
  await page.setViewportSize(portrait);
  await tap(page, '[data-journey-unlock][href="#physics/map/1"]');
  await tap(page, '[data-journey-launch][href="#physics/inertia"]');
  await fits(page, 'guided tour introduction');
  await tap(page, '[data-sc=lesson-skip]');
  await page.locator('canvas.sc-instrument').waitFor();
  await fits(page, 'physics bench');
  await tap(page, '[data-sc="pin"]');
  const slider = await findOnPages(
    page,
    '.sc-visible [data-param="pulse"]',
    '[data-sc="read-next"]',
  );
  // A small change in the visible viewport (e.g. phone address bar) must not
  // replace the live knob between locating it and the start of a touch drag.
  const liveKnob = await slider.elementHandle();
  try {
    await page.setViewportSize({ ...portrait, height: portrait.height - 12 });
    await afterLayout(page);
    await page.setViewportSize(portrait);
    await afterLayout(page);
    assert.equal(await slider.evaluate((current, original) => current === original, liveKnob), true);
  } finally {
    await liveKnob.dispose();
  }
  // Tap toward the end of the range rather than injecting a programmatic value.
  const pulseBox = await slider.boundingBox();
  assert.ok(pulseBox?.width && pulseBox.height, 'pulse control has a reachable touch area');
  await slider.tap({ position: { x: Math.floor(pulseBox.width * 0.88), y: Math.floor(pulseBox.height / 2) } });
  await tap(page, '[data-sc="compare-free"]');
  await page.locator('[data-compare-time]').waitFor();
  await page.setViewportSize(landscape);
  await fits(page, 'physics synchronized comparison');
  await tap(page, '[data-sc="compare-play"]');
  await tap(page, '[data-sc="close"]');
  await page.goto(base + '#astronomy');
  await page.locator('.sc-map').waitFor();
  await tap(page, '[data-journey-launch][href="#astronomy/lunar-phases"]');
  await fits(page, 'guided tour introduction');
  await tap(page, '[data-sc=lesson-start]');
  await tap(page, '[data-sc=lesson-observe]');
  await tap(page, '[data-sc=play]');
  const tourSlider = await findOnPages(page, '.sc-visible [data-param=phase]', '[data-sc=read-next]');
  const box = await tourSlider.boundingBox();
  const sliderX = step => 8 + (box.width - 16) * step / 7;
  if (chromiumTouch) {
    const cdp = await page.context().newCDPSession(page);
    try {
      for (const step of [0, 1, 2, 3]) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: step ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: box.x + sliderX(step), y: box.y + box.height / 2 }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await cdp.detach();
    }
  } else {
    await tourSlider.tap({ position: { x: sliderX(3), y: box.height / 2 } });
  }
  assert.equal(await tourSlider.inputValue(), '3');
  assert.match(await page.locator('.sc-reading').innerText(), /ירח מתמלא.*85%/);
  await page.reload();
  await page.locator('[data-phase=lesson-change]').waitFor();
  assert.match(await page.locator('.sc-reading').innerText(), /ירח מתמלא.*85%/);
  await tap(page, '[data-sc=lesson-run]');
  await page.locator('[data-phase=lesson-check]').waitFor();
  const fieldAnswer = '[data-sc=lesson-answer][data-choice="' + scienceFieldNotes['lunar-phases'].answer + '"]';
  await (await findOnPages(page, fieldAnswer, '[data-sc=read-next]')).tap();
  await page.locator('[data-phase=lesson-explain]').waitFor();
  assert.match(await page.locator('.sc-reading').innerText(), /ירח מלא.*100%/);
  await tap(page, '[data-sc=lesson-skip]');
  const canvas = page.locator('.sc-instrument');
  await canvas.waitFor();
  const rect = await canvas.boundingBox(),
    scale = Math.min(rect.width / 800, rect.height / 400);
  const target = {
    x: rect.x + (rect.width - 800 * scale) / 2 + 355 * scale,
    y: rect.y + (rect.height - 400 * scale) / 2 + 200 * scale,
  };
  await page.touchscreen.tap(target.x, target.y); // opposite side of the lunar orbit
  const control = await findOnPages(
    page,
    '.sc-visible [data-param="phase"]',
    '[data-sc="read-next"]',
  );
  const chosen = await control.inputValue();
  assert.equal(chosen, '4');
  await page.locator('.sc-reading').waitFor();
  await page.reload();
  await canvas.waitFor();
  const restored = await findOnPages(
    page,
    '.sc-visible [data-param="phase"]',
    '[data-sc="read-next"]',
  );
  assert.equal(await restored.inputValue(), chosen, 'lunar touch setting did not persist');
  for (let turn = 0; turn < 3; turn++) {
    await page.setViewportSize(landscape);
    await afterLayout(page);
    await page.setViewportSize(portrait);
    // Chromium may report the new visual viewport one frame before it lays
    // out the page at that size. Test hit targets on the rotated document.
    await page.waitForFunction(({ width, height }) => {
      const shell = document.body.getBoundingClientRect();
      return Math.abs(shell.width - width) < 1 && Math.abs(shell.height - height) < 1;
    }, portrait, { timeout: 2000 });
    await fits(page, 'resumed lunar bench');
  }
  await tap(page, '[data-sc="enlarge"]');
  await page.locator('.sc-theater').waitFor();
  await tap(page, '[data-sc="enlarge"]');
  await tap(page, '[data-sc="lesson-replay"]');
  await page.locator('[data-phase="lesson-intro"]').waitFor();

  // Two full control groups plus a long sensor caption exceed the shortest
  // portrait. Both knobs must still receive an actual tap in the adjustment view.
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto(base + '#astronomy/transit');
  await tap(page, '[data-sc=lesson-skip]');
  await page.locator('[data-phase=free]').waitFor();
  for (const id of ['radius', 'impact']) {
    const knob = await findOnPages(page, '.sc-visible [data-param="' + id + '"]', '[data-sc=read-next]');
    await afterLayout(page);
    const reachable = await knob.evaluate(input => {
      const { x, y, width, height } = input.getBoundingClientRect();
      return input === document.elementFromPoint(x + width / 2, y + height / 2);
    });
    assert.ok(reachable, 'free transit knob is covered: ' + id);
    const initial = await knob.inputValue();
    await knob.tap();
    assert.notEqual(await knob.inputValue(), initial, 'touch did not adjust ' + id);
  }
  await page.setViewportSize(portrait);
}
async function book(page, base) {
  await page.goto(base + 'brand.html#science');
  await page.locator('#book-page > *').first().waitFor();
  await fits(page, 'science book');
  const position = await page.locator('#book-place').innerText();
  await tap(page, '#next');
  assert.notEqual(await page.locator('#book-place').innerText(), position);
  const href = page.url();
  await page.reload();
  await page.locator('#book-page > *').first().waitFor();
  assert.equal(page.url(), href);
  await fits(page, 'reopened science book');
}
async function runProfile(engine, label, descriptor, portrait, landscape, base) {
  const browser = await engine.launch();
  let phase = 'launch';
  try {
    const page = await newSignedInPage(browser, base, {
      ...descriptor,
      viewport: portrait,
      screen: portrait,
      locale: 'he-IL',
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.setDefaultTimeout(12_000);
    page.on('pageerror', (e) => errors.push(e.message));
    const flows = {
      home: () => inspectHome(page, base),
      ...(process.env.ACADEMY_URL ? {} : {
        trail: () => checkDailyTrail(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
        parents: async () => {
          for (const size of [portrait, landscape]) await checkParents(browser, base, { ...descriptor, viewport: size, screen: size });
        },
        mind: () => checkMind(page, base),
        body: () => checkBody(page, base, landscape, fits),
      }),
      discoveries: () => checkDiscoveries(browser, base, { ...descriptor, viewport: portrait, screen: portrait }, landscape),
      times: () => checkTimesRoom(browser, base, { ...descriptor, viewport: portrait, screen: portrait }, landscape),
      fiveTransfer: () => checkFiveTransfer(browser, base, { ...descriptor, viewport: landscape, screen: landscape }),
      fiveWalkthrough: () => checkFiveWalkthrough(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      fiveInstruments: () => checkFiveInstruments(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      fiveRoad: () => checkFiveRoad(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      practice: () => checkPracticeRoom(browser, base, { ...descriptor, viewport: portrait, screen: portrait }, landscape),
      knowledge: () => checkKnowledge(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      feelings: () => checkFeelings(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      middot: () => checkMiddot(browser, base, { ...descriptor, viewport: portrait, screen: portrait }, landscape),
      typing: () => typing(page, base, portrait, landscape),
      morse: () => morse(page, base, portrait, landscape, engine === chromium),
      research: () => research(page, base, portrait, landscape),
      ...(process.env.ACADEMY_URL ? {} : {missingWord: async () => {
        const fresh = await newSignedInPage(browser,base,{...descriptor,viewport:portrait,screen:portrait,locale:'he-IL',reducedMotion:'reduce'});
        fresh.on('pageerror',e=>errors.push(e.message));
        try { await research(fresh,base,portrait,landscape,['analogies/missing']); }
        finally { await fresh.close(); }
      }}),
      vocabulary: () => checkVocabulary(browser, base, descriptor),
      firstReading: () => checkPhoneObservation(browser, base, descriptor),
      conceptHelp: () => checkConceptHelp(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      ...(engine === webkit && !process.env.ACADEMY_URL ? {transferTargets: () => checkCompactTransferTargets(browser, base, descriptor)} : {}),
      scienceJourneys: () => checkScienceJourneys(browser, base, { ...descriptor, viewport: portrait, screen: portrait }),
      ...(process.env.ACADEMY_URL ? {} : {passportArt: () => checkPassportArt(browser, base, { ...descriptor, viewport: portrait, screen: portrait })}),
      science: () => science(page, base, portrait, landscape, engine === chromium),
      book: () => book(page, base),
      ...(process.env.ACADEMY_URL ? {} : {dialogue: () => checkDialogue(page,base,portrait,landscape)}),
    };
    for (const [name, go] of Object.entries(flows)) {
      phase = name;
      await go();
      assert.deepEqual(errors, []);
      console.log('PASS', label, name);
    }
  } catch (e) {
    throw new Error(label + ' / ' + phase + ': ' + e.message, { cause: e });
  } finally {
    await browser.close();
  }
}

const server = process.env.ACADEMY_URL ? null : await serve();
const base = (process.env.ACADEMY_URL || 'http://127.0.0.1:' + server.address().port).replace(
  /\/?$/,
  '/',
);
if (server) registerSignedInSite(base);
// Both phones by default. Name one of them to run it alone: npm run test:mobile -- android
const phones = {
  iphone: [webkit, 'iPhone SE / WebKit', devices['iPhone SE'], { width: 320, height: 568 }, { width: 568, height: 320 }],
  android: [chromium, 'small Android / Chromium', devices['Pixel 5'], { width: 360, height: 640 }, { width: 640, height: 360 }],
};
const wanted = process.argv.slice(2).filter(name => !name.startsWith('-'));
for (const name of wanted) assert.ok(phones[name], 'Unknown phone: ' + name);
try {
  const attempts = await Promise.allSettled((wanted.length ? wanted : Object.keys(phones))
    .map(name => runProfile(...phones[name], base)));
  const failures = attempts.filter((a) => a.status === 'rejected').map((a) => a.reason);
  if (failures.length)
    throw new AggregateError(failures, failures.map((e) => e.message).join('\n'));
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
}
