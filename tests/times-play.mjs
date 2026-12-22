import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { advanceTimes } from '../times-engine.js';
import { timesKey, timesSummary } from '../times-progress.js';

// A board that grew for nine days: every step, every reason to return and two-digit counts.
function grownBoard(now = Date.now()) {
  const day = 86400000;
  let doc = {};
  const solve = (id, at, event = {}) => {
    const [a, b] = id.split('x').map(Number);
    doc = advanceTimes(doc, {id, at, attemptId:id + '-' + at, answer:String(a * b), elapsedMs:1500, ...event});
  };
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
    const id = a + 'x' + b, turn = a * 10 + b, early = now - 9 * day + turn * 400000, today = now - 4 * 3600000 + turn * 1000;
    if ([1, 2, 10].includes(a) || [1, 10].includes(b)) {
      solve(id, early); solve(id, early + 2 * day);
      if (a === 1 || b === 1) solve(id, early + 6 * day);
    } else if (a === 5 || b === 5) solve(id, today - day);
    else if (turn % 5 === 3) solve(id, today, {elapsedMs:9000});
    else if (turn % 7 === 0) solve(id, today, {answer:'1'});
    else if (turn % 6 === 0) solve(id, today, {assisted:true});
  }
  return doc;
}

export async function checkTimesRoom(browser, base, device = {}, landscape) {
  const page = await newSignedInPage(browser, base, {
    viewport:{width:1100,height:760}, ...device, locale:'he-IL', reducedMotion:'reduce',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const activate = element => device.hasTouch ? element.tap() : element.click();
  const attr = name => page.locator('[data-mt-' + name + ']');
  const screen = name => page.locator('[data-mt-screen="' + name + '"]');
  const snapshot = async () => timesSummary(await page.evaluate(key => AstroAccounts.load(key), timesKey));
  const frames = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
  // The room takes its height from a resize event, which can come later than the new window.
  const resize = async size => {
    await page.setViewportSize(size);
    await page.waitForFunction(height =>
      document.documentElement.style.getPropertyValue('--visible-height') === height + 'px', size.height);
    await frames();
  };
  const portrait = page.viewportSize();
  const pair = async (row = 7) => {
    const printed = attr('pair').locator('bdi');
    assert.equal(await printed.getAttribute('dir'), 'ltr');
    const digits = (await printed.innerText()).match(/^(\d+) × (\d+)$/);
    assert.ok(digits, 'prompt has no disclosed product');
    const [, a, b] = digits.map(Number);
    assert.equal(a, row);
    return {id:a + 'x' + b, product:a*b};
  };
  const keypad = async n => {
    for (const digit of String(n)) await activate(page.locator('[data-mt-digit="' + digit + '"]'));
    assert.equal(await attr('answer').inputValue(), String(n));
    await activate(attr('submit'));
  };
  async function fits(control) {
    const bounds = await control.evaluate(el => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
      return {visible:r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 &&
        r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && el.contains(hit),
        x:r.x, y:r.y, w:r.width, h:r.height, hit:hit?.outerHTML.slice(0,80), viewport:[innerWidth,innerHeight]};
    });
    assert.ok(bounds.visible, 'control visible and tappable: ' + JSON.stringify(bounds));
  }
  // Every control a learner can see stays inside its window and its card.
  async function fitsEveryWindow(name) {
    const original = page.viewportSize();
    for (const [width, height] of [[1440,900],[1280,650],[768,1024],[390,844],[390,700],[320,568],[844,390],[700,360],[568,320]]) {
      await resize({width, height});
      const outside = await page.evaluate(() => {
        const room = document.querySelector('.mt-room'), page = document.documentElement;
        const shown = [...room.querySelectorAll('a,button,select,input,h1,h2,p,strong,small,li')].filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden';
        });
        const frame = room.getBoundingClientRect();
        const cards = [...room.querySelectorAll('.mt-board,.mt-card,.mt-console,.mt-mission,.mt-cover,.mt-result-paper,.mt-result-signal,.mt-radio-open')]
          .filter(el => el.offsetWidth).filter(el => {
            const r = el.getBoundingClientRect();
            return r.top < frame.top - 1 || r.bottom > frame.bottom + 1 || r.left < frame.left - 1 || r.right > frame.right + 1;
          }).map(el => el.className);
        return {scroll:[page.scrollWidth - innerWidth, page.scrollHeight - innerHeight], cards, lost:shown.filter(el => {
          const r = el.getBoundingClientRect(), card = el.closest('.mt-board,.mt-card,.mt-console,.mt-mission,.mt-cover,.mt-result-paper,.mt-result-signal') || room;
          const c = card.getBoundingClientRect();
          return r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1 || r.bottom > innerHeight + 1;
        }).map(el => el.textContent.trim().slice(0,30))};
      });
      assert.deepEqual(outside, {scroll:[0,0], cards:[], lost:[]}, name + ' at ' + width + 'x' + height);
    }
    await resize(original);
  }
  // Headless browsers have no keyboard of their own. This replays the height
  // that a phone reports while one is open.
  const phoneKeyboard = height => page.evaluate(value => {
    if (value === null) delete visualViewport.height;
    else Object.defineProperty(visualViewport, 'height', {configurable:true, get:() => value});
    visualViewport.dispatchEvent(new Event('resize'));
  }, height);
  async function typesOnPhoneKeyboard(size, covered) {
    await resize(size);
    await attr('answer').tap();
    await phoneKeyboard(size.height - covered);
    await frames();
    const send = page.locator('.mt-native-submit');
    assert.equal(await page.locator('.mt-keys').isVisible(), false, 'the digits on screen make room');
    for (const part of [attr('pair'), attr('answer'), send]) {
      await fits(part);
      const box = await part.boundingBox();
      assert.ok(box.y + box.height <= size.height - covered, 'nothing she needs hides behind the keyboard');
    }
    await phoneKeyboard(null);
    await frames();
    await resize(portrait);
    assert.equal(await page.locator('.mt-keys').isVisible(), true, 'closing it brings the digits back');
  }
  const equationTop = () => attr('pair').evaluate(el => Math.round(el.getBoundingClientRect().top));
  const lettering = target => target.evaluate(el => {
    const {fontSize, fontWeight, color} = getComputedStyle(el);
    return {fontSize, fontWeight, color};
  });
  // A flex box drops the space at the end of a piece of its label.
  const gapOnNext = () => attr('next').evaluate(button => {
    const first = button.querySelector('.mt-long').firstChild, word = document.createRange(), rest = document.createRange();
    word.setStart(first, 0);
    word.setEnd(first, first.data.trimEnd().length);
    rest.selectNode(button.lastChild);
    return word.getBoundingClientRect().left - rest.getBoundingClientRect().right;
  });
  try {
    await page.bringToFront();
    await page.goto(base + 'math.html');
    await activate(page.locator('a[href="./#times"]'));
    await screen('map').waitFor();
    await page.waitForFunction(() => AstroAccounts.canPlay() && AstroAccounts.scope() !== 'guest');
    // A first visit explains the game and offers one way in.
    assert.equal(await page.locator('.mt-mission .mt-primary').getAttribute('href'), '#times/play/daily');
    assert.match(await page.locator('.mt-mission').innerText(), /הקלידי את תוצאת הכפל/);
    assert.equal(await page.locator('.mt-plan').count(), 0, 'nothing has a reason to return yet');
    assert.equal(await page.locator('.mt-matrix .mt-cell').count(), 100);
    if (!device.hasTouch) await fitsEveryWindow('first visit');
    await attr('row').selectOption('9');
    await page.waitForURL('**/#times/row/9');
    await screen('map').waitFor();
    const cells = page.locator('[data-mt-first="9"]');
    assert.equal(await cells.count(), 10);
    await activate(cells.last());
    await screen('fact').waitFor();
    assert.match(await screen('fact').innerText(), /9 × 10 = 90/);
    if (!device.hasTouch) await fitsEveryWindow('fact card');
    await activate(screen('fact').locator('a[href="#times/row/9"]'));
    await activate(page.locator('a[href="#times/calibrate"]'));
    await screen('calibrate').waitFor();
    await activate(attr('calibrate'));
    for (let i = 0; i < 3; i++) {
      await attr('copy').waitFor();
      await frames();
      await keypad(await attr('copy').innerText());
    }
    await screen('calibrate').getByRole('heading', {name:'קצב ההקלדה הותאם'}).waitFor();
    await activate(screen('calibrate').locator('a[href="#times"]'));
    await attr('row').selectOption('7');
    await screen('map').locator('a[href="#times/play/row/7"]').waitFor();
    const mainLink = await lettering(page.locator('a[href="#times/play/row/7"]'));
    await activate(page.locator('a[href="#times/play/row/7"]'));
    await attr('answer').waitFor();
    const outcomes = [];
    for (let turn=0; turn < 6; turn++) {
      await attr('answer').waitFor();
      const problem = await pair();
      assert.equal(await page.locator('.mt-why').innerText(), 'תרגיל חדש בלוח שלך.', 'each question says why it came');
      if (turn === 2) {
        const initial = (await snapshot()).draft;
        await activate(screen('play').locator('a[href="#times/row/7"]'));
        await screen('map').waitFor();
        await page.reload();
        await activate(page.locator('a[href="#times/resume"]'));
        await attr('answer').waitFor();
        assert.deepEqual(await pair(), problem);
        assert.equal((await snapshot()).draft.promptId, initial.promptId, 'restore preserves the question');
      }
      await frames();
      if (turn === 0) {
        // Blurring models switching apps. Returning to the same problem keeps accuracy only.
        await page.evaluate(() => {
          window.dispatchEvent(new Event('blur'));
          window.dispatchEvent(new Event('focus'));
        });
      }
      if (turn === 1) {
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', {configurable:true, value:true});
          document.dispatchEvent(new Event('visibilitychange'));
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        });
      }
      if (turn === 3) {
        // Let the active question exceed the recall allowance. Later reloads
        // also exercise WebKit's real suspension of animation frames.
        await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 12_000)));
      }
      if (turn >= 4) {
        // A deliberate typed response exceeds the model's 200ms lower validity bound.
        await page.evaluate(() => new Promise(resolve => setTimeout(resolve,320)));
      }
      if (landscape && turn === 0) {
        await resize(landscape);
        await fits(attr('answer'));
        await fits(attr('submit'));
        await resize(portrait);
      }
      if (device.hasTouch && turn === 1) {
        await typesOnPhoneKeyboard(portrait, 250);
        await typesOnPhoneKeyboard(landscape, 160);
      }
      const answer = turn === 5 ? 0 : problem.product, before = await equationTop();
      if (turn % 2) {
        await attr('answer').fill(String(answer));
        await attr('answer').press('Enter');
      } else {
        await activate(page.locator('[data-mt-digit="9"]'));
        await activate(attr('delete'));
        assert.equal(await attr('answer').inputValue(), '');
        await keypad(answer);
      }
      await attr('feedback').waitFor();
      assert.equal((await attr('feedback').innerText()) === 'האות נקלט!', turn !== 5);
      assert.equal(await page.locator('.mt-product').innerText(), String(problem.product), 'the product takes the place of the answer');
      assert.ok(Math.abs(await equationTop() - before) <= 2, 'the exercise stays where she was looking');
      if (turn === 0) {
        assert.deepEqual(await lettering(attr('next')), mainLink, 'a main button looks like a main link');
        assert.ok(await gapOnNext() > 2, 'the words on it stay apart');
      }
      const doc = await snapshot(), cell = doc.cells[problem.id];
      outcomes.push(cell.lastOutcome);
      if (turn <= 2) assert.equal(cell.lastOutcome, 'untimed', 'interruption/resume never earns speed');
      if (turn === 3) assert.equal(cell.lastOutcome, 'slow', 'active but slow answers remain valid');
      if (turn === 4) assert.ok(['fast','rehearsal'].includes(cell.lastOutcome), 'fresh quick typed answer registers');
      if (turn === 5) {
        assert.equal(cell.lastOutcome, 'miss');
        // The number she typed and a way to remember are there without another tap.
        assert.match(await page.locator('.mt-note').innerText(), /כתבת 0\./);
        assert.match(await page.locator('.mt-repair-help').innerText(), /דרך לזכור/);
        assert.equal(await page.locator('.mt-repair-help .mt-dots i').first().isVisible(), true);
        await fits(attr('repair')); await fits(attr('next'));
        assert.ok(await attr('repair').evaluate(el => el === document.activeElement), 'the keyboard starts at the retry');
        if (!device.hasTouch) await fitsEveryWindow('after a mistake');
        await activate(attr('repair'));
        assert.deepEqual(await pair(), problem, 'covering the answer hides the product');
        await keypad(problem.product);
        await attr('feedback').waitFor();
        assert.equal(await attr('feedback').innerText(), 'זכרת עכשיו.');
        assert.equal((await snapshot()).recent[0].correct, 5, 'immediate rehearsal does not inflate the result');
      }
      await activate(attr('next'));
    }
    await screen('result').waitFor();
    assert.match(await screen('result').innerText(), /5 מתוך 6/);
    const final = await snapshot();
    assert.equal(final.draft, null);
    assert.equal(final.recent[0].correct, 5);
    assert.equal(await page.locator('.mt-receipt li').count(), 6);
    const decodedLink = page.locator('.mt-radio-open');
    await fits(decodedLink); await activate(decodedLink);
    await screen('signal').waitFor();
    assert.match(await screen('signal').innerText(), /עונה!/);
    const decoded = await page.locator('.mt-decoded-image').evaluate(async image => {
      const url = getComputedStyle(image).backgroundImage.slice(5,-2);
      const art = new Image(); art.src = url; await art.decode();
      return art.naturalWidth;
    });
    assert.ok(decoded >= 320, 'the incoming picture resolves to a readable illustrated transmission');
    await activate(screen('signal').locator('a[href*="times/result/"]'));
    await screen('result').waitFor();
    assert.equal(final.mastered, 0, 'one session cannot establish spaced mastery');
    await page.reload();
    await screen('result').waitFor();
    assert.deepEqual((await snapshot()).recent, final.recent);

    if (!device.hasTouch) await fitsEveryWindow('round log');
    // The board and the plan both point at the missed exercise, with the reason.
    const missed = final.recent[0].answers.find(answer => !answer.correct).id, [first, second] = missed.split('x');
    await page.goto(base + '#times');
    await page.locator('.mt-plan').waitFor();
    const strengthen = page.locator('.mt-plan [data-lane="again"]');
    assert.match(await strengthen.innerText(), /טעות/);
    if (!device.hasTouch) assert.match(await strengthen.innerText(), new RegExp(first + ' × ' + second));
    assert.equal(await page.locator('[data-mt-first="' + first + '"][data-mt-factor="' + second + '"]').getAttribute('data-waits'), '');
    assert.match(await page.locator('.mt-board-head').innerText(), /5 מתוך 100 נפתרו לבד/);
    if (!device.hasTouch) await fitsEveryWindow('returning visit');
    await page.goto(base + '#times/stages');
    await screen('stages').waitFor();
    assert.equal(await page.locator('.mt-ladder li').count(), 4);
    if (!device.hasTouch) await fitsEveryWindow('four steps');
    await page.goto(base + '#times/row/7');
    await page.locator('.mt-row').waitFor();
    if (!device.hasTouch) await fitsEveryWindow('one row');
    await activate(page.locator('a[href="#times/calibrate"]'));
    await attr('timed').uncheck();
    await page.waitForFunction(key => AstroAccounts.load(key).prefs?.timed?.value === false, timesKey);
    await page.reload();
    await attr('timed').waitFor();
    assert.equal(await attr('timed').isChecked(), false, 'the learner controls timing across visits');
    await activate(screen('calibrate').locator('a[href="#times"]'));
    await attr('row').selectOption('3');
    await activate(page.locator('a[href="#times/play/row/3"]'));
    await attr('answer').waitFor();
    const untimed = await pair(3);
    await frames();
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 320)));
    await keypad(untimed.product);
    await attr('feedback').waitFor();
    assert.equal((await snapshot()).cells[untimed.id].lastOutcome, 'untimed');
    // Leaving a mixed round leads back to the whole board, where it waits.
    await page.goto(base + '#times/play/daily');
    await attr('answer').waitFor();
    await activate(screen('play').getByRole('link', {name:'ללוח'}));
    await page.locator('.mt-hub').waitFor();
    assert.equal(await page.evaluate(() => location.hash), '#times');
    assert.match(await page.locator('.mt-hub a[href="#times/resume"]').innerText(), /להמשיך מתחנה 1/);

    // Days later the counts are longer and all the reasons appear together.
    if (!device.hasTouch) {
      await page.evaluate(([key, board]) => AstroAccounts.save(key, {...AstroAccounts.load(key), ...board}), [timesKey, grownBoard()]);
      await page.reload();
      await page.locator('.mt-plan').waitFor();
      assert.match(await page.locator('[data-lane="again"]').innerText(), /אחרי טעות, הצצה או מחשבה ארוכה/);
      assert.ok((await snapshot()).mastered >= 10 && (await snapshot()).recent.length, 'a long history with a finished round');
      for (const [route, name] of [['', 'a grown board'], ['/stages', 'four grown steps'], ['/row/7', 'a mixed row'], ['/fact/7/8', 'one exercise']]) {
        await page.goto(base + '#times' + route);
        await page.waitForFunction(hash => document.querySelector('.mt-room') && location.hash === hash, '#times' + route);
        await frames();
        await fitsEveryWindow(name);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Verified authenticated multiplication map, calibration, six typed answers, timing eligibility and resume:', outcomes.join(', '));
  } finally {
    await page.close();
  }
}
