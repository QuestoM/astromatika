// Earn checkpoints through the games, then read them from a new browser profile and after logout.
import assert from 'node:assert/strict';
import { checkGuidedTwoDevices } from './guided-two-devices.mjs';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { research, researchKey } from '../research-tracks.js';
import { science } from '../science-tracks.js';
import { physicsLevels } from '../physics-progression.js';
import { beginMission, finishComparison, scenario, sceneRecord, startLesson } from '../science-engine.js';
import { checkVocabularyAccounts } from './vocabulary-account-play.mjs';
import { localAccountSite } from './account-local-fixture.mjs';

const site = await localAccountSite(process.argv.includes('--azurite'));
const newCredentials = () => ['games-' + randomBytes(6).toString('hex'), randomBytes(12).toString('hex')];
const mathKey = 'astromatika.progress.v1';
const read = (page, key) => page.evaluate(k => AstroAccounts.load(k), key);
const scienceKey = area => 'astromatika.' + area + '.v1';
let browser;

async function device() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => { window.__astroLocalAccounts = true; });
  const p = await context.newPage();
  p.setDefaultTimeout(6000);
  await p.goto(site.base);
  return p;
}
async function login(page, mode, credentials, attach = false) {
  await page.evaluate(
    ([mode, [name, password], attach]) => AstroAccounts.authenticate(mode, name, password, attach),
    [mode, credentials, attach],
  );
  await page.reload();
  await page.waitForFunction(() => AstroAccounts.readyToPlay());
}

async function mathFlights(page, restoring) {
  async function checkDraft(key) {
    if (restoring) {
      await page.locator('.flight-dialog [data-choice="1"][aria-pressed=true]').waitFor();
    } else {
      await page.locator('.flight-dialog [data-choice="1"]').click();
      assert.equal((await read(page, mathKey)).drafts[key].selected, 1, key);
    }
  }
  for (let world = 0; world < 4; world++) {
    for (const course of ['classic', 'field']) {
      await page.goto(site.base + '/math.html?world=' + world);
      await page.locator('input[data-course][value="' + course + '"]').check();
      await page.locator('[data-level="0"]').click();
      await checkDraft(world + (course === 'field' ? '-0-field' : '-0'));
    }
  }
  await page.goto(site.base + '/math.html?mode=daily');
  await checkDraft('daily');
  await page.goto(site.base + '/math.html');
  await page.locator('academy-header .ac-trigger').click();
  await page.locator('academy-header #exam:visible').click();
  await page.locator('dialog[open] .ap-primary').click();
  await checkDraft('exam');
}

// This suite checks the account round-trip for every instrument. Give its
// advanced learner the required seals, then resume a tour in each scored lab.
async function seedAdvancedPhysics(page) {
  const all = await science.physics.load();
  const records = {};
  const threshold = physicsLevels.at(-1).seals;
  const order = physicsLevels.flatMap(level => level.ids);
  for (const id of order.filter(id => all.some(scene => scene.id === id)).slice(0, threshold)) {
    const scene = all.find(item => item.id === id);
    const record = sceneRecord();
    while (!record.mastered) {
      const run = beginMission(scene, record, () => 0);
      Object.assign(run, { phase:'reveal', t:scene.duration, answer:scenario(scene, run).challenge.answer });
      finishComparison(scene, record);
      record.run = null;
    }
    record.lesson = startLesson(scene, true);
    records[id] = record;
  }
  await page.evaluate(([key, scenes]) => AstroAccounts.save(key, {version:1, scenes}), [scienceKey('physics'), records]);
}

async function play(page) {
  const runs = {};
  await mathFlights(page, false);
  await page.goto(site.base + '/#morse');
  await page.locator('[data-mi=start]').click();
  const key = page.locator('[data-mi=key]');
  await key.press('Space', { delay: 90 }); // guided imitation
  await key.press('Space', { delay: 90 }); // first independent send
  await page.waitForFunction(() => AstroAccounts.load('astromatika.morse.v1').foundation.history.short.counts.short === 1);
  await page.goto(site.base + '/#typing');
  await page.locator('[data-ty=practice]').click();
  const current = page.locator('.ty-reader .ty-current');
  await page.locator('.ty-input').pressSequentially(await current.innerText());
  await page.locator('.ty-reader .ty-correct').first().waitFor();
  for (const mode of Object.keys(research)) {
    await page.goto(site.base + '/#' + mode);
    if (['class-clock','class-measure'].includes(mode)) {
      await page.locator('[data-rq=topics]').click();
      await page.locator('[data-route=""]').click();
    } else await page.locator('[data-rq=start]').click();
    await page.locator('.rq-play').waitFor();
    const choices = page.locator('[data-rq=choices]');
    if (await choices.isVisible()) await choices.click();
    await page.locator('[data-choice]:visible').first().click();
    // A wrong answer leaves the question open for a second try.
    await page.locator('[data-rq=next],[data-rq=reveal]').first().waitFor();
    if (await page.locator('[data-rq=reveal]').isVisible()) await page.locator('[data-rq=reveal]').click();
    await page.locator('[data-rq=next]').waitFor();
    const run = (await read(page, researchKey)).runs[mode];
    assert.equal(run.results.length, 1, mode);
    runs[mode] = run.id;
  }
  await page.goto(site.base + '/#class-measure/units/kilo');
  await page.locator('[data-rq=unit-next]').click();
  await page.locator('.rq-visible [data-rq=unit-answer-1]').click();
  await page.locator('[data-rq=unit-next]').click();
  await page.locator('.rq-visible [data-rq=unit-answer-0]').click();
  await page.locator('[data-rq=unit-close]').click();
  await seedAdvancedPhysics(page);
  for (const [area, group] of Object.entries(science)) {
    for (const scene of await group.load()) {
      await page.goto(site.base + '/#' + area + '/' + scene.id + '/mission');
      await page.locator('[data-sc=lesson-skip]:visible').first().click();
      await page.locator('[data-sc=play]:visible').first().click();
      await page.waitForFunction(([key, id]) => AstroAccounts.load(key).scenes?.[id]?.run?.phase === 'tune', [scienceKey(area), scene.id]);
    }
    // Leave one guided tour halfway through, alongside the already-started mission.
    if (area === 'physics') {
      await page.goto(site.base + '/#physics/' + group.first + '/mission');
      await page.locator('academy-header .ac-trigger').click();
      await page.getByRole('button', { name: 'הדרכה עם ' + group.host, exact: true }).click();
      await page.locator('[data-sc=lesson-start]:visible').click();
      await page.locator('[data-sc=lesson-observe]:visible').click();
      await page.locator('.sc-app[data-phase=lesson-observe]').waitFor();
    }
  }
  return runs;
}

async function verify(page, runs) {
  await mathFlights(page, true);
  await page.goto(site.base + '/#typing');
  await page.locator('[data-ty=resume]').click();
  assert.equal(await page.locator('.ty-reader .ty-correct').count(), 1);
  await page.goto(site.base + '/#morse');
  await page.locator('[data-mi=key]').waitFor();
  assert.equal((await read(page, 'astromatika.morse.v1')).foundation.history.short.counts.short, 1);
  for (const [mode, id] of Object.entries(runs)) {
    await page.goto(site.base + '/#' + mode);
    await page.locator('[data-rq=next]').waitFor();
    const run = (await read(page, researchKey)).runs[mode];
    assert.equal(run.id, id, mode);
    assert.equal(run.results.length, 1, mode);
  }
  await page.goto(site.base + '/#class-measure/units/kilo');
  await page.locator('.rq-document h2').filter({hasText:'מה גילינו?'}).waitFor();
  const workshop = (await read(page, researchKey)).units;
  assert.equal(workshop.topics.kilo.phase, 'result');
  assert.deepEqual(workshop.topics.kilo.proofs, {0:true});
  await page.locator('[data-rq=unit-close]').click();
  for (const [area, group] of Object.entries(science)) {
    const record = await read(page, scienceKey(area));
    for (const scene of await group.load()) {
      const lesson = area === 'physics' && scene.id === group.first ? 'observe' : 'skipped';
      assert.equal(record.scenes?.[scene.id]?.lesson?.phase, lesson, area + '/' + scene.id);
      assert.equal(record.scenes?.[scene.id]?.run?.phase, 'tune', area + '/' + scene.id);
    }
    await page.goto(site.base + '/#' + area + '/' + group.first + '/mission');
    if (area === 'physics') await page.locator('.sc-app[data-phase=lesson-observe]').waitFor();
    else await page.locator('[data-sc=predict]').first().waitFor();
  }
}

try {
  browser = await chromium.launch();
  await checkGuidedTwoDevices(browser,site);
  await checkVocabularyAccounts(browser,site.base);
  // A fresh authenticated student uses every instrument; historical guest
  // imports are exercised separately by account-play and the offline suite.

  const credentials = newCredentials();
  const a = await device();
  await login(a, 'register', credentials);
  const runs = await play(a);
  await a.evaluate(() => AstroAccounts.leave());
  assert.equal(await a.evaluate(() => AstroAccounts.scope()), 'guest');
  const b = await device();
  await login(b, 'login', credentials);
  await verify(b, runs);
  await login(a, 'login', credentials);
  await verify(a, runs);
  await a.context().close();
  await b.context().close();

  console.log('PASS: all math worlds, Morse, typing, every research track and science station recovered after logout and on a second device.');
} finally {
  await browser?.close();
  await site.close();
}
