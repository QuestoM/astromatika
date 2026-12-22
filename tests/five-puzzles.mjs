import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { research, researchKey } from '../research-tracks.js';
import { presented, questionIndex } from '../research-engine.js';

async function researchFlight(page, base, requestHint) {
  const index = questionIndex({ analogies: await research.analogies.load() });
  const read = () => page.evaluate(k => AstroAccounts.load(k), researchKey);
  const action = name => page.locator('[data-rq="' + name + '"]');
  await page.goto(base + '#analogies');
  await action('start').click();
  for (let turn = 0; turn < 5; turn++) {
    const choice = page.locator('.rq-play [data-choice]:visible').first();
    await choice.waitFor();
    const entry = (await read()).runs.analogies.current;
    assert.equal(entry.phase, 'question', 'The question opens directly');
    assert.equal(!!entry.hinted || !!entry.guided, false, 'Help requires a learner choice');
    assert.equal(await action('try').count(), 0);
    if (requestHint && turn === 1) {
      await page.locator('academy-header .ac-trigger').click();
      await page.getByRole('button', { name: 'רמז מקפלר', exact: true }).click();
      await page.locator('.rq-note[data-kind=hint]').waitFor();
      assert.ok(await choice.isVisible(), 'The hint opens beside the answers');
      assert.equal((await read()).runs.analogies.current.hinted, true);
    }
    const q = presented(index, entry);
    await page.locator('[data-choice="' + q.answer + '"]').click();
    await action('next').waitFor();
    if (turn === 1) {
      await page.reload();
      await action('next').waitFor();
      const restored = (await read()).runs.analogies;
      assert.equal(restored.results.length, 2, 'Reload cannot count the answer twice');
      assert.equal(restored.current.correct, true);
      assert.equal(!!restored.current.hinted, requestHint);
    }
    if (turn === 4) {
      await page.locator('academy-header [data-nav=log]').click();
      const card = page.locator('.st-card[data-track=analogies]');
      await card.waitFor({ state: 'attached' });
      assert.match(await card.textContent(), /5 מתוך 5/, 'All five answers count before dismissing final feedback');
      await page.goto(base + '#analogies');
      await action('next').waitFor();
    }
    await action('next').click();
  }
  await action('review').waitFor();
  const result = page.locator('.rq-finish .rq-launch-copy');
  assert.match(await result.locator('h2').innerText(), /פתרת את כל החידות/);
  assert.match(await result.locator('p').innerText(), /5 מתוך 5 תשובות נכונות/);
  assert.equal((await result.locator('p').innerText()).includes('כולן בכוחות עצמך'), !requestHint);
  const last = (await read()).last.analogies;
  assert.equal(last.results.filter(item => item.correct).length, 5);
  assert.equal(last.clean, requestHint ? 4 : 5);
  assert.equal((await read()).stats.analogies.bestCorrect, 5);
  const postcard = page.locator('.rq-finish .ac-postcard');
  await postcard.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.hash === '#passport/thinking/first');
  await page.locator('.pp-letter').waitFor();
  assert.equal(await page.locator('.ac-trigger[data-new-postcard]').count(), 0);
  await page.reload();
  await page.locator('.pp-letter').waitFor();
  assert.equal(await page.locator('.ac-menu .ac-postcard').count(), 0);
  await page.locator('academy-header [data-nav=log]').click();
  const card = page.locator('.st-card[data-track=analogies]');
  await card.waitFor({ state: 'attached' });
  assert.match(await card.textContent(), /5 מתוך 5/);
}

// Solve the beginner sequence puzzles from the values printed on the screen.
function missingValue(series, turn) {
  const numbers = series.match(/\d+|\?/g);
  const blank = numbers.indexOf('?');
  assert.ok(blank > 1);
  const n = numbers.map(Number);
  if (turn === 3) return 2 * n[blank - 1];
  if (turn === 4) return n[blank - 1] + n[2] - n[1];
  return n[0] + blank * (n[1] - n[0]);
}

async function mathFlight(page, base, requestHint) {
  await page.goto(base + 'math.html?world=0');
  await page.locator('[data-level="0"]').click();
  const opening = await page.locator('.flight-equation').innerText();
  for (let turn = 0; turn < 5; turn++) {
    const hint = page.locator('[data-action=hint]');
    assert.equal(await hint.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('.flight-tip').count(), 0);
    if (requestHint && turn === 1) {
      await hint.click();
      await page.locator('.flight-tip').waitFor();
      await hint.click();
    }
    const answer = missingValue(await page.locator('.flight-equation').innerText(), turn);
    const choice = page.locator('[data-choice]').filter({
      has: page.locator('span:last-child', { hasText: new RegExp('^' + answer + '$') }),
    });
    await choice.click();
    await page.locator('[data-action=check]').click();
    await page.locator('[data-action=next]').click();
  }
  const total = page.locator('.flight-totals > div').first();
  assert.match(await total.innerText(), /5\s*\/\s*5/);
  assert.match(await total.innerText(), /תשובות נכונות/);
  assert.equal(await page.locator('.flight-hint-note').count(), Number(requestHint));
  assert.equal(await page.locator('.flight-result .ac-postcard').count(), 0, 'The second thinking round does not repeat the first invitation');
  await page.locator('[data-action=replay]').click();
  assert.notEqual(await page.locator('.flight-equation').innerText(), opening);
  assert.equal(await page.locator('[data-action=hint]').getAttribute('aria-expanded'), 'false');
}

export async function checkFivePuzzles(browser, base) {
  for (const requestHint of [false, true]) {
    // Both learners start with no prior flights or journal scores.
    const page = await newSignedInPage(browser, base, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    try {
      await researchFlight(page, base, requestHint);
      await mathFlight(page, base, requestHint);
    } finally {
      await page.close();
    }
  }
  console.log('Verified 5/5 for clean and voluntarily hinted flights in analogies and beginner math.');
}
