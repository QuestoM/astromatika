import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { flightQuestions } from '../math-puzzles.js';
import { mistakeNote } from '../math-feedback.js';
import { dateKey, storeKey } from '../math-progress.js';

const windows = [[1440, 900], [1280, 650], [768, 1024], [390, 844], [320, 568], [844, 390]];
const plain = text => text.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();

// Plays the four planets the way a learner does: from the map, through a
// mistake, a hint and a refresh, to the summary, the daily challenge and the exam.
export async function checkMathFlights(browser, base, device = {}, landscape) {
  const page = await newSignedInPage(browser, base, { viewport: { width: 1280, height: 800 }, ...device, locale: 'he-IL', reducedMotion: 'reduce' });
  const errors = [], upright = page.viewportSize(), touch = !!device.hasTouch;
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(12_000);
  // The same puzzles on every run.
  await page.addInitScript(() => {
    let state = 7;
    Math.random = () => (state = state * 16807 % 2147483647) / 2147483647;
  });
  const activate = target => touch ? target.tap() : target.click();
  const flight = page.locator('.flight-dialog[open]');
  const on = action => flight.locator('[data-action="' + action + '"]');
  const option = at => flight.locator('[data-choice="' + at + '"]');
  const saved = () => page.evaluate(key => AstroAccounts.load(key), storeKey);
  const settled = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
  const focusedIn = selector => page.evaluate(css => !!document.activeElement?.closest(css), selector);

  // Whatever is on screen must be readable and reachable without scrolling or paging.
  async function fits(name, sizes = touch ? [[upright.width, upright.height], [landscape.width, landscape.height]] : windows) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await settled();
      const found = await page.evaluate(() => {
        const host = document.querySelector('dialog[open]') || document.querySelector('main'), root = document.documentElement;
        const shown = element => {
          const box = element.getBoundingClientRect();
          return box.width > 1 && box.height > 1 && getComputedStyle(element).visibility !== 'hidden';
        };
        const label = element => element.textContent.trim().slice(0, 28) || element.className;
        const clipped = element => {
          const box = element.getBoundingClientRect();
          for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            const style = getComputedStyle(parent), frame = parent.getBoundingClientRect();
            if (/hidden|clip/.test(style.overflowX) && (box.left < frame.left - 2 || box.right > frame.right + 2)) return true;
            if (/hidden|clip/.test(style.overflowY) && (box.top < frame.top - 2 || box.bottom > frame.bottom + 2)) return true;
          }
          return false;
        };
        const lost = [...host.querySelectorAll('button,a,summary')].filter(shown).filter(element => {
          const box = element.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1 || !element.contains(hit) || clipped(element);
        }).map(label);
        const card = host.querySelector('.flight-card,.flight-result,.ap-wrap'), frame = card?.getBoundingClientRect();
        const cut = !card ? [] : [...card.querySelectorAll('h2,h3,p,strong,small,b')].filter(shown).filter(element => {
          const box = element.getBoundingClientRect();
          return box.top < frame.top - 1 || box.bottom > frame.bottom + 1 || box.left < frame.left - 1 || box.right > frame.right + 1;
        }).map(label);
        return { scroll: [root.scrollWidth - innerWidth, root.scrollHeight - innerHeight], lost, cut, paged: host.querySelectorAll('.sheet-nav').length };
      });
      assert.deepEqual(found, { scroll: [0, 0], lost: [], cut: [], paged: 0 }, name + ' at ' + width + 'x' + height);
    }
    await page.setViewportSize(upright);
    await settled();
  }
  // The map is redrawn when the closed flight leaves the page, a moment after the tap.
  async function leave(way = on('exit')) {
    await activate(way);
    await page.locator('.flight-dialog').waitFor({ state: 'detached' });
  }
  async function answer(at) {
    await activate(option(at));
    await activate(on('check'));
  }
  const questionsOf = async (key, setup) => flightQuestions({ ...setup, seed: (await saved()).drafts[key].seed });

  try {
    // ---- First visit -------------------------------------------------------
    await page.goto(base + 'math.html');
    await page.locator('[data-world="3"]').waitFor();
    await page.waitForFunction(() => AstroAccounts.canPlay() && AstroAccounts.scope() !== 'guest');
    assert.equal(await page.locator('#hero-title').innerText(), 'כוכב הסדרות', 'the map names the one mission to start with');
    assert.equal(await page.locator('#launch-label').innerText(), 'לחידה הראשונה');
    assert.equal(await page.locator('[data-here]').count(), 1);
    assert.equal(await page.locator('[data-here]').getAttribute('data-world'), '0');
    assert.equal(await page.locator('.flight-dialog').count(), 0);
    assert.ok(!(await saved())?.missions, 'looking at the map is not progress');
    await fits('the map on a first visit');
    await activate(page.locator('[data-world="2"]'));
    await page.locator('.astro-panel[open]').waitFor();
    await fits('one planet');
    await activate(page.locator('.astro-panel .ap-close'));

    // ---- A mistake, a hint and a refresh -----------------------------------
    await activate(page.locator('#launch'));
    await flight.waitFor();
    let questions = await questionsOf('0-0', { world: 0, level: 0, mode: 'practice', field: false });
    const [first, second] = questions;
    assert.equal(plain(await flight.locator('.flight-question').innerText()), plain(first.prompt));
    assert.equal(await on('check').isDisabled(), true, 'there is nothing to check before a choice');
    await fits('a new puzzle');
    const wrong = first.options.findIndex((_, at) => at !== first.answer);
    await activate(option(wrong));
    assert.equal(await flight.locator('.flight-puzzle .is-trial').innerText(), first.options[wrong], 'her number stands in the open place');
    await activate(on('check'));
    const note = flight.locator('.flight-again');
    await note.waitFor();
    assert.ok(plain(await note.innerText()).includes(plain(mistakeNote(first, wrong))), 'the feedback speaks about her own number');
    assert.ok(await focusedIn('.flight-feedback'), 'the keyboard and the screen reader land on the feedback');
    assert.equal(await option(wrong).isDisabled(), true);
    assert.equal(await flight.locator('.flight-puzzle .fe-gap').innerText(), '?', 'the puzzle is open again');
    await fits('after a mistake');
    await answer(first.answer);
    await flight.locator('.flight-right').waitFor();
    assert.equal(await flight.locator('.flight-puzzle .is-solved').innerText(), first.options[first.answer]);
    assert.ok(plain(await flight.locator('.math-solution').innerText()).includes(plain(first.explanation)), 'the way to the answer is open');
    await fits('a solved puzzle');

    // Left on a solved puzzle, the map, the planet and the flight all go on from the next one.
    await leave();
    assert.match(await page.locator('#launch-label').innerText(), /המשיכי מחידה 2/);
    await activate(page.locator('[data-world="0"]'));
    assert.equal(plain(await page.locator('[data-level="0"] .ap-level-tail').innerText()), 'חידה 2 מתוך 5');
    await activate(page.locator('[data-level="0"]'));
    await flight.waitFor();
    assert.match(await flight.locator('.flight-id').innerText(), /חידה 2 מתוך 5/);
    assert.equal(plain(await flight.locator('.flight-question').innerText()), plain(second.prompt));
    assert.equal(await flight.locator('[data-choice][aria-pressed="true"]').count(), 0);
    await activate(on('hint'));
    assert.equal(await on('hint').getAttribute('aria-expanded'), 'true');
    assert.ok(plain(await flight.locator('.flight-tip').innerText()).includes(plain(second.hint)));
    await fits('an open hint');
    for (let at = 0; at < 4; at++) assert.ok(await option(at).isVisible(), 'the answers stay beside the hint');
    await answer(second.answer);
    await on('next').waitFor();
    assert.deepEqual((await saved()).drafts['0-0'].history.map(({ firstTry, usedHint }) => [firstTry, usedHint]), [[false, false], [false, true]],
      'a retry and a hint are not recorded as independent answers');
    await activate(on('next'));
    await activate(option(1));
    await page.reload();
    await page.locator('[data-world="3"]').waitFor();
    assert.match(await page.locator('.hero-copy').innerText(), /עצרת באמצע[\s\S]*חידה 3 מתוך 5/);
    await activate(page.locator('#launch'));
    await flight.waitFor();
    assert.equal(await option(1).getAttribute('aria-pressed'), 'true', 'her choice waited for her');
    // Leaving asks nothing: the flight is saved, and the map offers it again.
    await leave();
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.match(await page.locator('#launch-label').innerText(), /המשיכי מחידה 3/);
    if (!touch) assert.ok(await focusedIn('#launch'), 'focus returns to the button that opened the flight');

    // ---- To the summary ----------------------------------------------------
    await activate(page.locator('#launch'));
    await flight.waitFor();
    for (let at = 2; at < 5; at++) {
      const right = questions[at].answer;
      if (touch) await answer(right);
      else {
        // The keyboard alone: a number chooses, Enter checks, Enter goes on.
        await page.keyboard.press(await option(right).getAttribute('aria-keyshortcuts'));
        assert.ok(await focusedIn('[data-choice="' + right + '"]'));
        await page.keyboard.press('Enter');
      }
      await flight.locator('.flight-right').waitFor();
      if (touch) await activate(on('next'));
      else await page.keyboard.press('Enter');
    }
    await flight.locator('.flight-result-title').waitFor();
    assert.match(plain(await flight.locator('.flight-totals').innerText()), /5 \/ 5/);
    assert.deepEqual(await flight.locator('.result-strip button').evaluateAll(items => items.map(item => item.className)),
      ['is-retried', 'is-hinted', 'is-alone', 'is-alone', 'is-alone'], 'the summary shows how each puzzle was solved');
    assert.match(await flight.locator('.flight-recap').innerText(), /בניסיון ראשון, 3 מתוך 5/);
    assert.equal(await flight.locator('.flight-hint-note').innerText(), 'ביקשת רמז בחידה אחת.');
    // Two of five needed help, so another round is the first offer and the next stage stays open.
    assert.match(await flight.locator('.flight-primary').innerText(), /עוד 5 חידות באותו שלב/);
    assert.ok(await on('onward').isVisible());
    const done = await saved();
    assert.equal(done.completed['0-0'], true);
    assert.equal(done.xp, 50);
    assert.deepEqual(Object.keys(done.drafts), []);
    await fits('the summary');

    await activate(flight.locator('[data-review="1"]'));
    assert.equal(plain(await flight.locator('.flight-question').innerText()), plain(second.prompt));
    assert.equal(await flight.locator('.flight-puzzle .is-solved').innerText(), second.options[second.answer], 'the notebook shows the puzzle with its solution');
    await fits('the notebook');
    await activate(flight.locator('[data-action="summary"]'));
    await activate(on('landing'));
    // Without motion the craft moves only when she moves it.
    const status = flight.locator('.landing-status');
    await fits('the bonus landing');
    for (let step = 0; step < 12 && !(await status.innerText()).startsWith('את מעל המשטח'); step++) await activate(flight.locator('.landing-mode'));
    await activate(flight.locator('.landing-main'));
    assert.match(await status.innerText(), /נחיתה רכה/);
    await activate(flight.locator('[data-action="summary"]'));
    await activate(on('onward'));
    await flight.locator('.flight-question').waitFor();
    assert.equal((await saved()).lastMission, '0-1', 'the next stage of the same planet opens');
    await leave();
    assert.match(await page.locator('[data-world="0"]').getAttribute('aria-label'), /חידות הכוכב 1 מתוך 6/);
    await fits('the map on a return');

    // ---- The daily challenge -----------------------------------------------
    const daily = page.locator('[data-go="daily"]');
    assert.match(await daily.innerText(), /5 חידות חדשות להיום/);
    await activate(daily);
    await flight.waitFor();
    questions = await questionsOf('daily', { world: 0, level: 0, mode: 'daily', field: false });
    for (const question of questions) {
      await answer(question.answer);
      await activate(on('next'));
    }
    assert.match(await flight.locator('.flight-result-title').innerText(), /השלמת את האתגר היומי/);
    assert.match(await flight.locator('.flight-recap').innerText(), /פתרת את כל החידות לבד/);
    await fits('the daily summary');
    await leave(flight.locator('.flight-actions [data-action="quit"]'));
    assert.equal((await saved()).dailyDate, dateKey());
    assert.match(await daily.innerText(), /פתרת היום/);

    // ---- The exam ----------------------------------------------------------
    await activate(page.locator('[data-go="exam"]'));
    await page.locator('.astro-panel[open]').waitFor();
    await fits('the rules of the exam');
    await activate(page.locator('.astro-panel .ap-primary'));
    await flight.waitFor();
    questions = await questionsOf('exam', { world: 0, level: 0, mode: 'exam', field: false });
    assert.equal(questions.length, 8);
    await fits('an exam puzzle');
    const miss = questions[0].options.findIndex((_, at) => at !== questions[0].answer);
    for (const [at, question] of questions.entries()) {
      assert.equal(await on('hint').count(), 0, 'the exam has no hints');
      await answer(at ? question.answer : miss);
      if (at < 7) {
        assert.match(await flight.locator('.flight-id').innerText(), new RegExp('חידה ' + (at + 2) + ' מתוך 8'));
        assert.equal(await flight.locator('.flight-feedback').count(), 0, 'and says nothing about an answer before the end');
      }
    }
    assert.match(plain(await flight.locator('.flight-totals').innerText()), /7 \/ 8/);
    assert.equal(await flight.locator('.flight-hint-note').count(), 0);
    await fits('the exam summary');
    await activate(flight.locator('[data-review="0"]'));
    const verdict = plain(await flight.locator('.review-answer').innerText());
    assert.ok(verdict.startsWith('בחרת ' + questions[0].options[miss] + '. התשובה היא ' + questions[0].options[questions[0].answer]), verdict);
    assert.ok(verdict.includes(plain(mistakeNote(questions[0], miss))), 'the notebook explains the answer she chose');
    await fits('a missed exam puzzle');
    await leave();
    const last = await saved();
    assert.equal(last.exams, 1);
    assert.equal(last.xp, 50 + 50 + 70);

    // ---- A chain of commands reads as one line, open and solved -------------
    await activate(page.locator('[data-world="1"]'));
    await activate(page.locator('.ap-course-card:has([value="field"])'));
    await activate(page.locator('.astro-panel [data-all-stages]'));
    // The chosen half of the stages, and the chosen example, stay readable while the pointer rests on them.
    const readable = button => button.evaluate(element => {
      const light = value => {
        const [r, g, b] = value.match(/[\d.]+/g).slice(0, 3).map(part => part / 255).map(part => part <= .03928 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4);
        return .2126 * r + .7152 * g + .0722 * b;
      };
      const style = getComputedStyle(element), ink = light(style.color), ground = light(style.backgroundColor);
      return { pressed: element.getAttribute('aria-pressed'), hovered: element.matches(':hover'), contrast: (Math.max(ink, ground) + .05) / (Math.min(ink, ground) + .05) };
    });
    const later = page.locator('.astro-panel [data-band="1"]');
    await activate(later);
    if (!touch) await later.hover();
    let chosen = await readable(later);
    assert.equal(chosen.pressed, 'true');
    assert.ok(touch || chosen.hovered, 'the pointer rests on the chosen stages');
    assert.ok(chosen.contrast >= 4.5, 'stages 4 to 6 stay readable under the pointer: ' + JSON.stringify(chosen));
    await activate(page.locator('.astro-panel .ap-example summary'));
    const example = page.locator('.astro-panel .ap-demos [data-demo="4"]');
    await activate(example);
    if (!touch) await example.hover();
    chosen = await readable(example);
    assert.equal(chosen.pressed, 'true');
    assert.ok(chosen.contrast >= 4.5, 'the chosen example stays readable under the pointer: ' + JSON.stringify(chosen));
    await activate(page.locator('.astro-panel .ap-example summary'));
    await activate(page.locator('.astro-panel [data-band="0"]'));
    await activate(page.locator('.astro-panel [data-level="2"]'));
    await flight.waitFor();
    const [command] = await questionsOf('1-2-field', { world: 1, level: 2, mode: 'practice', field: true });
    await activate(option(command.answer));
    for (const [width, height] of touch ? [[upright.width, upright.height], [landscape.width, landscape.height]] : windows) {
      await page.setViewportSize({ width, height });
      await settled();
      const parts = await flight.locator('.is-chain > *').evaluateAll(items => items.map(item => {
        const box = item.getBoundingClientRect();
        return { middle: Math.round(box.y + box.height / 2), size: parseFloat(getComputedStyle(item).fontSize), sign: item.matches('i') };
      }));
      assert.ok(parts.length >= 7, 'a value, commands and a value');
      assert.ok(Math.max(...parts.map(part => part.middle)) - Math.min(...parts.map(part => part.middle)) <= 2, 'one line at ' + width + 'x' + height);
      assert.ok(parts.every(part => part.sign || part.size >= 14), 'readable at ' + width + 'x' + height);
    }
    await page.setViewportSize(upright);
    await settled();
    await fits('a chain of commands');
    await leave();
    assert.deepEqual(errors, []);
    console.log('Verified the four planets: first visit, mistake, hint, refresh, keyboard, summary, notebook, landing, daily and exam');
  } finally {
    await page.close();
  }
}
