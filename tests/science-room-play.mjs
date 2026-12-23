// The laboratory in the states a first visit does not reach: a photographed
// reference, an enlarged drawing, a locked station, the notebook and the topics.
import assert from 'node:assert/strict';
import { physicsLevels, sealGoal } from '../physics-progression.js';
import { science } from '../science-tracks.js';
import { scenario } from '../science-engine.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

const key = 'astromatika.physics.v1';

// The smallest phone has no room for the table beside a clue and its answers.
// The clue sends her to the drawing, so the drawing is there with them.
export async function checkClueOnSmallPhone(browser, base) {
  const viewport = { width: 320, height: 568 };
  const page = await newSignedInPage(browser, base, { viewport, screen: viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  try {
    await page.goto(base + '#physics');
    if (!await page.evaluate(() => window.__astroLocalAccounts === true)) return;
    await page.locator('[data-seals]').waitFor();
    const lever = (await science.physics.load()).find((scene) => scene.id === 'lever-balance');
    await page.evaluate(([name, params]) => AstroAccounts.save(name, { version: 1, scenes: {
      'lever-balance': { lesson: { phase: 'check', params, revisit: true, t: 100 } } } }), [key, scenario(lever, { index: 0 }).b]);
    await page.goto(base + '#physics/' + lever.id);
    await page.locator('.sc-app[data-phase="lesson-check"]').waitFor();
    await page.locator('[data-expand] [data-sc="read-next"]').tap();
    const clue = page.locator('.sc-visible .sc-field-clue');
    await clue.waitFor();
    const seen = await Promise.all([clue, page.locator('.sc-instrument'), ...await page.locator('[data-sc="lesson-answer"]').all()]
      .map((part) => part.boundingBox()));
    assert.equal(seen.length, 4, 'the clue, the drawing and two answers');
    for (const box of seen) assert.ok(box && box.height > 40 && box.y >= 0 && box.y + box.height <= viewport.height, JSON.stringify(seen));
    assert.ok(seen[1].height > 90, 'the drawing is large enough to look at');
  } finally {
    await page.close();
  }
}

export async function checkScienceRoom(page, base) {
  const action = (name) => page.locator('[data-sc="' + name + '"]:visible').first();
  const settled = () => page.evaluate(() => document.fonts.ready.then(() =>
    new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
  // The drawing is letterboxed, so its real width follows from both sides.
  const drawing = () => page.locator('.sc-instrument').evaluate((canvas) => {
    const { width, height } = canvas.getBoundingClientRect();
    return Math.min(width, height * 2);
  });
  const mainActions = () => page.locator('.sc-app .sc-primary:visible').count();
  // Arrive from another screen, as she would, so the station reads its saved record.
  const enter = async (id, phase) => {
    await page.goto(base + '#physics/notebook/' + id);
    await page.goto(base + '#physics/' + id);
    await page.locator('.sc-app[data-phase="' + phase + '"]').waitFor();
    await settled();
  };
  const record = (id, patch) => page.evaluate(([name, id, patch]) => {
    const doc = AstroAccounts.load(name);
    AstroAccounts.save(name, { ...doc, scenes: { ...doc.scenes, [id]: { ...doc.scenes[id], ...patch } } });
  }, [key, id, patch]);
  const stations = await science.physics.load();
  const [lever, rope] = ['lever-balance', 'wave-rope'].map((id) => stations.find((scene) => scene.id === id));
  const saved = await page.evaluate((name) => AstroAccounts.load(name), key);
  const viewport = page.viewportSize();
  try {
    await page.evaluate((name) => {
      const known = { lesson: { phase: 'done' }, guidedDone: true, attempts: 1 };
      AstroAccounts.save(name, { version: 1, last: 'lever-balance', lastMode: 'free', scenes: {
        'lever-balance': known, inertia: { ...known, mastered: true, clean: [1, 2], discoveries: 2 } } });
    }, key);

    // On the smallest phones the dials open on a page of their own.
    for (const [width, height, dials] of [[390, 844, 2], [360, 640, 0], [320, 568, 0], [844, 390, 2]]) {
      const at = width + 'x' + height + ' ';
      await page.setViewportSize({ width, height });
      await enter(lever.id, 'free');
      const regular = await drawing();
      if (width > height) {
        await action('enlarge').click();
        await page.locator('.sc-theater').waitFor();
        await settled();
        assert.ok(await drawing() > regular * 1.4, at + 'an enlarged drawing is really larger');
        await action('enlarge').click();
        await page.locator('.sc-theater').waitFor({ state: 'detached' });
        await settled();
      }
      await action('pin').click();
      await settled();
      assert.ok(await drawing() > 170, at + 'photographing a setting keeps the instrument in sight');
      assert.equal(await page.locator('.sc-visible [data-param]').count(), dials, at + 'the dials stay beside the photographed setting');
      // Until a dial moves there is nothing to compare, and the button says so.
      assert.equal(await action('compare-free').innerText(), 'כווני אחרת והשווי', at);
      assert.ok(await action('compare-free').isDisabled(), at);
      const amounts = await page.locator('.sc-set[data-set="a"] .sc-amount').evaluateAll((nodes) => nodes.map((node) => {
        const { bottom, top } = node.getBoundingClientRect();
        return { bottom, top, text: node.textContent.replace(/[\u2066-\u2069]/g, '') };
      }));
      assert.deepEqual(amounts.map(({ text }) => text), ['2 ק״ג', '20 ס״מ'], at);
      assert.ok(amounts[1].top > amounts[0].bottom - 4, at + 'each setting has a line of its own, in the order of the dials');
      if (!dials) await page.locator('[data-expand] [data-sc="read-next"]').click();
      await page.locator('.sc-visible [data-param="' + lever.controls[0].id + '"]').press('ArrowRight');
      assert.equal(await action('compare-free').innerText(), 'השווי למצולם', at);
      assert.ok(await action('compare-free').isEnabled(), at);
      await action('compare-free').click();
      const time = await page.locator('[data-compare-time]').boundingBox();
      assert.ok(time.width > width * 0.4, at + 'the shared time line is long enough to choose a moment');
      await action('close').click();
      await page.goto(base + '#physics/notebook/lever-balance');
      await record(lever.id, { reference: null, free: null });
    }

    // On a small phone the answers open over the drawing, never over the evidence.
    await record(lever.id, { lesson: { phase: 'check', params: scenario(lever, { index: 0 }).b } });
    for (const [width, height] of [[360, 640], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await enter(lever.id, 'lesson-check');
      const open = page.locator('[data-expand] [data-sc="read-next"]');
      if (await open.isVisible()) await open.click();
      await settled();
      assert.ok(await page.locator('[data-sc="lesson-answer"]:visible').count() > 1, width + ' answers');
      assert.equal(await page.locator('.sc-board .sc-row:visible').count(), 2, width + ' both measurements beside the answers');
    }
    await record(lever.id, { lesson: { phase: 'done' } });

    // A word she can tap keeps the full stop, comma or question mark after it,
    // in the text and in the table of measurements.
    const strayMarks = () => page.locator('.sc-visible, .sc-measured').evaluateAll((boxes) => boxes.flatMap((box) => {
      const strays = [];
      for (const term of box.querySelectorAll('.concept-term, .unit-term')) {
        if (!term.getClientRects().length) continue;
        const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: ({ data }) =>
          data ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
        texts.currentNode = term.lastChild;
        const next = texts.nextNode();
        if (!next || !/^\u2069*[ ]?[.,:;!?)·]/.test(next.data)) continue;
        const mark = document.createRange(), at = /[.,:;!?)·]/.exec(next.data).index;
        mark.setStart(next, at);
        mark.setEnd(next, at + 1);
        if (mark.getBoundingClientRect().top > [...term.getClientRects()].at(-1).bottom - 4) strays.push(term.textContent + next.data.slice(0, 6));
      }
      return strays;
    }));
    await page.setViewportSize({ width: 360, height: 640 });
    for (const id of ['inertia', 'lever-balance', 'wave-rope', 'thermal-particles', 'electric-loop']) {
      await page.goto(base + '#physics/' + id);
      await page.locator('.sc-app[data-phase]').waitFor();
      await settled();
      assert.deepEqual(await strayMarks(), [], id);
    }

    // The lowest window has no height for a drawing beside the dials. The way to
    // the large one stays on the page.
    await page.setViewportSize({ width: 568, height: 320 });
    await enter(lever.id, 'free');
    await action('enlarge').click();
    await page.locator('.sc-theater').waitFor();
    await settled();
    assert.ok(await drawing() > 320, 'a low window can still show the drawing');

    // When the first run ends there is nothing left to pause. A girl on the
    // keyboard finds the next step where the pause button was.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(base + '#physics/notebook/' + lever.id);
    await record(lever.id, { lesson: { phase: 'intro' }, guidedDone: false, attempts: 0 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await enter(lever.id, 'lesson-intro');
    await action('lesson-launch').press('Enter');
    await page.locator('[data-sc="play"]:focus').waitFor();
    await action('lesson-review').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.sc), 'lesson-review');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // A door says what opens it, how far she has come and one place to go on.
    await page.setViewportSize({ width: 844, height: 390 });
    const closed = physicsLevels.at(-1);
    await page.goto(base + '#physics/' + closed.ids[0]);
    await page.locator('.sc-app[data-phase="locked"]').waitFor();
    assert.equal(await page.locator('.sc-visible .sc-door-seals i').count(), closed.seals);
    assert.equal(await page.locator('.sc-visible .sc-door-seals i[data-earned]').count(), 1);
    assert.ok((await page.locator('.sc-visible').innerText()).includes(sealGoal(closed.seals)));
    assert.equal(await mainActions(), 1);

    // An old or mistyped address still says in one sentence where to go.
    await page.goto(base + '#physics/no-such-instrument');
    await page.locator('.sc-gate').getByText('בחרי תחנה מהמפה.', { exact: true }).waitFor();
    assert.equal(await mainActions(), 1);

    // An amount with an international symbol reads 0.5 Hz in a Hebrew line too,
    // and never Hz 0.5.
    const riddle = rope.challenges.findIndex((challenge) => challenge.kind === 'mystery');
    await record(rope.id, { lesson: { phase: 'done' }, guidedDone: true, run: { id: 'amounts', index: riddle, phase: 'predict',
      guided: false, helped: false, params: scenario(rope, { index: riddle }).b, t: rope.duration, answer: null, scored: false } });
    await page.goto(base + '#physics/' + rope.id + '/mission');
    await page.locator('.sc-app[data-phase="predict"]').waitFor();
    await settled();
    const numberFirst = (buttons) => buttons.map((button) => {
      const words = button.lastChild, left = (index) => {
        const letter = document.createRange();
        letter.setStart(words, index);
        letter.setEnd(words, index + 1);
        return letter.getBoundingClientRect().left;
      };
      return left(words.data.search(/\d/)) < left(words.data.search(/[A-Z]/));
    });
    assert.deepEqual(await page.locator('[data-sc="answer"]').evaluateAll(numberFirst), [true, true, true]);
    await page.goto(base + '#physics/notebook/' + rope.id);
    await action('case-answer').first().click();
    await action('case-try').click();
    assert.deepEqual(await page.locator('[data-sc="case-switch"]').evaluateAll(numberFirst), [true, true]);

    // Each page of the notebook offers one next step.
    await page.goto(base + '#physics/notebook/inertia');
    await action('case-answer').click();
    await action('case-try').waitFor();
    assert.equal(await mainActions(), 1, 'an answered riddle');
    await action('case-try').click();
    await page.locator('.sc-fieldbook[data-view="trial"]').waitFor();
    assert.equal(await mainActions(), 1, 'a riddle tried on the instrument');
    await action('case-fact').click();
    await page.locator('.sc-fieldbook[data-view="fact"]').waitFor();
    assert.equal(await mainActions(), 1, 'the explanation');

    // The list of topics shows where the seals came from.
    const topic = science.physics.groups.findIndex((group) => group.ids.includes('inertia'));
    await page.goto(base + '#physics/topics');
    const row = page.locator('.sc-map [data-journey-topic="' + (topic + 1) + '"]');
    await row.waitFor();
    assert.ok((await row.locator('.is-earned').innerText()).includes('חותם אחד'));
    assert.equal(await page.locator('.sc-map .is-earned').count(), 1);

    // The longest settings and readings: every setting stays in one piece and
    // the sentence beside it breaks between words.
    await page.evaluate(([name, ids]) => {
      const known = { lesson: { phase: 'done' }, guidedDone: true, attempts: 2, mastered: true, clean: [1, 2], discoveries: 2 };
      AstroAccounts.save(name, { version: 1, last: ids[0], lastMode: 'free', scenes: Object.fromEntries(ids.map((id) => [id, known])) });
    }, [key, physicsLevels.flatMap((level) => level.ids)]);
    for (const [width, height] of [[390, 844], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width, height });
      for (const id of ['pendulum-clock', 'gear-train', 'capacitor-charge', 'force-mass']) {
        await enter(id, 'free');
        const at = width + 'x' + height + ' ' + id;
        assert.equal(await page.locator('.sc-set[data-set="now"]').evaluate((cell) =>
          Math.round(cell.getBoundingClientRect().height / parseFloat(getComputedStyle(cell).lineHeight))), 2, at + ', two settings on two lines');
        assert.deepEqual(await strayMarks(), [], at);
      }
    }
  } finally {
    await page.setViewportSize(viewport);
    await page.evaluate(([name, doc]) => AstroAccounts.save(name, doc), [key, saved]);
  }
}
