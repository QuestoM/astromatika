import { finishFirstReading } from './physics-observations-play.mjs';
// Exercise the published entry points on two browsers signed in to the same new learner.
import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { scenario } from '../science-engine.js';
import { scienceFieldNotes } from '../science-field-notes.js';
import { firstGames } from '../knowledge-first.js';
import { timelines } from '../knowledge-games.js';
import { knowledgeKey } from '../knowledge-progress.js';

const sceneId = 'inertia';
const physicsKey = 'astromatika.physics.v1';
const brand = 'משחוק';
const oldName = /אסטרו[\s־–-]*מתיקה/;

export async function checkIdentity(page, { metadata = false, gate = false } = {}) {
  assert.ok((await page.title()).includes(brand), 'The browser tab names the product');
  assert.doesNotMatch(await page.title(), oldName);
  if (metadata) {
    assert.equal(await page.locator('meta[name=application-name]').getAttribute('content'), brand);
    assert.equal(
      await page.locator('meta[property="og:site_name"]').getAttribute('content'),
      brand,
    );
    assert.ok(
      (await page.locator('meta[property="og:title"]').getAttribute('content')).includes(brand),
    );
  }
  if (gate) {
    const heading = page.locator('dialog.aa-dialog[open] h2');
    await heading.waitFor();
    assert.ok((await heading.innerText()).includes(brand));
    assert.doesNotMatch(await heading.innerText(), oldName);
    return;
  }
  const wordmark = page.locator('academy-header .ac-brand');
  await wordmark.waitFor();
  assert.equal((await wordmark.innerText()).trim(), brand);
  assert.ok((await wordmark.getAttribute('aria-label')).includes(brand));
  await wordmark.locator('img').evaluate((image) => image.decode());
}

async function activate(control, touch) {
  await control.waitFor();
  if (touch) await control.tap();
  else {
    assert.ok(
      await control.evaluate((el) => el.tabIndex >= 0),
      'The action can receive keyboard focus',
    );
    await control.press('Enter');
  }
}

// Small screens divide the text and choices into sheets. Navigate those same controls
// so a hidden or obscured choice is a real failure, even if it exists in a template.
async function sheet(page, target, type, touch) {
  if (await target.isVisible()) return target;
  for (const dir of [1, -1, 1]) {
    const selector =
      type === 'science'
        ? '[data-sc=read-' + (dir === 1 ? 'next' : 'prev') + ']'
        : '[data-kn-page="' + dir + '"]';
    const button = page.locator(selector + ':visible').first();
    for (let i = 0; i < 20; i++) {
      if (await target.isVisible()) return target;
      if (
        !(await button.isVisible()) ||
        !(await button.isEnabled()) ||
        (await button.getAttribute('aria-disabled')) === 'true'
      )
        break;
      await activate(button, touch);
    }
  }
  return target;
}

const physics = (p) => p.evaluate((key) => AstroAccounts.load(key)?.scenes?.inertia, physicsKey);
const knowledge = (p) => p.evaluate((key) => AstroAccounts.load(key), knowledgeKey);
const sciencePhase = (p, phase) => p.locator('.sc-app[data-phase="' + phase + '"]').waitFor();
const knowledgeStage = (p, stage) => p.locator('.kn-room[data-stage="' + stage + '"]').waitFor();
async function scienceAction(p, key, touch, choice) {
  const selector =
    '[data-sc="' + key + '"]' + (choice === undefined ? '' : '[data-choice="' + choice + '"]');
  const control = p.locator(selector + ':visible').first();
  await activate(await sheet(p, control, 'science', touch), touch);
}
async function knowledgeAction(p, key, touch, n) {
  const selector =
    '.kn-room [data-kn="' + key + '"]' + (n === undefined ? '' : '[data-n="' + n + '"]');
  const control = p.locator(selector + ':visible').first();
  await activate(await sheet(p, control, 'knowledge', touch), touch);
}
async function go(page, base, hash) {
  const url = new URL('#' + hash, base).href;
  if (page.url() === url) await page.reload({ waitUntil: 'domcontentloaded' });
  else await page.goto(url, { waitUntil: 'domcontentloaded' });
}
async function transfer(source, receiving) {
  await source.evaluate(() => AstroAccounts.sync());
  await receiving.evaluate(() => AstroAccounts.sync());
}
async function mute(page, touch) {
  const control = page.locator('academy-header .av-mute:visible').first();
  if ((await control.getAttribute('aria-pressed')) !== 'true') await activate(control, touch);
  assert.equal(await control.getAttribute('aria-pressed'), 'true');
}
async function setPulse(page, target, touch) {
  const slider = await sheet(
    page,
    page.locator('.sc-visible input[data-param=pulse]:visible').first(),
    'science',
    touch,
  );
  const { min, max, step } = await slider.evaluate((el) => ({
    min: Number(el.min),
    max: Number(el.max),
    step: Number(el.step),
  }));
  if (touch) {
    const { width, height } = await slider.boundingBox();
    const portion = (target - min) / (max - min);
    await slider.tap({
      position: { x: Math.min(width - 2, Math.max(2, 8 + (width - 16) * portion)), y: height / 2 },
    });
  } else {
    await slider.press('Home');
    for (let i = 0; i < Math.round((target - min) / step); i++)
      await page.keyboard.press('ArrowRight');
  }
  assert.equal(Number(await slider.inputValue()), target, 'The learner set the displayed control');
}

async function solveIndependentMission(page, scene, touch) {
  await scienceAction(page, 'play', touch);
  const run = (await physics(page)).run;
  const planned = scenario(scene, run);
  assert.equal(run.guided, false);
  if (run.phase === 'tune') {
    await setPulse(page, planned.b.pulse, touch);
    await scienceAction(page, 'predict', touch);
  }
  await sciencePhase(page, 'predict');
  await scienceAction(page, 'answer', touch, planned.challenge.answer);
  await sciencePhase(page, 'result');
  const record = await physics(page);
  assert.equal(record.run.id, run.id);
  assert.equal(record.history.at(-1).correct, true);
  assert.equal(record.history.at(-1).assisted, false);
  return record;
}

export async function completeIndependentTimeline(page) {
  const cardId = await page.locator('.kn-room').getAttribute('data-kn-id');
  const timeline = timelines.find((item) => item.id === cardId);
  assert.ok(timeline, 'The time machine opened a known timeline');
  for (const [index, step] of timeline.steps.entries()) {
    await knowledgeAction(page, 'answer', false, index);
    if (index < timeline.steps.length - 1) {
      const placed = page.locator(
        '.kn-room [data-kn=answer][data-n="' + index + '"][data-kn-position="' + (index + 1) + '"]',
      );
      await placed.waitFor({ state: 'visible' });
      assert.ok(await placed.isDisabled());
      assert.equal(await placed.innerText(), step);
    }
  }
  await knowledgeStage(page, 'finish');
  assert.deepEqual((await knowledge(page)).proofs[cardId], ['timeline']);
  return cardId;
}

export async function checkGuidedJourney(desktop, phone, base) {
  const scene = (await science.physics.load()).find((item) => item.id === sceneId);
  const note = scienceFieldNotes[sceneId];
  const errors = [],
    audio = [];
  for (const page of [desktop, phone]) {
    page.on('pageerror', (error) => errors.push(error.message));
  }
  async function startQuietSession(page, touch) {
    // First visits now have narration enabled. Start monitoring each device
    // as soon as the learner switches off its sound, including on reload.
    await mute(page, touch);
    page.on('request', (request) => {
      if (/\/assets\/(?:guides|voices)\/[^?]+\.mp3(?:\?|$)/.test(request.url()))
        audio.push(request.url());
    });
  }
  await go(desktop, base, 'home');
  await checkIdentity(desktop, { metadata: true });
  await startQuietSession(desktop, false);
  const worlds = desktop.locator('.home-worlds [data-home-world]');
  const physicsWorld = desktop.locator('[data-home-world="physics"]');
  await desktop.locator('.home-worlds [data-home-world][aria-current="true"]').focus();
  for (let i = 0, count = await worlds.count(); i < count; i++) {
    if (await physicsWorld.evaluate(el => el === document.activeElement)) break;
    await desktop.keyboard.press('ArrowLeft');
  }
  assert.ok(await physicsWorld.evaluate(el => el === document.activeElement), 'The physics world is reachable by arrow keys');
  await activate(physicsWorld, false);
  await activate(desktop.locator('.home-stage .st-jump[href="#physics"]'), false);
  await activate(desktop.locator('[data-journey-launch][href="#physics/inertia"]'), false);
  await sciencePhase(desktop, 'lesson-intro');
  await scienceAction(desktop, 'lesson-object', false);
  await sciencePhase(desktop, 'lesson-landmark');
  assert.ok((await desktop.locator('.sc-app').textContent()).includes(note.landmark));
  await scienceAction(desktop, 'lesson-observe', false);
  await sciencePhase(desktop, 'lesson-observe');
  await scienceAction(desktop, 'play', false);
  await finishFirstReading(desktop, sceneId);
  await sciencePhase(desktop, 'lesson-change');
  await setPulse(desktop, scenario(scene, { index: 0 }).b.pulse, false);
  await scienceAction(desktop, 'lesson-run', false);
  await sciencePhase(desktop, 'lesson-check');
  await scienceAction(desktop, 'lesson-answer', false, 1 - note.answer);
  const afterMiss = await physics(desktop);
  assert.equal(afterMiss.lesson.revisit, true);
  assert.equal(afterMiss.discoveries, 0);
  assert.ok((await desktop.locator('.sc-app').textContent()).includes(note.clue));
  await transfer(desktop, phone);

  await go(phone, base, 'physics/inertia');
  await sciencePhase(phone, 'lesson-check');
  await checkIdentity(phone);
  await startQuietSession(phone, true);
  assert.equal((await physics(phone)).lesson.revisit, true);
  await scienceAction(phone, 'compare', true);
  await phone.locator('[data-compare-time]').waitFor();
  await scienceAction(phone, 'close', true);
  await scienceAction(phone, 'lesson-answer', true, note.answer);
  await sciencePhase(phone, 'lesson-explain');
  await scienceAction(phone, 'lesson-finish', true);
  await sciencePhase(phone, 'observe');
  assert.equal(
    (await physics(phone)).discoveries,
    0,
    'Completing the walk-through grants no independent success',
  );
  const applied = await solveIndependentMission(phone, scene, true);
  assert.equal(scene.challenges[applied.run.index].kind, 'transfer');
  assert.deepEqual(applied.clean, [applied.run.index]);
  assert.equal(applied.mastered, false);
  await scienceAction(phone, 'next', true);
  await sciencePhase(phone, 'observe');
  const independent = await solveIndependentMission(phone, scene, true);
  const mystery = scenario(scene, independent.run);
  assert.equal(mystery.challenge.kind, 'mystery');
  assert.notDeepEqual(mystery.a, mystery.b);
  assert.deepEqual(new Set(independent.clean), new Set([applied.run.index, independent.run.index]));
  assert.equal(independent.mastered, true);

  await go(phone, base, 'home');
  await activate(phone.locator('[data-show-topics]'), true);
  await activate(phone.locator('dialog[open] [data-home-world="knowledge"]'), true);
  await activate(phone.locator('.home-stage .st-jump[href="#knowledge"]'), true);
  await knowledgeAction(phone, 'time', true);
  await knowledgeStage(phone, 'first-show');
  await knowledgeAction(phone, 'demo-next', true);
  await knowledgeStage(phone, 'first-try');
  await knowledgeAction(phone, 'demo-pick', true, firstGames.time.trialAnswer);
  await knowledgeStage(phone, 'first-observe');
  await knowledgeAction(phone, 'demo-next', true);
  await knowledgeStage(phone, 'first-check');
  await knowledgeAction(phone, 'demo-pick', true, 1 - firstGames.time.checkAnswer);
  await knowledgeStage(phone, 'first-retry');
  assert.deepEqual((await knowledge(phone)).proofs || {}, {});
  await transfer(phone, desktop);

  await go(desktop, base, 'knowledge/resume');
  await knowledgeStage(desktop, 'first-retry');
  assert.equal((await physics(desktop)).history.at(-1).id, independent.run.id);
  assert.deepEqual((await physics(desktop)).clean, independent.clean);
  assert.equal((await physics(desktop)).mastered, true);
  assert.equal(
    await desktop.locator('academy-header .av-mute:visible').getAttribute('aria-pressed'),
    'true',
  );
  await knowledgeAction(desktop, 'demo-next', false);
  await knowledgeStage(desktop, 'first-check');
  await knowledgeAction(desktop, 'demo-pick', false, firstGames.time.checkAnswer);
  await knowledgeStage(desktop, 'first-done');
  assert.deepEqual((await knowledge(desktop)).proofs || {}, {});
  await knowledgeAction(desktop, 'demo-next', false);
  await knowledgeStage(desktop, 'order');
  const cardId = await completeIndependentTimeline(desktop);
  await transfer(desktop, phone);
  await go(phone, base, 'knowledge/resume');
  await knowledgeStage(phone, 'finish');
  assert.deepEqual((await knowledge(phone)).proofs[cardId], ['timeline']);
  assert.equal(
    await phone.locator('academy-header .av-mute:visible').getAttribute('aria-pressed'),
    'true',
  );
  assert.deepEqual(
    audio,
    [],
    'The quiet learner can finish both activities without fetching narration',
  );
  assert.deepEqual(errors, []);
  return { science: sceneId, lesson: note.object, timeline: cardId };
}
