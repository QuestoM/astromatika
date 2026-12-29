import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { fiveKey } from '../five-progress.js';
import { byId, tracks } from '../practice-content.js';

async function fits(page, label) {
  const inspect = () => page.locator('.pr-room').evaluate(async room => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const v = visualViewport, bad = [];
    for (const el of room.querySelectorAll('button,a,.pr-figure,.pr-lab-tools,.pr-problem,.pr-answer,.pr-story,.pr-end')) {
      const r = el.getBoundingClientRect();
      if (!r.height || !r.width) continue;
      const name = el.getAttribute('aria-label') || el.className || el.textContent.trim();
      if (r.left < v.offsetLeft - 1 || r.top < v.offsetTop - 1 ||
          r.right > v.offsetLeft + v.width + 1 || r.bottom > v.offsetTop + v.height + 1 ||
          el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
        bad.push('clipped: ' + name);
      if (el.matches('button,a') && !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)))
        bad.push('covered: ' + name);
    }
    return bad;
  });
  // WebKit can resize the visual viewport several frames before the panels reflow.
  const deadline = Date.now() + 1000;
  let problems;
  do {
    problems = await inspect();
  } while (problems.length && Date.now() < deadline);
  assert.deepEqual(problems, [], label + ' at ' + page.viewportSize().width + 'px');
}

export async function checkPracticeRoom(browser, base, device = {}, landscape) {
  const page = await newSignedInPage(browser, base, {
    viewport:{width:390,height:844}, ...device, locale:'he-IL', reducedMotion:'reduce',
  });
  page.setDefaultTimeout(12_000);
  const portrait = page.viewportSize(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const at = selector => page.locator(selector);
  const tap = selector => device.hasTouch ? at(selector).tap() : at(selector).click();
  const act = name => tap('[data-pr="' + name + '"]');
  const key = digit => tap('[data-key="' + digit + '"]');
  const saved = () => page.evaluate(k => AstroAccounts.load(k).practice, fiveKey);
  const stars = () => page.evaluate(async () => {
    const { academyStars } = await import('./academy-stars.js');
    return academyStars(AstroAccounts.load).areas.find(a => a.id === 'five').stars;
  });
  async function rotate(size) {
    await page.setViewportSize(size);
    await page.waitForFunction(width => Math.abs(visualViewport.width - width) < 2, size.width);
    await fits(page, 'rotating practice');
  }
  async function resumeAfterReload() {
    await page.reload();
    await at('[data-pr=resume]').waitFor();
    await fits(page, 'resume from map');
    // A saved run adds a third action. Check a long introduction with all
    // three controls before resuming a different, already answered problem.
    const previous = page.viewportSize();
    await rotate({width:568,height:320});
    await tap('[data-tab="0"]');
    await tap('[data-pin="5"]');
    assert.equal(await at('.pr-pitch h2').innerText(), byId['n-groups'].title);
    await fits(page, 'long introduction with a saved run');
    await rotate(previous);
    await act('resume');
  }
  // A compact view may put the diagram and the input or solution on separate pages.
  async function show(selector) {
    if (!await at(selector).isVisible()) await tap('.pr-toggle');
    await at(selector).waitFor();
  }
  async function problem(mode) {
    await at('.pr-task[data-mode="' + mode + '"][data-solved="false"]').waitFor();
    await fits(page, mode);
    const {run} = await saved();
    const item = run.items[run.index];
    assert.equal(item.skill, 'n-part');
    assert.equal(item.mode, mode);
    const q = byId[item.skill].make(item.context, item.variant);
    await show('.pr-problem');
    assert.equal(await at('.pr-problem h2').textContent(), q.question);
    assert.ok(await at('.pr-diagram svg').isVisible());
    if (mode === 'guided') assert.ok((await at('.pr-clue').innerText()).includes(q.hint));
    if (mode === 'solo') {
      assert.equal(await at('.pr-clue,.pr-explain').count(), 0);
      assert.ok(await at('[data-pr=hint]').isVisible());
    }
    return q;
  }
  async function feedback(q, correct) {
    await at('.pr-explain[data-right="' + correct + '"]').waitFor();
    assert.equal(await at('.pr-equation[dir=ltr]').textContent(), q.equation);
    assert.ok((await at('.pr-explain').innerText()).includes(q.work));
    assert.ok(await at('.pr-problem h2').isVisible(), 'the question stays in sight with its solution');
    await fits(page, 'worked solution');
  }
  async function answer(q, value = q.answer) {
    await show('.pr-pad');
    assert.ok(await at('.pr-problem h2').isVisible(), 'the question stays in sight beside the number pad');
    assert.ok(await at('[data-pr=check]').isDisabled());
    for (const digit of String(value)) await key(digit);
    assert.equal(await at('.pr-readout output').innerText(), String(value));
    await fits(page, 'keypad');
    await act('check');
    await feedback(q, value === q.answer);
  }
  try {
    await page.bringToFront();
    await page.goto(base + '#five');
    await page.waitForFunction(() => AstroAccounts.canPlay() && AstroAccounts.scope() !== 'guest');
    const before = await saved();
    await tap('.pr-entry');
    await at('.pr-hub').waitFor();
    assert.equal(await at('.pr-tracks button').count(), 8);
    const numbersTab=tracks.findIndex(t=>t.skills[0].id==='n-part');
    for (const tab of [...tracks.keys()].filter(i=>i!==numbersTab).concat(numbersTab)) {
      await tap('[data-tab="' + tab + '"]');
      assert.equal(await at('[data-tab][aria-pressed=true]').getAttribute('data-tab'), String(tab));
      assert.equal(await at('[data-pin]').count(), 9);
      await fits(page, tracks[tab].name);
    }
    for (const pin of [8,0]) {
      await tap('[data-pin="' + pin + '"]');
      assert.equal(await at('.pr-pitch h2').innerText(), tracks[numbersTab].skills[pin].title);
    }
    await act('levels');
    await at('.pr-end').waitFor();
    await fits(page, 'how to earn stars');
    await act('return');
    await at('.pr-hub').waitFor();
    assert.deepEqual(await saved(), before, 'browsing the map does not start practice');
    // Both external profiles share one account. Keep its existing lesson intact.
    if (process.env.ACADEMY_URL) {
      assert.deepEqual(errors, []);
      return;
    }
    const initialStars = await stars();
    await act('focus');
    const demo = await problem('demo');
    assert.equal((await saved()).run.focus, 'n-part');
    const diagram = await at('.pr-diagram svg').textContent();
    assert.equal(await at('.pr-pad').count(), 0);
    await act('solve');
    await feedback(demo, true);
    const beforeLab = await saved();
    await act('lab');
    await at('.pr-experiment[data-ok=false]').waitFor();
    await fits(page, 'lab start');
    await at('#pr-control').press('ArrowRight');
    await at('.pr-experiment[data-ok=true]').waitFor();
    assert.equal(await at('.pr-equality').innerText(), '1 / 2 × 20 = 10');
    await at('#pr-control').press('End');
    await at('.pr-experiment[data-ok=false]').waitFor();
    await tap('.pr-bar [data-pr=return]');
    await feedback(demo, true);
    assert.deepEqual(await saved(), beforeLab, 'exploration returns to the same solution without changing the score');
    await show('.pr-diagram');
    assert.notEqual(await at('.pr-diagram svg').textContent(), diagram, 'the worked drawing reveals the parts');
    await show('.pr-answer');
    await act('next');

    const guided = await problem('guided');
    await show('.pr-pad');
    await key('9');
    if (landscape) await rotate(landscape);
    await show('.pr-pad');
    assert.equal(await at('.pr-readout output').innerText(), '9', 'rotation preserves the current number');
    await key('erase');
    await answer(guided);
    await act('next');
    const solo = await problem('solo');
    await answer(solo, solo.trap.value);
    assert.equal(await at('.pr-trap').innerText(), solo.trap.why);
    assert.deepEqual(await at('.pr-mistake bdi').allTextContents(), [solo.trap.value,solo.answer].map(String));
    const miss = await saved();
    assert.deepEqual(miss.run.results.at(-1), {answer:solo.trap.value,correct:false,hint:false});
    assert.equal(miss.skills['n-part'].last.outcome, 'miss');
    assert.deepEqual(miss.skills['n-part'].wins, []);
    await page.evaluate(() => AstroAccounts.sync());
    await page.waitForFunction(() => AstroAccounts.status().sync === 'saved');
    const uploaded = await page.evaluate(async () => {
      const res = await fetch('/api/academy/progress', {cache:'no-store',headers:{'X-Academy-User':AstroAccounts.scope()}});
      return (await res.json()).records.five.value.practice;
    });
    assert.deepEqual(uploaded, miss, 'the account received the answer and its replacement problem');
    await resumeAfterReload();
    await feedback(solo, false);
    assert.equal(await at('.pr-trap').innerText(), solo.trap.why);
    assert.deepEqual(await saved(), miss, 'resuming feedback does not submit another answer');
    await act('next');
    const retry = await problem('guided');
    assert.notEqual(retry.question, solo.question);
    if (landscape) await rotate(portrait);
    await answer(retry);
    assert.ok(await at('[data-pr=again]').isVisible(), 'last solution can flow directly to more practice');
    await act('next');
    await at('.pr-end ol').waitFor();
    await fits(page, 'first summary');
    assert.deepEqual(await at('.pr-end li span').allInnerTexts(), ['דוגמה','עם רמז','לחזרה','עם רמז']);
    assert.equal(await stars(), initialStars);

    await act('again');
    const assisted = await problem('solo');
    assert.notEqual((await saved()).run.id, miss.run.id);
    assert.notEqual(assisted.question, retry.question);
    await show('.pr-pad');
    await key('4');
    await show('[data-pr=steps]');
    const beforeSteps = await saved();
    await act('steps');
    await fits(page, 'small example');
    await act('advance-step');
    await act('advance-step');
    await fits(page, 'small example result');
    await act('back-step');
    await tap('.pr-bar [data-pr=close-steps]');
    await at('.pr-task').waitFor();
    assert.deepEqual(await saved(), beforeSteps, 'a different example leaves the practice run alone');
    await show('.pr-pad');
    assert.equal(await at('.pr-readout output').innerText(), '4');
    await key('erase');
    await show('[data-pr=hint]');
    await act('hint');
    await at('.pr-clue').waitFor();
    assert.ok((await at('.pr-clue').innerText()).includes(assisted.hint));
    await fits(page, 'hint');
    await act('example');
    await feedback(demo, true);
    await tap('.pr-answer [data-pr=return]');
    await answer(assisted);
    assert.deepEqual((await saved()).run.results[0], {answer:assisted.answer,correct:true,hint:true});
    for (const mode of ['solo','solo','solo']) {
      await act('next');
      const q = await problem(mode);
      assert.notEqual(q.question, assisted.question);
      await answer(q);
    }
    await act('next');
    await at('.pr-end ol').waitFor();
    const receipt = await at('.pr-end li span').allInnerTexts();
    assert.deepEqual(receipt, ['עם רמז','נפתרה','נפתרה','נפתרה']);
    const summary = await saved();
    if (landscape) await rotate(landscape);
    await resumeAfterReload();
    await at('.pr-end ol').waitFor();
    assert.deepEqual(await at('.pr-end li span').allInnerTexts(), receipt);
    assert.deepEqual(await saved(), summary, 'resuming a summary preserves the same results and wins');
    await act('done');
    await at('.pr-hub').waitFor();
    assert.equal(await at('[data-pr=resume]').count(), 0, 'closing the summary finishes this run');
    const completed = await saved();
    assert.equal(completed.run.closed, true);
    assert.equal(completed.skills['n-part'].wins.length, 3, 'only unassisted answers count');
    assert.equal(await stars(), initialStars, 'one day of practice cannot earn spaced mastery');
    await act('mix');
    await at('.pr-task').waitFor();
    await fits(page, 'mixed practice');
    const {run} = await saved();
    assert.equal(run.focus, null);
    assert.ok(run.items.some(i => i.skill === 'n-part') && run.items.some(i => i.skill !== 'n-part'),
      'mixed practice combines an old topic with a new one');
    assert.equal(await at('.pr-task h1').innerText(), byId[run.items[0].skill].title);
    await act('map');
    await act('focus');
    await at('[data-pr=confirm]').waitFor();
    await fits(page, 'replace or resume');
    await act('resume');
    await at('.pr-task').waitFor();
    assert.deepEqual((await saved()).run, run, 'declining to replace a mixed round restores the same problem');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
