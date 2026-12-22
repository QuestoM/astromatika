import assert from 'node:assert/strict';
import { challenge } from '../mind-room.js';
import { primer } from '../mind-primer.js';
import { spatial } from '../mind-spatial.js';
import { mindLevels } from '../mind-progress.js';

// Everything that shares a frame keeps its own place in it. Nothing is cut,
// covers its neighbour, spills over or is too small for a finger.
async function checkFrame(page, where, frame, parts, targets) {
  const faults = await page.evaluate(async ([frame, parts, targets]) => {
    const root = document.querySelector(frame), found = [];
    const list = () => [...root.querySelectorAll(parts)]
      .filter(item => item.getClientRects().length && getComputedStyle(item).visibility !== 'hidden');
    // The room measures itself, so it also has to come to rest.
    const moves = root.getAnimations({subtree:true}).filter(move => move.effect.getComputedTiming().iterations !== Infinity);
    await Promise.all(moves.map(move => move.finished.catch(() => {})));
    const looks = new Set();
    for (let i=0;i<6;i++) {
      await new Promise(requestAnimationFrame);
      looks.add(list().map(item => {
        const {x,y,width,height} = item.getBoundingClientRect();
        return [x,y,width,height].map(Math.round);
      }).join(' '));
    }
    if (looks.size > 1) return ['it keeps moving'];
    const edge = root.getBoundingClientRect();
    const items = list().map(item => [item.className || item.textContent.trim(), item.getBoundingClientRect(), item]);
    for (const [i, [name, box, item]] of items.entries()) {
      if (box.left < edge.left-1 || box.right > edge.right+1 || box.top < edge.top-1 || box.bottom > edge.bottom+1) found.push(name+' is cut');
      if (item.matches(targets)) {
        if (box.width < 40.5 || box.height < 43.5) found.push(name+' is small: '+box.width+'x'+box.height);
        if (!item.querySelector('i') && (item.scrollWidth > item.clientWidth+1 || item.scrollHeight > item.clientHeight+1)) found.push(name+' spills over');
      }
      for (const [other, next] of items.slice(i+1))
        if (box.left < next.right-1 && next.left < box.right-1 && box.top < next.bottom-1 && next.top < box.bottom-1) found.push(name+' covers '+other);
    }
    const {scrollWidth, scrollHeight} = document.scrollingElement;
    if (scrollWidth > innerWidth+1 || scrollHeight > innerHeight+1) found.push('page scrolls');
    return found;
  }, [frame, parts, targets]);
  assert.deepEqual(faults, [], where);
}
const checkBoard = (page, where) =>
  checkFrame(page, where, '.mc-board', 'h2,.mc-piece,.mc-option,.mc-final,.mc-compare', '.mc-option,.mc-final,.mc-compare');
async function checkMap(page, where) {
  await checkFrame(page, 'the islands on ' + where, '.mc-islands', '[data-stop] b,[data-stop] span', '[data-stop]');
  await checkFrame(page, 'the stages on ' + where, '.mc-trip aside', 'h2,p,.mc-go,.mc-pick,.mc-levels a', 'a,button');
}
const places = page => page.locator('.mc-option').evaluateAll(items => items.map(item => {
  const {x, y, width, height} = item.getBoundingClientRect();
  return [x, y, width, height].map(Math.round);
}));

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
  await wait('[data-step=hint]');
  await checkBoard(page, 'a new puzzle');
  const before = await places(page);
  await tap(wrong + ':enabled');
  await wait('.mc-notes[data-status=wrong]');
  assert.deepEqual(await places(page), before, 'an answer moved after a mistake');
  // Turning the phone keeps the attempt and the whole drawing.
  const upright = page.viewportSize();
  await page.setViewportSize({width:upright.height, height:upright.width});
  await wait('.mc[data-shape=low]');
  await checkBoard(page, 'a phone held sideways');
  await page.setViewportSize(upright);
  await wait('.mc[data-shape=tall]');
  await checkBoard(page, 'an upright phone');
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
  await checkBoard(page, 'a solved puzzle');

  await tap('[data-step=next]');
  await solve(3, 1);
  await page.reload();
  await wait('.mc-stars[data-hits="1"]');
  await tap('[data-step=next]');
  await solve(4, 2);
  assert.equal(await page.locator('a.mc-go').getAttribute('href'), '#mind/fold/2');
  // On a small phone the stages wait behind one button.
  await page.setViewportSize({width:320, height:568});
  await tap('.mc-play .mc-back');
  await wait('[data-start][href="#mind/fold/2"]');
  assert.equal(await page.locator('.mc-levels a:visible').count(), 0);
  await checkMap(page, 'a small phone');
  await tap('.mc-pick');
  assert.equal(await page.locator('.mc-levels a:visible').count(), mindLevels);
  await checkMap(page, 'a small phone with an open list');
  // The list stays open and whole when she turns the phone.
  await page.setViewportSize({width:568, height:320});
  await wait('.mc[data-shape=low]');
  assert.equal(await page.locator('.mc-levels a:visible').count(), mindLevels);
  await checkMap(page, 'a small phone held sideways with an open list');
  await page.keyboard.press('Escape');
  await wait('.mc-pick[aria-expanded=false]');
  assert.equal(await page.locator('.mc-levels a:visible').count(), 0);
  await checkMap(page, 'a small phone held sideways');
  // A larger phone has room for every stage, so nothing hides behind a button.
  await page.setViewportSize({width:390, height:844});
  await page.locator('.mc-pick').waitFor({state:'hidden'});
  assert.equal(await page.locator('.mc-levels a:visible').count(), mindLevels);
  assert.equal(await page.locator('[data-start]:visible').count(), 1);
  await checkMap(page, 'a larger phone');
  await page.setViewportSize({width:844, height:390});
  await wait('.mc[data-shape=low]');
  assert.equal(await page.locator('.mc-levels a:visible').count(), mindLevels);
  await checkMap(page, 'a larger phone held sideways');
  await page.setViewportSize({width:320, height:568});
  await tap('.mc-pick');
  await wait('.mc-levels a[href="#mind/fold/1"][data-hits="2"]');
  assert.equal(await page.locator('.mc-levels a').count(), mindLevels);
  assert.equal(await page.locator('[data-start]').getAttribute('href'), '#mind/fold/2');
  await page.setViewportSize(upright);
  await wait('.mc-levels a[href="#mind/fold/1"]');
  await tap('.mc-levels a[href="#mind/fold/1"]');
  await wait('.mc-stars[data-hits="2"]');
  // The stage number is a shortcut to all the stages of this game.
  await tap('a.mc-round');
  await tap('.mc-levels a[href="#mind/fold/1"]');
  await wait('.mc-stars[data-hits="2"]');
  await tap('a.mc-go');
  await wait('[data-step=demo]');
  assert.equal(new URL(page.url()).hash, '#mind/fold/2');
  assert.equal(await page.locator('.mc-stars').getAttribute('data-hits'), '0');
  // The answers of the small example are words, and this phone is the narrowest.
  await page.setViewportSize({width:320, height:568});
  await page.goto(base + '#mind/cogs/1');
  await page.locator('.mc-play h1', {hasText:spatial.find(game => game.id === 'cogs').title}).waitFor();
  await tap('[data-explain]');
  await wait('.mc-final');
  await checkBoard(page, 'a small example');
  await tap('[data-mini=try]');
  await wait('[data-pick]:enabled >> nth=1');
  await checkBoard(page, 'a small question');
  await page.setViewportSize(upright);
  // A low drawing, long strips and a storyboard each arrange the room their own way.
  const shapes = {tall:upright, low:{width:upright.height, height:upright.width}, wide:{width:1280, height:650}};
  for (const stage of ['cargo/6','safe/12','fold/12']) {
    await page.goto(base + '#mind/' + stage);
    await wait('[data-step=demo]');
    await checkBoard(page, stage + ' as an example');
    await tap('[data-step=demo]');
    await wait('[data-answer]:enabled >> nth=2');
    for (const [shape, size] of [...Object.entries(shapes), ['tall',upright]]) {
      await page.setViewportSize(size);
      await wait('.mc[data-shape=' + shape + ']');
      await checkBoard(page, stage + ' in a ' + shape + ' room');
    }
  }
}
