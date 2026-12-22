import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { timesKey, timesSummary } from '../times-progress.js';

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
  try {
    await page.bringToFront();
    await page.goto(base + 'math.html');
    await activate(page.locator('a[href="./#times"]'));
    await screen('map').waitFor();
    await page.waitForFunction(() => AstroAccounts.canPlay() && AstroAccounts.scope() !== 'guest');
    await attr('row').selectOption('9');
    await page.waitForURL('**/#times/row/9');
    await screen('map').waitFor();
    const cells = page.locator('[data-mt-first="9"]');
    assert.equal(await cells.count(), 10);
    await activate(cells.last());
    await screen('fact').waitFor();
    assert.match(await screen('fact').innerText(), /9 × 10 = 90/);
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
    await activate(page.locator('a[href="#times/play/row/7"]'));
    await attr('answer').waitFor();
    const outcomes = [];
    for (let turn=0; turn < 6; turn++) {
      await attr('answer').waitFor();
      const problem = await pair();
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
        await page.setViewportSize(landscape);
        await frames();
        await fits(attr('answer'));
        await fits(attr('submit'));
        await page.setViewportSize(portrait);
      }
      const answer = turn === 5 ? 0 : problem.product;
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
      const doc = await snapshot(), cell = doc.cells[problem.id];
      outcomes.push(cell.lastOutcome);
      if (turn <= 2) assert.equal(cell.lastOutcome, 'untimed', 'interruption/resume never earns speed');
      if (turn === 3) assert.equal(cell.lastOutcome, 'slow', 'active but slow answers remain valid');
      if (turn === 4) assert.ok(['fast','rehearsal'].includes(cell.lastOutcome), 'fresh quick typed answer registers');
      if (turn === 5) {
        assert.equal(cell.lastOutcome, 'miss');
        const memoryCue = page.locator('.mt-repair-help summary');
        await activate(memoryCue);
        await fits(attr('repair')); await fits(attr('next'));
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

    await activate(screen('result').locator('a[href="#times/row/7"]'));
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
    assert.deepEqual(errors, []);
    console.log('Verified authenticated multiplication map, calibration, six typed answers, timing eligibility and resume:', outcomes.join(', '));
  } finally {
    await page.close();
  }
}
