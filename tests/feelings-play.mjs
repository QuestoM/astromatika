import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { feelingCases } from '../feelings-cases.js';
import { observations } from '../feelings-narration.js';
import { knowledgeKey, knowledgeSummary } from '../knowledge-progress.js';

async function fits(page, room, size) {
  await page.setViewportSize(size);
  const problems = await room.evaluate(async el => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const bad = [];
    for (const child of el.querySelectorAll('a,select,button,h1,.fl-copy,.fl-effect')) {
      const r = child.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const at = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
      if (r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 || !child.contains(at))
        bad.push((child.textContent || child.tagName).trim());
    }
    return bad;
  });
  assert.deepEqual(problems, [], 'accessible story layout at ' + size.width + '×' + size.height);
}

export async function checkFeelings(browser, base, device = {}) {
  const portrait = device.viewport || {width:1280, height:800};
  const sizes = [portrait, {width:320,height:480}, {width:568,height:320}];
  const page = await newSignedInPage(browser, base, {...device,viewport:portrait,locale:'he-IL',reducedMotion:'reduce'});
  try {
    const errors = [], room = page.locator('.fl-room');
    page.on('pageerror', e => errors.push(page.url() + '\n' + e.stack));
    async function click(action, i) {
      const control = room.locator('[data-fl="' + action + '"]' + (i === undefined ? '' : '[data-index="' + i + '"]'));
      if (device.hasTouch) await control.tap();
      else await control.press('Enter');
    }
    const raw = () => page.evaluate(key => window.AstroAccounts.load(key), knowledgeKey);
    await page.goto(base + '#knowledge');
    const door = page.locator('a[href="#knowledge/feelings"]');
    if (device.hasTouch) await door.tap(); else await door.press('Enter');
    await room.locator('[data-fl="start"]').waitFor();
    const original = await raw();
    await click('guide'); await click('return');
    await click('start');
    const story = feelingCases[0], obs = observations(story), right = obs.findIndex(o => o.observed);
    await click('observation', 1 - right);
    await room.locator('[role="status"]').waitFor();
    await click('observation', right);
    await click('lens', 1);
    assert.equal(await room.locator('.fl-copy').innerText(), story.lenses[1]);
    await click('feeling', 5);
    await click('scene'); assert.equal(await room.locator('.fl-copy').innerText(), story.scene); await click('return');
    for (const size of sizes) await fits(page,room,size);
    assert.deepEqual(await raw(), original, 'no interpretations, emotions or in-progress choices in the account');
    await click('response', 1);
    await page.locator('[data-fl-stage=reflect]').waitFor();
    assert.equal(await room.locator('.fl-effect').innerText(), story.responses[1].effect);
    const summary = knowledgeSummary(await raw());
    assert.deepEqual(summary.proofs, {['feel-' + story.id]:['reflection']});
    assert.equal(summary.resume,null);
    await click('try-lens'); await click('lens',0); await click('feeling',0); await click('response',0);
    await page.locator('[data-fl-stage=reflect]').waitFor();
    assert.equal(await room.locator('.fl-effect').innerText(),story.responses[0].effect);
    assert.deepEqual(knowledgeSummary(await raw()),summary,'different branch, same neutral completion');
    await click('next');
    await room.locator('[data-fl-group]').selectOption('safety');
    const safety = feelingCases.find(c => c.group === 'safety');
    assert.equal(await room.getAttribute('data-fl-case'),safety.id);
    await click('start'); await click('observation',observations(safety).findIndex(o=>o.observed));
    await click('lens',0); await click('feeling',2);
    for (const size of sizes) await fits(page,room,size);
    assert.ok((await room.locator('.fl-answers').innerText()).includes('יועצת'));
    await click('skip'); assert.deepEqual(knowledgeSummary(await raw()),summary,'skip adds no completion');
    await page.reload();
    await page.locator('[data-fl-stage=cover]').waitFor();
    assert.notEqual(await room.getAttribute('data-fl-case'),story.id,'next visit offers an unfinished scenario');
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
