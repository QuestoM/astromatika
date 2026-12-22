import { finishFirstReading, visibleScienceChoice } from './physics-observations-play.mjs';
import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { checkHeliumPrediction } from './science-prediction-play.mjs';
import { checkDrawingLabels } from './science-labels-play.mjs';
import { checkClueOnSmallPhone, checkScienceRoom } from './science-room-play.mjs';
import { science } from '../science-tracks.js';
import { controlLabel, defaults, scenario } from '../science-engine.js';
import { scienceFieldNotes } from '../science-field-notes.js';

const unisolate = (text) => text.replace(/[\u2066-\u2069]/g, '');

// Exercise real routes, controls, persisted attempts and both comparison frames.
export async function checkScience(browser, base) {
  const page = await newSignedInPage(browser, base, {
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const action = (name) => page.locator('[data-sc="' + name + '"]:visible').first();
  const record = (area, id) =>
    page.evaluate(
      ({ area, id }) => AstroAccounts.load('astromatika.' + area + '.v1').scenes[id],
      { area, id },
    );
  async function panelControl(selector) {
    const field = page.locator('.sc-visible ' + selector + ':visible').first();
    for (let i = 0; i < 32; i++) {
      if (await field.isVisible()) return field;
      const next = action('read-next');
      assert.ok((await next.isVisible()) && (await next.isEnabled()), 'Missing page for ' + selector);
      await next.click();
    }
    throw new Error('Control pager failed to converge: ' + selector);
  }
  async function openTool(label) {
    await page.locator('academy-header .ac-trigger').click();
    await page.getByRole('button', { name: label, exact: true }).click();
  }
  async function fits() {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const problems = await page.evaluate(() => {
      const bad = [],
        root = document.querySelector('.sc-app');
      if (
        document.documentElement.scrollHeight > innerHeight + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1
      )
        bad.push('document scroll');
      for (const el of root.querySelectorAll(
        'button:not(:disabled),a,input,select,canvas[role="img"]',
      )) {
        if (el.closest('[inert],template') || getComputedStyle(el).visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
          bad.push(el.tagName + ' outside');
        if (
          el.matches('button,a,input,select') &&
          !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          bad.push(el.tagName + ' covered');
      }
      return bad;
    });
    assert.deepEqual(problems, []);
  }
  async function setControl(control, value) {
    const el = await panelControl('[data-param="' + control.id + '"]' +
      (control.options ? '[value="' + value + '"]' : ''));
    if (control.options) {
      await el.check();
      assert.ok(await el.isChecked());
    } else {
      await el.focus();
      await page.keyboard.press('Home');
      const step = Number(await el.getAttribute('step'));
      for (let i = 0; i < Math.round((value - control.min) / step); i++)
        await page.keyboard.press('ArrowRight');
    }
    assert.equal(await el.inputValue(), String(value));
  }
  async function firstLesson(area, scene) {
    const phase = name => page.locator('.sc-app[data-phase="lesson-' + name + '"]');
    const target = scenario(scene, { index: 0 });
    await phase('intro').waitFor();
    assert.ok((await page.locator('.sc-panel h2').innerText()).includes('?'), 'The tour opens with its investigation question');
    await action('lesson-start').click();
    await phase('landmark').waitFor();
    assert.ok((await phase('landmark').textContent()).includes(scienceFieldNotes[scene.id].object));
    await action('lesson-observe').click();
    await phase('observe').waitFor();
    const firstLook = await page.locator('.sc-panel template').evaluate(el => el.content.querySelector('p').textContent);
    assert.ok(unisolate(await page.locator('.sc-instrument').getAttribute('aria-label')).includes(unisolate(firstLook)));
    await action('play').click();
    if (area === 'physics') await finishFirstReading(page, scene.id);
    await phase('change').waitFor();
    assert.ok(await action('lesson-run').isEnabled(), 'Assisted target placement is always available');
    if (scene.id === 'lunar-phases') {
      const slider = await panelControl('[data-param="phase"]');
      const canvas = page.locator('.sc-instrument');
      const value = () => slider.inputValue();
      const reading = async () => unisolate(await page.locator('.sc-reading').innerText());
      const goal = page.locator('.sc-visible [data-target]');
      // The page answers a pointer in its own frames, so every reading is given time to arrive.
      const eventually = async (read, expected, why) => {
        const fits = seen => (expected instanceof RegExp ? expected.test(seen) : seen === expected);
        const end = Date.now() + 5000;
        let seen = await read();
        while (!fits(seen) && Date.now() < end) {
          await page.waitForTimeout(50);
          seen = await read();
        }
        if (expected instanceof RegExp) assert.match(seen, expected, why);
        else assert.equal(seen, expected, why);
      };
      // The panel is laid out again when fonts arrive and when the window settles, which moves
      // the slider and the drawing. A place measured before that is no longer where they are.
      const atRest = async target => {
        await page.evaluate(() => document.fonts.ready);
        let last = '';
        for (let still = 0, frames = 0; frames < 240; frames++) {
          const box = await target.boundingBox();
          const now = box ? [box.x, box.y, box.width, box.height].join() : '';
          still = now && now === last ? still + 1 : 0;
          if (still === 3) return box;
          last = now;
          await page.evaluate(() => new Promise(done => requestAnimationFrame(done)));
        }
        throw new Error('The control never came to rest');
      };
      // A gesture is a fair test only while its target stays where the pointer was aimed. When a
      // layout pass moves the target in the middle, the gesture starts again from the new place.
      const gesture = async (target, act) => {
        for (let tries = 0; ; tries++) {
          const box = await atRest(target);
          await act(box);
          const now = await target.boundingBox();
          if (tries === 3 || (now && ['x', 'y', 'width', 'height'].every(side => now[side] === box[side]))) return;
          await page.mouse.up();
        }
      };
      const baseline = await canvas.evaluate(c => c.toDataURL());
      // Leaves the pointer down, so the checks that follow see the moon while she is still scrubbing.
      const drag = async (from, to) => {
        await gesture(slider, async ({ x, y, width, height }) => {
          const thumb = value => x + 8 + (width - 16) * value / 7;
          await page.mouse.move(thumb(from), y + height / 2);
          await page.mouse.down();
          await page.mouse.move(thumb(to), y + height / 2, { steps: 8 });
        });
        await eventually(value, String(to), 'The slider follows the pointer from ' + from + ' to ' + to);
        await eventually(reading, scene.readout({ phase: to }, scene.duration));
      };
      await drag(0, 3);
      await eventually(async () => (await canvas.evaluate(c => c.toDataURL())) !== baseline, true,
        'The moon changes while scrubbing, before running measurement B');
      await page.mouse.up();
      await eventually(reading, /ירח מתמלא.*85%/);
      await eventually(() => goal.getAttribute('data-reached'), 'false');
      await eventually(async () => unisolate(await goal.innerText()), /14\.8/);
      await page.reload();
      await phase('change').waitFor();
      assert.equal((await record(area, scene.id)).lesson.params.phase, 3);
      await eventually(value, '3', '11.1 days survives reloading the tour');
      await eventually(reading, scene.readout({ phase: 3 }, scene.duration));
      await gesture(canvas, async box => {
        const scale = Math.min(box.width / 800, box.height / 400);
        const orbitX = x => box.x + (box.width - 800 * scale) / 2 + x * scale;
        const orbitY = box.y + box.height / 2;
        await page.mouse.move(orbitX(135), orbitY);
        await page.mouse.down();
        await page.mouse.move(orbitX(355), orbitY, { steps: 8 });
        await page.mouse.up();
      });
      await eventually(value, '4', 'Dragging the moon in its orbit also updates the slider');
      await eventually(reading, /ירח מלא.*100%/);
      await eventually(() => goal.getAttribute('data-reached'), 'true');
      await drag(4, 5); // 18.5 days: waxing and waning have the same fraction but different phases.
      await page.mouse.up();
      await eventually(reading, /ירח מתמעט.*85%/);
      assert.match(await action('lesson-run').innerText(), /כווני בשבילי/);
    } else {
      for (const c of target.changed) await setControl(c, target.b[c.id]);
      await page.reload();
      await phase('change').waitFor();
      assert.deepEqual((await record(area, scene.id)).lesson.params, target.b);
      assert.equal(await action('lesson-run').innerText(), 'נבדוק מה השתנה');
      assert.equal(unisolate(await page.locator('.sc-reading').innerText()), scene.readout(target.b, scene.duration));
    }
    const dialBeforeReview = (await record(area, scene.id)).lesson;
    await reviewObservation(scene, target.a);
    assert.deepEqual((await record(area, scene.id)).lesson, dialBeforeReview, 'Review preserves the adjusted instrument and lesson');
    await action('lesson-run').click();
    await phase('check').waitFor();
    const originalViewport = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 480 });
    async function reviewPair() {
      const compare = page.locator('.sc-sides [data-sc="compare"]');
      await compare.click();
      const timeline = page.locator('[data-compare-time]');
      assert.ok(await timeline.evaluate(el => el === document.activeElement));
      assert.equal(await page.locator('[data-duet]').count(), 2);
      await action('close').click();
      assert.ok(await compare.evaluate(el => el === document.activeElement));
    }
    await reviewPair();
    const observation = scienceFieldNotes[scene.id];
    await (await visibleScienceChoice(page, 'lesson-answer', 1 - observation.answer)).click();
    await visibleScienceChoice(page, 'lesson-answer', observation.answer);
    await page.locator('.sc-visible .sc-field-clue').waitFor();
    assert.equal(await page.locator('.sc-panel h2').textContent(), observation.question, 'a retry keeps the original question');
    assert.equal(await page.locator('[data-sc="lesson-answer"][data-missed]').getAttribute('data-choice'), String(1 - observation.answer));
    await fits();
    const pager = page.locator('.sc-pages span:visible');
    const totalPages = await pager.count() ? (await pager.textContent()).split('/')[1] : 1;
    assert.ok(Number(totalPages) <= 5, 'The retry clue and original question fit in a few readable pages');
    await (await visibleScienceChoice(page, 'lesson-answer', observation.answer)).click();
    await phase('explain').waitFor();
    await reviewPair();
    await page.setViewportSize(originalViewport);
    await page.waitForFunction(({width,height}) => {
      const shell = document.body.getBoundingClientRect();
      return Math.abs(shell.width - width) < 1 && Math.abs(shell.height - height) < 1;
    }, originalViewport);
    await fits();
    if (scene.id === 'lever-balance') {
      // Exercise a late line wrap synchronously, before the next resize observer
      // callback. The last unit must stay readable and clickable in this frame.
      const clear = await phase('explain').evaluate(root => {
        const last = root.querySelector('.sc-visible > :last-child');
        const action = root.querySelector('.sc-actions');
        const extra = document.createElement('br');
        last.prepend(extra);
        const bottom = last.getBoundingClientRect().bottom;
        const top = action.getBoundingClientRect().top;
        extra.remove();
        return bottom <= top;
      });
      assert.ok(clear, 'A measurement must not disappear behind the next action');
    }
    const explanation = unisolate(await phase('explain').textContent());
    assert.ok(explanation.includes('לפני השינוי · ' + scene.readout(target.a, scene.duration)));
    assert.ok(explanation.includes('אחרי השינוי · ' + scene.readout(target.b, scene.duration)));
    for (const side of ['a', 'b']) {
      await action('side-' + side).click();
      assert.equal(await action('side-' + side).getAttribute('aria-pressed'), 'true');
      assert.equal(unisolate(await page.locator('.sc-reading').innerText()), scene.readout(target[side], scene.duration));
    }
    await action('lesson-finish').click();
    await page.waitForURL(url => url.hash === '#' + area + '/' + scene.id + '/mission');
    await action('play').waitFor();
    const entry = await record(area, scene.id);
    assert.equal(entry.lesson.phase, 'done');
    assert.equal(entry.discoveries, 0, 'Guided observation earns no independent score');
    const mission = entry.run;
    await openTool('הדרכה עם ' + science[area].host);
    await phase('intro').waitFor();
    await action('lesson-skip').click();
    await action('play').waitFor();
    const resumed = (await record(area, scene.id)).run;
    assert.deepEqual(resumed, { ...mission, helped: true }, 'Requested coaching preserves the mission checkpoint');
  }
  async function reviewObservation(scene, baseline) {
    await action('review-first').click();
    const scrub = page.locator('[data-compare-time]');
    assert.ok(await scrub.evaluate(el => document.activeElement === el));
    assert.equal(await page.locator('[data-duet]').count(), 1, 'Only the measurement already made is visible');
    await page.keyboard.press('Home');
    await action('compare-play').click();
    assert.equal(unisolate(await page.locator('[data-duet-value="0"]').innerText()), scene.readout(baseline, scene.duration / 4));
    await fits();
    await page.keyboard.press('Escape');
    assert.ok(await action('review-first').evaluate(el => document.activeElement === el));
  }
  async function compareAt(scene, a, b) {
    await page.locator('[data-duet="0"]').waitFor();
    const scrub = page.locator('[data-compare-time]');
    await scrub.focus();
    await page.keyboard.press('Home');
    assert.equal(await scrub.inputValue(), '0');
    await action('compare-play').click();
    assert.equal(await scrub.inputValue(), '25');
    for (const [i, params] of [a, b].entries()) {
      const observed = unisolate(await page.locator('[data-duet-value="' + i + '"]').innerText());
      assert.equal(observed, scene.readout(params, scene.duration / 4));
    }
  }
  try {
    const physics = await science.physics.load();
    const inertia = physics.find((s) => s.id === science.physics.first);
    const physicsUrl = base + '#physics';
    await page.goto(physicsUrl);
    await checkDrawingLabels(page);
    await page.locator('[data-journey-launch][href="#physics/' + inertia.id + '"]').click();
    await firstLesson('physics', inertia);
    await page.goto(base + '#physics/' + inertia.id);
    await page.locator('.sc-instrument').waitFor();
    await action('pin').click();
    assert.equal(await action('compare-free').isDisabled(), true);
    const control = inertia.controls[0],
      a = defaults(inertia),
      b = { ...a, [control.id]: control.max };
    await setControl(control, control.max);
    await action('compare-free').click();
    await compareAt(inertia, a, b);
    await page.setViewportSize({ width: 568, height: 320 });
    await fits();
    await action('close').click();
    let entry = await record('physics', inertia.id);
    assert.deepEqual(entry.reference, a);
    assert.equal(entry.discoveries, 0, 'free comparisons do not earn a mission result');
    await openTool('ההסבר המדעי');
    await page.locator('.sc-fieldbook').waitFor();
    assert.equal(await page.locator('.sc-fieldbook a[href^="http"]').count(), 0);
    assert.equal(await (await panelControl('.sc-bridge')).getAttribute('href'), '#astronomy/orbital-periods');
    await fits();
    await action('case-show').click();
    assert.match(await page.locator('.sc-panel h2').innerText(), /התיק באוטובוס/);
    await (await panelControl('[data-sc="case-answer"][data-index="1"]')).click();
    assert.match(await page.locator('.sc-case-answer').innerText(), /לעבר הנהגת/);
    await fits();
    await page.keyboard.press('Escape');
    await page.goto(base + '#physics/notebook');
    await page.locator('.sc-fieldbook').waitFor();
    assert.match(await page.locator('.sc-panel h2').innerText(), /התיק באוטובוס/);
    await action('note-next').click();
    assert.equal(new URL(page.url()).hash, '#physics/notebook/lever-balance');
    await page.reload();
    await page.locator('.sc-fieldbook').waitFor();
    await (await panelControl('[data-sc="case-answer"][data-index="1"]')).click();
    await action('case-try').click();
    const dial = await panelControl('[data-sc="case-switch"][data-index="1"]');
    await dial.click();
    assert.match(await (await panelControl('.sc-field-result')).innerText(), /הקורה מאוזנת/);
    await fits();
    assert.deepEqual(await record('physics', inertia.id), entry, 'Journal trials preserve actual progress');
    await page.goto(base + '#physics/notebook/free-fall');
    await page.getByText('שתי הזמנות למסיבה', { exact:true }).waitFor();
    assert.equal(await page.locator('.sc-field-preview a').getAttribute('href'), '#physics/map/1');
    await (await panelControl('[data-sc="case-answer"][data-index="0"]')).click();
    assert.equal(await action('case-try').count(), 0, 'A journal cannot unlock a restricted experiment');

    // The two camera angles and the sliders control the same machine. The
    // reading, optional guide and saved trial must agree after moving a load.
    await page.setViewportSize({ width: 1280, height: 720 });
    const lever = physics.find(s => s.id === 'lever-balance');
    await page.goto(base + '#physics/' + lever.id);
    await firstLesson('physics', lever);
    await page.goto(base + '#physics/' + lever.id);
    const response = () => page.locator('.sc-visible [data-free-trial]').getAttribute('data-free-trial');
    assert.equal(await response(), 'lever-yard-ready');
    await action('play').click();
    assert.equal(await response(), 'lever-yard-left');
    const setup = (await record('physics', lever.id)).free.params;
    await action('rotate-view').click();
    assert.equal(await action('rotate-view').getAttribute('aria-label'), 'מבט מלפנים');
    await setControl(lever.controls[1], 30);
    assert.equal(await response(), 'lever-yard-ready');
    await action('play').click();
    assert.equal(await response(), 'lever-yard-level');
    assert.equal((await record('physics', lever.id)).free.params.mass, setup.mass);
    await setControl(lever.controls[0], 3);
    await action('play').click();
    assert.equal(await response(), 'lever-yard-right');
    await page.reload();
    await page.locator('.sc-app[data-phase="free"]').waitFor();
    assert.equal(await response(), 'lever-yard-right');
    assert.equal((await record('physics', lever.id)).mastered, false);

    const astro = await science.astronomy.load();
    const moon = astro.find((s) => s.id === science.astronomy.first);
    await page.goto(base + '#astronomy');
    await page.locator('[data-journey-launch][href="#astronomy/' + moon.id + '"]').click();
    await page.setViewportSize({ width: 1280, height: 720 });
    await firstLesson('astronomy', moon);
    const steps = ['guided', 'wrong', 'repair', 'hint', 'repair', 'clean', 'clean'];
    for (const [i, step] of steps.entries()) {
      await action('play').click();
      entry = await record('astronomy', moon.id);
      const model = scenario(moon, entry.run);
      const mystery = model.challenge.kind === 'mystery';
      assert.equal(entry.run.phase, mystery ? 'predict' : 'tune');
      if (mystery) {
        assert.equal(step, 'clean');
        // The clue stays in the table of measurements, beside her own reading
        // and in the same view as every answer.
        const observation = page.locator('.sc-board [data-row="b"] .sc-measured');
        assert.equal(unisolate(await observation.innerText()), 'המדידה המסתורית · ' + model.challenge.observation);
        assert.equal(unisolate(await page.locator('.sc-board [data-row="a"] .sc-measured').innerText()), moon.readout(model.a, moon.duration));
        assert.equal(await page.locator('.sc-board [data-set="b"]').innerText(), '?', 'The table never gives away the setting she is looking for');
        assert.equal(await page.locator('[data-sc="answer"]:visible').count(), model.challenge.choices.length);
        await page.reload();
        await action('answer').waitFor();
        assert.equal((await record('astronomy', moon.id)).run.index, entry.run.index);
      }
      if (step === 'clean' && !entry.run.helped) {
        await reviewObservation(moon, model.a);
        assert.deepEqual((await record('astronomy', moon.id)).run, entry.run, 'Looking back at evidence keeps independent credit');
      }
      if (step === 'hint') {
        await openTool('רמז למשימה');
        await action('close').click();
      }
      if (!mystery && i !== 0) for (const c of model.changed) await setControl(c, model.b[c.id]);
      if (i === 0) assert.match(await action('predict').innerText(), /כווני בשבילי/);
      assert.equal(
        unisolate(await page.locator('.sc-reading').innerText()),
        moon.readout(model.a, moon.duration),
      );
      const rows = side => page.locator('.sc-board [data-row="' + side + '"] .sc-measured');
      if (!mystery) {
        await action('predict').click();
        await action('answer').waitFor();
        assert.match(await rows('b').innerText(), /זו התחזית שלך/);
        assert.ok(!unisolate(await page.locator('.sc-bench').innerText()).includes(moon.readout(model.b, moon.duration)),
          'The second measurement stays hidden until she has made a prediction');
      }
      const answer =
        step === 'wrong'
          ? (model.challenge.answer + 1) % model.challenge.choices.length
          : model.challenge.answer;
      if (i === 0) {
        const forecast = (await record('astronomy', moon.id)).run;
        assert.equal(forecast.helped, true, 'Explicit placement assistance is recorded');
        await page.reload();
        await action('answer').waitFor();
        const restored = (await record('astronomy', moon.id)).run;
        assert.deepEqual(
          [restored.id, restored.index, restored.phase, restored.params],
          [forecast.id, forecast.index, 'predict', model.b],
        );
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
      await page.locator('[data-sc="answer"][data-choice="' + answer + '"]').click();
      if (i === 0) {
        await action('play').click();
        const pending = (await record('astronomy', moon.id)).run;
        assert.equal(pending.phase, 'reveal');
        assert.equal(pending.answer, answer);
        await page.reload();
        await action('play').waitFor();
        const restored = (await record('astronomy', moon.id)).run;
        assert.equal(restored.id, pending.id);
        assert.equal(restored.answer, answer);
        assert.equal(restored.t, pending.t);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await action('play').click();
      }
      await action('next').waitFor();
      entry = await record('astronomy', moon.id);
      assert.equal(entry.run.phase, 'result');
      const feedback = await page.locator('template[data-content]').evaluate(t => ({
        previous: t.content.querySelector('.sc-chosen bdi')?.textContent || '',
        answer: t.content.querySelector('.sc-confirmed bdi')?.textContent,
        why: t.content.querySelector('.sc-confirmed + p')?.textContent,
      }));
      const c = model.challenge;
      assert.equal(unisolate(feedback.previous), step === 'wrong' ? '״' + c.choices[answer] + '״' : '');
      assert.equal(unisolate(feedback.answer), '״' + c.choices[c.answer] + '״');
      assert.equal(unisolate(feedback.why), c.why);
      assert.equal(await action('next').innerText(), entry.needsCoach ? 'לתרגול עם לירה' : 'לחקירה עצמאית');
      assert.equal(entry.discoveries, i + 1);
      assert.equal(entry.history.at(-1).correct, step !== 'wrong');
      assert.equal(entry.history.at(-1).assisted, !['wrong', 'clean'].includes(step));
      const expectedClean = i < 5 ? 0 : i - 4;
      assert.equal(new Set(entry.clean).size, expectedClean);
      assert.equal(entry.mastered, expectedClean >= 2);
      const news = await page.locator('template[data-content]').evaluate(t => t.content.querySelector('.sc-seal p').textContent);
      assert.match(news, entry.run.guided && step !== 'wrong' ? /תרגול עם לירה/ : step === 'wrong' ? /לירה תלווה אותך/ :
        entry.run.helped ? /נרשם כתרגול/ : entry.mastered ? /חותם חקר הושג/ : /תחזית עצמאית אחת נרשמה/,
        'The result says what this prediction added to the seal: ' + step);
      for (const side of ['a', 'b'])
        assert.equal(unisolate(await rows(side).innerText()), moon.readout(model[side], moon.duration), 'Both measurements stay on the table');
      if (i === 0) {
        await page.locator('.sc-sides [data-sc="compare"]').click();
        await compareAt(moon, model.a, model.b);
        await page.setViewportSize({ width: 320, height: 480 });
        await fits();
        await action('close').click();
        assert.equal((await record('astronomy', moon.id)).discoveries, i + 1, 'replay cannot re-score');
        await page.setViewportSize({ width: 1280, height: 720 });
      }
      if (i + 1 < steps.length) await action('next').click();
    }
    await page.reload();
    await action('next').waitFor();
    const earned = await record('astronomy', moon.id);
    assert.ok(earned.mastered);
    await page.goto(base + '#astronomy/map/1/stations');
    const revisit = page.locator('[data-station="' + moon.id + '"]');
    assert.equal(await revisit.getAttribute('href'), '#astronomy/' + moon.id + '/mission/next');
    await revisit.click();
    await page.waitForURL(url => url.hash === '#astronomy/' + moon.id + '/mission');
    await action('play').waitFor();
    const reopened = await record('astronomy', moon.id);
    assert.notEqual(reopened.run.id, earned.run.id);
    assert.deepEqual(reopened.history, earned.history);
    assert.deepEqual(reopened.clean, earned.clean);
    await page.reload();
    await action('play').waitFor();
    assert.equal((await record('astronomy', moon.id)).run.id, reopened.run.id);
    await page.goto(base + '#physics/inertia');
    const hand = page.locator('[data-hand]');
    await hand.focus();
    await page.keyboard.down('Space');
    await page.waitForTimeout(500);
    await page.keyboard.up('Space');
    const held = (await record('physics', 'inertia')).free;
    assert.ok(held.params.pulse > 0.2 && held.params.pulse < 1.6);
    assert.equal(held.t, 5);
    await page.reload();
    await hand.waitFor();
    assert.equal(
      Number(await page.locator('.sc-visible [data-param=pulse]').inputValue()),
      held.params.pulse,
    );
    // A mystery may hide the very setting she has just measured. The table still
    // names that setting, or there is nothing to compare the clue with.
    const repeated = inertia.challenges.findIndex((c, index) => c.kind === 'mystery' && !scenario(inertia, { index }).changed.length);
    const known = scenario(inertia, { index: repeated }).a;
    await page.evaluate(([index, params, t]) => {
      const key = 'astromatika.physics.v1', doc = AstroAccounts.load(key);
      const run = { id: 'repeated-setting', index, phase: 'predict', guided: false, helped: false, params, t, answer: null, scored: false };
      AstroAccounts.save(key, { ...doc, scenes: { ...doc.scenes, inertia: { ...doc.scenes.inertia, run } } });
    }, [repeated, known, inertia.duration]);
    await page.goto(base + '#physics/inertia/mission');
    await page.reload();
    await page.locator('.sc-app[data-phase="predict"]').waitFor();
    const settingOf = side => page.locator('.sc-board [data-set="' + side + '"]');
    assert.equal(unisolate(await settingOf('a').innerText()), controlLabel(control, known[control.id]));
    assert.equal(await settingOf('b').innerText(), '?');
    assert.match(await page.locator('.sc-board-head').innerText(), /מחפשות: משך הדחיפה/);
    await page.locator('[data-sc="answer"][data-choice="' + inertia.challenges[repeated].answer + '"]').click();
    await action('next').waitFor();
    await page.locator('.sc-sides [data-sc="compare"]').click();
    for (const caption of await page.locator('.sc-duet-card figcaption').allInnerTexts())
      assert.ok(caption.includes(control.label + ' · ' + controlLabel(control, known[control.id])), caption);
    await action('close').click();
    // Starting directly keeps the first observation available at the learner's
    // pace. Rewinding or leaving the screen cannot count as a prediction.
    for (const [area, id, next] of [['physics', 'wave-rope', 'reading'], ['astronomy', 'rotation', 'change']]) {
      await page.setViewportSize({width:390, height:844});
      await page.goto(base + '#' + area + '/' + id);
      await action('lesson-launch').click();
      const time = page.locator('.sc-rewind [data-scrub]');
      assert.equal(await time.inputValue(), '100');
      const final = await page.locator('.sc-reading').innerText();
      await time.fill('25');
      await page.reload();
      assert.equal(await time.inputValue(), '25');
      await fits();
      await action('lesson-review').click();
      await page.locator('.sc-app[data-phase="lesson-' + next + '"]').waitFor();
      assert.equal((await record(area, id)).discoveries, 0);
      assert.equal(await page.locator('.sc-reading').textContent(), final);
    }
    await page.setViewportSize({width:1280, height:720});
    await checkHeliumPrediction(page, base);
    await checkScienceRoom(page, base);
    await checkClueOnSmallPhone(browser, base);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
