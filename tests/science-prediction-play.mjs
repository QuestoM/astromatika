import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { scenario } from '../science-engine.js';
import { visibleScienceChoice } from './physics-observations-play.mjs';
import { newSignedInPage } from './signed-in-fixture.mjs';

const visibleText = value => value.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
const action = (page, name) => page.locator('[data-sc="' + name + '"]:visible').first();

// A transfer has no reference paragraph. An empty evidence pane once covered
// answer centers in WebKit even though all the buttons looked visible.
export async function checkCompactTransferTargets(browser, base, device) {
  const viewport = {width:320, height:480};
  const page = await newSignedInPage(browser, base, {...device, viewport, screen:viewport, reducedMotion:'reduce'});
  try {
    await page.goto(new URL('#physics', base).href);
    if (!await page.evaluate(() => window.__astroLocalAccounts === true)) return;
    await page.locator('[data-seals]').waitFor();
    const scene = (await science.physics.load()).find(s => s.id === 'force-mass');
    const index = scene.challenges.findIndex(c => c.kind === 'transfer');
    const {b, challenge} = scenario(scene, {index});
    await page.evaluate(({index, params, time}) => {
      const run = {id:'cart-transfer', index, params, phase:'predict', t:time, guided:false, helped:false, scored:false};
      AstroAccounts.save('astromatika.physics.v1', {version:1, scenes:{
        inertia:{mastered:true}, 'lever-balance':{mastered:true}, 'wave-rope':{mastered:true},
        'force-mass':{attempts:2, guidedDone:true, lesson:{phase:'done'}, run},
      }});
    }, {index, params:b, time:scene.duration});
    await page.goto(new URL('#physics/force-mass/mission', base).href);
    await visibleScienceChoice(page, 'answer', challenge.answer);
    const options = page.locator('[data-sc=answer]:visible');
    assert.equal(await options.count(), challenge.choices.length);
    for (const option of await options.all()) {
      assert.ok(await option.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width/2, r.top + r.height/2));
      }), 'the center of each answer must receive touch input');
    }
    const correct = options.and(page.locator('[data-choice="' + challenge.answer + '"]'));
    const r = await correct.boundingBox();
    // The account merger reorders object keys even when this run is untouched.
    // Deliver another station's pinned measurement just before the actual tap.
    await page.evaluate(async () => {
      const { mergeProgressKey } = await import('./progress-merge.js?v=10');
      const key = 'astromatika.physics.v1', base = AstroAccounts.load(key);
      const otherDevice = structuredClone(base);
      otherDevice.scenes.inertia.reference = {pulse:1.5};
      AstroAccounts.save(key, mergeProgressKey(key, base, base, otherDevice));
    });
    await page.touchscreen.tap(r.x + r.width/2, r.y + r.height/2);
    await page.locator('.sc-app[data-phase=result]').waitFor();
    const saved = await page.evaluate(() => AstroAccounts.load('astromatika.physics.v1').scenes);
    assert.deepEqual(saved.inertia.reference, {pulse:1.5});
    assert.equal(saved['force-mass'].history.length, 1);
    assert.ok(saved['force-mass'].history[0].correct);
  } finally {
    await page.close();
  }
}

export async function checkHeliumPrediction(page, base) {
  if (!await page.evaluate(() => window.__astroLocalAccounts === true)) return;
  const scene = (await science.physics.load()).find(s => s.id === 'thermal-particles');
  const index = scene.challenges.findIndex(c => c.setup.temperature === 200 && c.target.temperature === 500);
  assert.ok(index >= 0);
  const { a, b, challenge } = scenario(scene, { index });
  // Restore a real independent round just before changing the temperature.
  // All actions from the dial through scoring go through the normal player.
  await page.evaluate(({ id, index, params }) => {
    const key = 'astromatika.physics.v1', doc = AstroAccounts.load(key);
    const run = {id:'helium-prediction', index, phase:'tune', t:0, params, guided:false, helped:false, scored:false};
    AstroAccounts.save(key, {...doc, scenes:{...doc.scenes, [id]:{
      ...doc.scenes[id], attempts:2, lesson:{phase:'done'}, guidedDone:true, run,
    }}});
  }, {id:scene.id, index, params:a});
  const record = () => page.evaluate(() => AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles']);
  await page.goto(new URL('#physics/thermal-particles/mission', base).href);
  await page.locator('.sc-visible [data-param=temperature]').fill(String(b.temperature));
  await action(page, 'predict').click();

  const question = page.locator('h2.sc-prediction-prompt');
  await question.waitFor();
  assert.equal(await question.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle === 'none'), true,
    'the spoken question receives focus without being styled as an interactive button');
  const group = page.locator('.sc-prediction-panel [role=group]');
  assert.equal(await group.getAttribute('aria-labelledby'), await question.getAttribute('id'));
  const focusAnswer = group.locator('[data-choice]').first();
  await focusAnswer.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await focusAnswer.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== 'none'),
    'a keyboard user can see which answer is focused');
  assert.equal((await record()).run.helped, false);

  // The same pending answer must remain reachable when a phone rotates.
  for (const viewport of [{width:320, height:480}, {width:568, height:320}]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await visibleScienceChoice(page, 'answer', challenge.answer);
    assert.equal(visibleText(await question.textContent()), challenge.predict);
    const options = group.locator('[data-sc=answer]:visible');
    assert.equal(await options.count(), challenge.choices.length);
    for (const option of await options.all()) {
      const choice = Number(await option.getAttribute('data-choice'));
      assert.equal(visibleText(await option.innerText()), challenge.choices[choice]);
      assert.ok(await option.evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.left >= -1 && r.top >= -1 && r.right <= innerWidth+1 && r.bottom <= innerHeight+1 &&
          el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
      }), 'each answer can be selected in ' + viewport.width + '×' + viewport.height);
    }
    assert.ok(!(await page.locator('.sc-panel').innerText()).includes(challenge.hint));
  }

  await action(page, 'prediction-hint').click();
  assert.ok((await page.locator('.sc-visible').innerText()).includes(challenge.hint));
  assert.equal((await record()).run.helped, true);
  await action(page, 'close').click();
  const pending = await record();
  await (await visibleScienceChoice(page, 'answer', challenge.answer)).click();
  await page.locator('.sc-app[data-phase=result]').waitFor();
  const completed = await record(), attempt = completed.history.at(-1);
  assert.ok(attempt.correct && attempt.assisted, 'the explicit hint and the correct response both survive');

  // A device still showing the original question receives the finished run
  // just before the learner presses Enter. Keep the one real score.
  const saveCheckpoint = checkpoint => page.evaluate(({id, checkpoint}) => {
    const key = 'astromatika.physics.v1', doc = AstroAccounts.load(key);
    doc.scenes[id] = checkpoint;
    AstroAccounts.save(key, doc);
  }, {id:scene.id, checkpoint});
  await page.goto(new URL('#physics', base).href);
  await page.locator('[data-seals]').waitFor();
  await saveCheckpoint(pending);
  await page.goto(new URL('#physics/thermal-particles/mission', base).href);
  const staleAnswer = await visibleScienceChoice(page, 'answer', (challenge.answer + 1) % challenge.choices.length);
  await saveCheckpoint(completed);
  await staleAnswer.press('Enter');
  await page.locator('.sc-app[data-phase=result]').waitFor();
  const resumed = await record();
  assert.deepEqual(resumed.history, completed.history);
  assert.equal(resumed.attempts, completed.attempts);
  assert.equal(resumed.run.answer, challenge.answer);
}
