import assert from 'node:assert/strict';
import { challenge } from '../mind-room.js';
import { primer } from '../mind-primer.js';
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
  assert.equal(await page.locator('[data-answer]').count(), 1);
  assert.equal(await page.locator(choice(0) + '[data-mark=ok]').count(), 1);
  const diagram = page.locator('.mc-task');
  const solvedDiagram = await diagram.innerHTML();
  await tap('.mc-compare');
  assert.notEqual(await diagram.innerHTML(), solvedDiagram);
  await tap('.mc-compare');
  assert.equal(await diagram.innerHTML(), solvedDiagram);
  await tap('[data-step=demo]');
  await solve(1, 0);

  await tap('[data-step=next]');
  const wrong = choice(2, 1);
  await tap(wrong + ':enabled');
  await wait('.mc-notes[data-status=wrong]');
  assert.equal(await page.locator(wrong + '[data-mark=retry]:disabled').count(), 1);
  // Practising a different problem cannot reset a miss or earn a star.
  const original=await diagram.innerHTML();
  await tap('[data-explain]');
  await tap('[data-mini=compare]');
  await tap('[data-mini=try]');
  const answer=primer('fold',1,1).answer;
  await tap('[data-pick="'+(1-answer)+'"]');
  await wait('.mc-mini [data-status=wrong]');
  await page.keyboard.press(String(answer+1));
  await wait('.mc-mini [data-status=solved]');
  await tap('[data-mini=return]');
  assert.equal(await diagram.innerHTML(),original);
  assert.equal(await page.locator('.mc-stars').getAttribute('data-hits'),'0');
  assert.equal(await page.locator(wrong + '[data-mark=retry]:disabled').count(),1);
  await tap(choice(2, 2) + ':enabled');
  await wait(choice(2, 2) + '[data-mark=retry]:disabled');
  assert.equal(await page.locator('[data-mark=retry]:disabled').count(), 2);
  await solve(2, 0);

  await tap('[data-step=next]');
  await solve(3, 1);
  await page.reload();
  await wait('.mc-stars[data-hits="1"]');
  await tap('[data-step=next]');
  await solve(4, 2);
  assert.equal(await page.locator('a.mc-go').getAttribute('href'), '#mind/fold/2');
  await tap('.mc-play .mc-back');
  await wait('[data-start][href="#mind/fold/2"]');
  assert.equal(await page.locator('.mc-levels a:visible').count(), 0);
  await tap('.mc-pick');
  await page.keyboard.press('Escape');
  await wait('.mc-pick[aria-expanded=false]');
  await tap('.mc-pick');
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
