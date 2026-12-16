import assert from 'node:assert/strict';
import { challenge } from '../mind-room.js';
import { spatial } from '../mind-spatial.js';
import { mindLevels } from '../mind-progress.js';

// Use the same seeded answer ordering as the room. Only taps change the learner's state.
export async function checkMind(page, base) {
  const fold = spatial.find(game => game.id === 'fold');
  const tap = selector => page.locator(selector).tap();
  const wait = selector => page.locator(selector).waitFor();
  const choice = (seed, offset = 0) => {
    const {answer, options} = challenge(fold, 1, seed);
    return '[data-answer="' + (answer + offset) % options.length + '"]';
  };
  async function solve(seed, hits) {
    const correct = choice(seed);
    await tap(correct + ':enabled');
    await wait(correct + '[data-mark=ok]:disabled');
    assert.equal(await page.locator('.mc-notes').getAttribute('data-status'), 'solved');
    assert.equal(await page.locator('.mc-stars').getAttribute('data-hits'), String(hits));
  }

  await page.goto(base + '#mind');
  await tap('[data-stop][href="#mind/tower/1"]');
  await wait('[data-start][href="#mind/tower/1"]');
  assert.equal(new URL(page.url()).hash, '#mind');
  await tap('[data-stop][href="#mind/fold/1"]');
  await wait('[data-start][href="#mind/fold/1"]');
  await tap('[data-stop][href="#mind/fold/1"]');
  await wait('[data-step=demo]');
  assert.equal(await page.locator('[data-answer]:enabled').count(), 0);
  assert.equal(await page.locator(choice(0) + '[data-mark=ok]').count(), 1);
  await tap('[data-step=demo]');
  await solve(1, 0);

  await tap('[data-step=next]');
  const wrong = choice(2, 1);
  await tap(wrong + ':enabled');
  await wait('.mc-notes[data-status=wrong]');
  assert.equal(await page.locator(wrong + '[data-mark=retry]:disabled').count(), 1);
  await solve(2, 0);

  await tap('[data-step=next]');
  await solve(3, 1);
  await page.reload();
  await wait('.mc-stars[data-hits="1"]');
  await tap('[data-step=next]');
  await solve(4, 2);
  assert.equal(await page.locator('a.mc-go').getAttribute('href'), '#mind/fold/2');
  await tap('.mc-play .mc-back');
  await wait('.mc-levels a[href="#mind/fold/1"][data-hits="2"]');
  assert.equal(await page.locator('.mc-levels a').count(), mindLevels);
  assert.equal(await page.locator('[data-start]').getAttribute('href'), '#mind/fold/2');
  await tap('.mc-levels a[href="#mind/fold/1"]');
  await wait('.mc-stars[data-hits="2"]');
  await tap('a.mc-go');
  await wait('[data-step=demo]');
  assert.equal(new URL(page.url()).hash, '#mind/fold/2');
  assert.equal(await page.locator('.mc-stars').getAttribute('data-hits'), '0');
}
