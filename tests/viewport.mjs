import { checkScienceTargets } from './science-targets-play.mjs';
import { checkMarket } from './market-play.mjs';
import { checkSkills } from './skills-play.mjs';
import { checkRover } from './rover-play.mjs';
import { checkComics } from './comic-play.mjs';
import { checkDailyTrail, checkHomeFeature, checkGameDirectory } from './home-feature-play.mjs';
import { checkParents } from './parents-play.mjs';
import { checkFlightDesign } from './flight-design-play.mjs';
import { checkConceptHelp } from './science-concepts-play.mjs';
import { checkTimesRoom } from './times-play.mjs';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { checkBeginnerEntry } from './morse-entry.mjs';
import { checkVoice, checkFollow } from './voice-play.mjs';
import { checkCrew } from './crew-experience.mjs';
import { checkPassportArt } from './passport-art-play.mjs';
import { checkScienceJourneys } from './science-journey-play.mjs';
import { checkScience } from './science-play.mjs';
import { checkThermalChamber } from './thermal-chamber-play.mjs';
import { checkForkAudition } from './physics-beats-play.mjs';
import { checkVocabulary } from './vocabulary-play.mjs';
import { checkResearch } from './research-play.mjs';
import { checkClockDial } from './clock-dial-play.mjs';
import { checkUnitWorkshop } from './unit-workshop-play.mjs';
import { checkFivePuzzles } from './five-puzzles.mjs';
import { checkFiveTransfer } from './five-transfer-play.mjs';
import { checkFiveRoad } from './five-road-play.mjs';
import { checkFiveInstruments } from './five-instruments-play.mjs';
import { checkFiveWalkthrough } from './five-walkthrough-play.mjs';
import { checkDiscoveries } from './discovery-play.mjs';
import { checkKnowledge } from './knowledge-play.mjs';
import { checkKnowledgeWorkshopArt } from './knowledge-workshop-art-play.mjs';
import { checkFeelings } from './feelings-play.mjs';
import { checkMiddot } from './middot-play.mjs';

const root = new URL('../', import.meta.url);
const types = {
  html: 'text/html',
  js: 'application/javascript',
  css: 'text/css',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
};
const server = createServer(withSignedInAccounts(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  try {
    if (!/^(?:assets\/(?:(?:voices|knowledge|guides|sounds|journeys|english-town|passport|field-atlas|constellations|crew-gestures|comic|dialogue\/(?:runway|midnight|scoop|radio|balloon|frame|words)(?:\/(?:it|en))?|vendor\/(?:fflate|ogl))\/)?)?[\w.-]+$/.test(path)) throw Error();
    const content = await readFile(new URL(path, root));
    res.writeHead(200, { 'Content-Type': types[path.split('.').pop()] || 'text/plain' }).end(content);
  } catch {
    res.writeHead(404).end();
  }
}));
let browser;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = process.env.ACADEMY_URL || 'http://127.0.0.1:' + server.address().port + '/';
  if (!process.env.ACADEMY_URL) registerSignedInSite(base);
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  const page = await newSignedInPage(browser, base);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const viewports = [
    [1440, 900],
    [1280, 650],
    [768, 1024],
    [390, 844],
    [390, 700],
    [320, 568],
    [320, 480],
    [700, 360],
    [568, 320],
  ];
  const routes = [
    ['#home', '.st-home-view'],
    ['#games', '[data-library-area]'],
    ['#comics', '.cb-library'],
    ['#comics/nitza/1', '.cb-reader'],
    ['#games/english', '[data-library-area]'],
    ['#knowledge', '.kn-hall'],
    ['#five', '[data-fr-screen="map"]'],
    ['#five/balance', '[data-fr-screen="levels"]'],
    ['#physics', '[data-chapter][href="#physics/map/1"]'],
    ['#astronomy', '[data-chapter][href="#astronomy/map/1"]'],
    ['#area/thinking', '.st-grid'],
    ['#area/thinking/math', '.ja-pin'],
    ['#area/thinking/verbal', '.ja-pin'],
    ['#analogies', '.rq-launch'],
    ['#context', '.rq-launch'],
    ['#quant', '.rq-launch'],
    ['#expedition', '.rq-launch'],
    ['#area/skills', '.st-grid'],
    ['#area/classroom', '.st-grid'],
    ['#area/english', '.st-grid'],
    ['#english-words', '.rq-launch'],
    ['#english-radio', '.rq-launch'],
    ['#class-clock', '.rq-launch'],
    ['#class-measure', '.rq-launch'],
    ['#log', '.st-grid'],
    ['math.html', '#worlds'],
    ['#morse', '.station-module button'],
    ['#typing', '[data-ty]'],
    ['brand.html#screen', '#book-page > *'],
    ['brand.html#mastery', '#book-page > *'],
    ['brand.html#crew', '#book-page > *'],
  ];
  async function checkLearnerLinks(path) {
    const external = await page.locator('a[href], area[href]').evaluateAll(links => links
      .map(link => new URL(link.getAttribute('href'), document.baseURI))
      .filter(url => /^https?:$/.test(url.protocol) && url.origin !== location.origin)
      .map(url => url.origin));
    assert.deepEqual(external, [], 'Off-site link on ' + path);
  }
  async function settled() {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    let homeHeader;
    for (const [path, selector] of routes) {
      await page.goto(base + path);
      await page.locator(selector).first().waitFor({ state: 'attached' });
      // math.html ships its board in the HTML before account restoration reveals the header.
      await page.locator('academy-header .ac-brand').waitFor({state:'visible'});
      await settled();
      await checkLearnerLinks(path);
      if (path.startsWith('#area/')) {
        await page.locator('.ja-scene > img').evaluate(image => image.decode());
        const pins = page.locator('.ja-pin');
        const names = await pins.locator('b').allTextContents();
        assert.ok(names.length >= 2);
        await pins.first().focus();
        for (const name of names) {
          assert.equal(await page.locator('.ja-brief:visible h2').textContent(), name);
          const active = page.locator('.ja-pin[aria-current]');
          assert.equal(await active.locator('b').textContent(), name);
          assert.equal(await active.getAttribute('href'), await page.locator('.ja-play:visible').getAttribute('href'));
          await page.keyboard.press('ArrowLeft');
        }
      }
      if (path === 'brand.html#mastery') {
        assert.equal(await page.locator('#book-index').inputValue(), 'mastery');
        assert.equal(new URL(page.url()).hash.split('/')[0], '#mastery');
      }
      const header = page.locator('academy-header');
      assert.equal(await header.count(), 1, 'One academy masthead on ' + path);
      const landmarks = await header.evaluate((el) =>
        ['.ac-bar', '.ac-brand', '.ac-nav', '.ac-trigger'].map((selector) => {
          const box = el.querySelector(selector).getBoundingClientRect();
          return [box.x, box.y, box.width, box.height].map(Math.round);
        }),
      );
      homeHeader ??= landmarks;
      assert.deepEqual(
        landmarks,
        homeHeader,
        'Stable header geometry at ' + width + '×' + height + ' ' + path,
      );
      if (path === 'math.html' && (width === 390 || width === 1440)) {
        const trigger = header.locator('.ac-trigger');
        await trigger.click();
        for (const id of ['daily', 'badges', 'exam'])
          assert.ok(await header.locator('#' + id).isVisible());
        await page.keyboard.press('Escape');
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.equal(await trigger.evaluate((el) => document.activeElement === el), true);
      }
      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const controls = [
          ...document.querySelectorAll('main a, main button, main select, main input'),
        ].filter(
          (e) =>
            e.getClientRects().length &&
            !e.disabled &&
            !e.closest('[inert]') &&
            getComputedStyle(e).visibility === 'visible',
        );
        const outside = controls.filter((e) => {
          const r = e.getBoundingClientRect();
          if (r.x < -1 || r.y < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
            return true;
          for (
            let ancestor = e.parentElement;
            ancestor && ancestor !== document.body;
            ancestor = ancestor.parentElement
          ) {
            const bounds = ancestor.getBoundingClientRect(),
              style = getComputedStyle(ancestor);
            if (
              ['clip', 'hidden'].includes(style.overflowY) &&
              (r.top < bounds.top - 2 || r.bottom > bounds.bottom + 2)
            )
              return true;
            if (
              ['clip', 'hidden'].includes(style.overflowX) &&
              (r.left < bounds.left - 2 || r.right > bounds.right + 2)
            )
              return true;
          }
          return false;
        });
        window.scrollTo(0, doc.scrollHeight);
        return {
          x: doc.scrollWidth - innerWidth,
          y: doc.scrollHeight - innerHeight,
          scroll: scrollY,
          outside: outside.map((e) => e.textContent.trim()),
        };
      });
      assert.deepEqual(
        result,
        { x: 0, y: 0, scroll: 0, outside: [] },
        width + 'x' + height + ' ' + path + ' ' + JSON.stringify(result),
      );
      if (path === '#home') {
        if (width === viewports[0][0]) await checkHomeFeature(page, false);
        const compact = await page.locator('[data-show-topics]').isVisible();
        if (compact) await page.locator('[data-show-topics]').click();
        const groups = page.locator('[data-home-world]:visible');
        assert.deepEqual(await groups.evaluateAll(nodes=>nodes.map(b=>b.dataset.homeWorld)),
          ['today','math','arcade','thinking','classroom','skills','english','physics','astronomy','body','knowledge']);
        for(const b of await groups.all()) {
          assert.ok(await b.evaluate(el=>{
            const text=el.querySelector('span:last-of-type').getBoundingClientRect(), box=el.getBoundingClientRect();
            return text.width>0 && text.bottom<=box.bottom+1 && text.top>=box.top-1 && text.left>=box.left-1 && text.right<=box.right+1;
          }), 'Subject name visible '+await b.innerText());
        }
        if(compact) await page.keyboard.press('Escape');
        assert.equal(await page.locator('.home-stage .st-jump:visible').count(),1);
        assert.equal(await page.locator('.learning-desk,.st-map-links').count(),0);
      }
    }
    console.log('Verified single-screen routes at ' + width + ' × ' + height);
  }
  // Inspect the revealed explanations too. Links here come from data at run time.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['#physics/notebook', '#astronomy/notebook']) {
    await page.goto(base + path);
    await page.locator('.sc-fieldbook [data-sc="case-fact"]').click();
    await page.locator('.sc-fact-text').waitFor({ state: 'attached' });
    await checkLearnerLinks(path);
  }
  await page.goto(base + '#english-vocabulary');
  await page.locator('.vw-app').waitFor();
  await checkLearnerLinks('#english-vocabulary');
  for (const alias of ['#area/thinking/math/reasoning']) {
    await page.goto(base + alias);
    await page.waitForURL((url) => url.pathname.endsWith('/math.html'));
  }
  await checkGameDirectory(browser,base);
  await checkDailyTrail(browser,base);
  await checkParents(browser,base);
  await checkFlightDesign(browser,base);
  await checkConceptHelp(browser, base);
  if (!process.env.ACADEMY_URL) {
    await checkMarket(browser,base);
    await checkSkills(browser,base);
    await checkScienceTargets(browser,base);
    const pilot = await newSignedInPage(browser,base,{viewport:{width:390,height:844},hasTouch:true});
    try { await checkRover(pilot,base); } finally { await pilot.close(); }
    await checkComics(browser, base);
    await checkPassportArt(browser,base);
  }
  await checkScienceJourneys(browser, base);
  await checkScience(browser, base);
  await checkThermalChamber(browser, base);
  await checkThermalChamber(browser, base, {forceFallback:true});
  await checkForkAudition(browser, base);
  await checkResearch(browser, base);
  await checkVocabulary(browser, base);
  await checkFivePuzzles(browser, base);
  await checkDiscoveries(browser, base);
  await checkKnowledge(browser, base);
  await checkKnowledgeWorkshopArt(browser, base);
  await checkFiveRoad(browser, base);
  await checkFiveInstruments(browser, base);
  await checkFiveWalkthrough(browser, base);
  await checkFiveTransfer(browser, base);
  await checkTimesRoom(browser, base);
  await checkFeelings(browser, base);
  await checkMiddot(browser, base);
  await checkUnitWorkshop(browser, base);
  await checkClockDial(browser, base);
  await checkCrew(browser, base);
  await checkVoice(browser, base);
  await checkFollow(browser, base);
  console.log('Verified six guides, spaced guest visits, quiet mode, reduced motion and brand chapter');
  await checkBeginnerEntry(browser, base);
  console.log('Verified beginner coaching, independent credit, refresh and earlier Morse drafts');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
