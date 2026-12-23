import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { firstGames } from '../knowledge-first.js';
import { knowledgeKey } from '../knowledge-progress.js';

const screens = [
  { width: 1280, height: 800 },
  { width: 320, height: 480 },
  { width: 568, height: 320 },
];

async function activeButton(page, selector, press) {
  const button = page.locator(selector);
  const next = page.locator('[data-kn-page="1"]');
  for (let n = 0; n < 12 && !(await button.isVisible()) && await next.isVisible() && await next.isEnabled(); n++) {
    await press(next);
  }
  await button.waitFor();
  return button;
}

async function inspectTable(table) {
  const geometry = await table.evaluate(async el => {
    await document.fonts.ready;
    const svg = el.querySelector('svg');
    if (!svg) return { hasDrawing: false };
    const box = svg.getBoundingClientRect(), parent = el.getBoundingClientRect();
    const room = el.closest('.kn-room');
    const blockers = [];
    for (const b of room.querySelectorAll('button:not([disabled])')) {
      const r = b.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (!b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) {
        blockers.push(b.getAttribute('aria-label') || b.textContent);
      }
    }
    return {
      hasDrawing: box.width > 100 && box.height > 55,
      ownGround: getComputedStyle(svg).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(svg).borderInlineStartWidth === '0px',
      inTable: box.left >= parent.left - 1 && box.right <= parent.right + 1 &&
        box.top >= parent.top - 1 && box.bottom <= parent.bottom + 1,
      inView: box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1,
      blockers,
    };
  });
  assert.deepEqual(geometry, {hasDrawing:true, ownGround:true, inTable:true, inView:true, blockers:[]});
}

// Sample the production animations on their own timeline. Compare the projected
// contact points on screen, so checks also exercise the scaled phone drawings.
async function stampSample(table, progress) {
  return table.evaluate(async (el, progress) => {
    const part = name => el.querySelector('[data-mail-part="' + name + '"]');
    const tool = part('tool'), print = part('print');
    const animations = el.getAnimations({subtree:true});
    const route = animations.find(a => a.effect.target === tool && a.animationName?.includes('route'));
    if (!route) throw new Error('Missing stamp movement');
    const time = route.effect.getTiming().duration * progress;
    for (const anim of animations) {
      anim.pause();
      anim.currentTime = time;
    }
    await new Promise(requestAnimationFrame);
    const point = (node, x = 0, y = 0) => new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
    const distance = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);
    const origin = point(tool);
    const face = part('face').getBoundingClientRect(), mark = print?.getBoundingClientRect();
    return {
      pad: distance(origin, point(part('pad'))),
      paper: distance(origin, print ? point(print) : point(tool.ownerSVGElement,461,185)),
      inkWidthError: mark ? Math.abs(face.width - mark.width) : null,
      ink: Number(getComputedStyle(part('ink')).opacity),
      print: print ? Number(getComputedStyle(print).opacity) : 0,
    };
  }, progress);
}

async function inspectStamp(table, step, reduced) {
  const part = id => table.locator('[data-mail-part="' + id + '"]');
  await part('tool').waitFor({state:'attached'});
  const face = part('face');
  assert.equal(await face.count(), 1, 'the star is present on the tool even when it is dry');
  const wet = step === 'hit';
  assert.equal(await part('print').count(), Number(wet), 'dry pressure cannot leave a mark');
  if (wet) {
    assert.ok(await face.getAttribute('href'), 'the face uses a raised star profile');
    assert.equal(await face.getAttribute('href'), await part('print').getAttribute('href'), 'the same die prints the paper');
  }
  if (reduced || step === 'show') {
    const coating = await part('ink').evaluate(node => Number(getComputedStyle(node).opacity));
    assert.equal(coating, Number(wet), 'still frame shows whether the same die has picked up ink');
    if (wet) assert.equal(await part('print').evaluate(node => Number(getComputedStyle(node).opacity)), 1);
    return;
  }
  if (!wet) {
    const press = await stampSample(table, .55);
    assert.ok(press.paper < 2 && press.ink < .01, 'dry stamp touches the paper without collecting ink');
    return;
  }
  const ready = await stampSample(table, 0);
  const dipped = await stampSample(table, .29);
  const lifting = await stampSample(table, .48);
  const pressed = await stampSample(table, .70);
  const lifted = await stampSample(table, .99);
  assert.ok(ready.pad > 5 && ready.paper > 5 && ready.ink < .01 && ready.print < .01, 'clean star before either contact');
  assert.ok(dipped.pad < 2 && dipped.ink > .95 && dipped.print < .01, 'only the die takes color at the ink pad');
  assert.ok(lifting.ink > .95 && lifting.print < .01 && lifting.paper > 2, 'ink travels on the tool until it reaches the envelope');
  assert.ok(pressed.paper < 2 && pressed.print > .95 && pressed.inkWidthError < 2, 'star prints inside the contact footprint');
  assert.ok(lifted.paper > 3 && lifted.print > .95, 'a visible star stays on the envelope after the tool lifts');
}

// A number must change when a bird or a child physically crosses the line.
// The last painted tally is the one on top of that SVG counter.
async function inspectCounting(instrument, reduced) {
  const result = await instrument.evaluate(async (el, reduced) => {
    const tallies = [...el.querySelectorAll('[data-tally]')];
    const reading = () => Number(tallies.filter(node => Number(getComputedStyle(node).opacity) > .9).at(-1)?.dataset.tally);
    const total = Number(el.dataset.count);
    if (reduced) return {total, last:reading()};
    const animations = el.getAnimations({subtree:true});
    const at = parseFloat(tallies[1].style.getPropertyValue('--cue'));
    async function seek(time) {
      for (const anim of animations) { anim.pause(); anim.currentTime=time; }
      await new Promise(requestAnimationFrame);
    }
    await seek(at-12);
    const before = reading();
    await seek(at);
    const actor = el.querySelector('.kn-evidence-passage');
    const line = el.querySelector('path[stroke-dasharray]');
    const x = new DOMPoint().matrixTransform(actor.getScreenCTM()).x;
    const lineX = line.getPointAtLength(0).matrixTransform(line.getScreenCTM()).x;
    await seek(at+4);
    const after = reading();
    await seek(7000);
    return {total, last:reading(), before, after, distance:Math.abs(x-lineX)};
  }, reduced);
  assert.equal(result.last, result.total, 'final visible counter shows the completed observations');
  if (!reduced) {
    assert.equal(result.before, 0);
    assert.equal(result.after, 1);
    assert.ok(result.distance < 1.5, 'the first tally accompanies the actual line crossing, separation ' + result.distance);
  }
}

async function inspectFilms(table, step, reduced) {
  if (step === 'show') {
    assert.equal(await table.locator('[data-bird],[data-child]').count(), 0, 'sealed films have not revealed their observations');
    return;
  }
  if (['check','retry','done'].includes(step)) {
    for (const [gate, count] of [['wood',5], ['blue',7]]) {
      const record = table.locator('[data-gate="' + gate + '"]');
      assert.equal(await record.getAttribute('data-count'), String(count));
      assert.equal(await record.locator('[data-child]').count(), count, 'each student belongs to the count');
      if (step === 'check') await inspectCounting(record, reduced);
    }
    return;
  }
  for (const [reel, counts] of [['morning',[3]], ['recess',step==='hit' ? [2] : [2,1,3]]]) {
    const minutes = table.locator('[data-recording="' + reel + '"] [data-minute]');
    assert.equal(await minutes.count(), counts.length, 'the number of actual equal time intervals');
    for (const [index, count] of counts.entries()) {
      assert.equal(await minutes.nth(index).getAttribute('data-count'), String(count));
      assert.equal(await minutes.nth(index).locator('[data-bird]').count(), count, 'count every crossing');
      if (step === 'hit') await inspectCounting(minutes.nth(index), reduced);
    }
  }
}

async function inspectTag(table, step, reduced) {
  const art = table.locator('.kn-tag-art');
  assert.equal(await art.getAttribute('data-tag-step'), step);
  if (step === 'done' && reduced) {
    const panels = art.locator('[data-tag-sequence] [data-tag-snapshot]');
    assert.deepEqual(await panels.evaluateAll(nodes => nodes.filter(n => n.getBoundingClientRect().height > 0).map(n => n.dataset.tagSnapshot)), ['hole','thread','tie']);
    return;
  }
  const main = art.locator('[data-tag-main]');
  const parts = ['hole','front-ribbon','knot'];
  if (step !== 'done') {
    for (const name of parts) await main.locator('[data-tag-part="' + name + '"]').waitFor({state:'visible'});
    return;
  }
  await main.evaluate(async (el, names) => {
    const animations = el.ownerSVGElement.getAnimations({subtree:true});
    if (!animations.length) throw new Error('Missing tag sequence');
    function visible(n) {
      const part=el.querySelector('[data-tag-part="' + n + '"]');
      return getComputedStyle(part).visibility!=='hidden' && Number(getComputedStyle(part).opacity)>.5;
    }
    for (const [time, expected] of [[0,[false,false,false]],[1500,[true,false,false]],[2550,[true,true,false]],[4500,[true,true,true]]]) {
      for (const anim of animations) { anim.pause(); anim.currentTime=time; }
      await new Promise(requestAnimationFrame);
      const actual=names.map(visible);
      if (actual.some((v,i)=>v!==expected[i])) throw Error('Tag evidence at '+time+'ms: '+JSON.stringify(actual));
    }
  }, parts);
}

async function checkRoute(page, base, mode, reduced) {
  await page.goto(base + '#knowledge/' + mode + '/workshop');
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const press = button => touch ? button.tap() : button.click();
  const room = page.locator('.kn-room'), table = room.locator('.kn-first-table');
  const game = firstGames[mode], errors = [];
  const onError = e => errors.push(e.message);
  page.on('pageerror', onError);
  const read = () => page.evaluate(key => window.AstroAccounts.load(key), knowledgeKey);
  const play = async (n) => {
    const target = n===undefined ? '[data-kn=demo-next]' : '[data-kn=demo-pick][data-n="' + n + '"]';
    const button = await activeButton(page, target, press);
    const old = await room.elementHandle();
    await press(button);
    await page.waitForFunction(node => !node.isConnected, old);
    await old.dispose();
  };
  const steps = [
    ['show',undefined], ['try',1-game.trialAnswer], ['miss',undefined], ['try',game.trialAnswer], ['hit',undefined],
    ['check',1-game.checkAnswer], ['retry',undefined], ['check',game.checkAnswer], ['done',undefined],
  ];
  try {
    for (const [step, pick] of steps) {
      await table.waitFor();
      assert.equal(await table.getAttribute('data-first-table'), game.steps[step].scene);
      assert.equal(await table.getAttribute('data-workshop-step'), step);
      await inspectTable(table);
      if (mode === 'case') await inspectFilms(table, step, reduced);
      else if (['check','retry','done'].includes(step)) await inspectTag(table, step, reduced);
      else await inspectStamp(table, step, reduced);
      if (reduced) {
        const moving = await table.evaluate(el => el.getAnimations({subtree:true})
          .filter(a => a.playState==='running' && a.effect.getTiming().duration > 30).length);
        assert.equal(moving, 0, 'every stage remains still when motion is reduced');
      }
      if (!reduced && step === 'hit') {
        const before = await read();
        const replay = room.locator('[data-kn=replay-scene]');
        await press(replay);
        assert.equal(await table.getAttribute('data-first-table'), game.steps.hit.scene);
        assert.deepEqual(await read(), before, 'replay does not rewrite even the checkpoint timestamp');
        const restarted = await table.evaluate(el => el.getAnimations({subtree:true}).some(a => a.playState==='running' && a.currentTime < 400));
        assert.ok(restarted, 'replay actually restarts the visible evidence');
      }
      await play(pick);
    }
    await page.locator('.kn-room[data-stage="' + (mode==='time' ? 'order' : 'investigate') + '"]').waitFor();
    const doc = await read();
    assert.deepEqual(doc.proofs, {}, 'the workshop does not award credit for the later investigation');
    assert.equal(doc.checkpoint.value.misses, 0, 'a rehearsal miss is not counted against the learner');
    assert.deepEqual(errors, []);
  } finally {
    page.off('pageerror', onError);
  }
}

export async function checkKnowledgeWorkshopArt(browser, base) {
  for (const viewport of screens) {
    for (const motion of ['no-preference','reduce']) {
      const page = await newSignedInPage(browser, base, {viewport, locale:'he-IL', reducedMotion:motion, hasTouch:viewport.width<600});
      try {
        for (const route of ['time','case']) await checkRoute(page, base, route, motion==='reduce');
      } catch (e) {
        throw new Error(viewport.width + '×' + viewport.height + ' · ' + motion + ' · ' + page.url(), {cause:e});
      } finally { await page.close(); }
    }
  }
}
