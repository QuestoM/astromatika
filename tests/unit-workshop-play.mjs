import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { researchKey } from '../research-tracks.js';
import { vocabulary } from '../vocabulary-data.js';

// A saved scored round can be put aside for an investigation and safely resumed.
export async function checkUnitWorkshop(browser, base) {
  const p = await newSignedInPage(browser, base, {viewport:{width:320,height:480},reducedMotion:'reduce'});
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const state = () => p.evaluate(key => AstroAccounts.load(key), researchKey);
  async function hit(name) {
    const button = p.locator('[data-rq="' + name + '"]:visible').first();
    for (let turn=0; turn<16 && !await button.isVisible(); turn++) {
      const next=p.locator('[data-rq=page-next]:visible');
      if (!await next.isVisible() || !await next.isEnabled()) break;
      await next.click();
    }
    await button.click();
    await p.evaluate(() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  }
  try {
    await p.goto(base + '#class-measure');
    assert.equal(await p.locator('.rq-landing-actions .rq-primary').getAttribute('data-rq'),'unit-open-kilo');
    await hit('unit-open-kilo');
    const pan = p.locator('.rq-scale-model output');
    assert.match(await pan.innerText(),/^0 גרם$/);
    await hit('unit-bag');
    await p.reload();
    await pan.waitFor();
    assert.match(await pan.innerText(),/^250 גרם$/);
    // Three quick touches on the same bag dispenser must all reach the scale.
    await p.locator('[data-rq=unit-bag]').evaluate(button => {button.click(); button.click(); button.click();});
    await p.locator('[data-rq=unit-empty]').waitFor();
    assert.match(await pan.innerText(),/4 × 250 = 1,000/);
    assert.deepEqual((await state()).units.topics.kilo.proofs,{},'weighing bags is free exploration');
    await hit('unit-empty');
    assert.match(await pan.innerText(),/^0 גרם$/);
    await hit('unit-close');
    await hit('topics');
    await hit('unit-map');
    await hit('unit-open-density');
    await hit('unit-next');
    await hit('unit-answer-0');
    await hit('unit-next');
    assert.equal((await state()).units.topics.density.phase,'guide');
    await hit('unit-answer-2');
    await hit('unit-next');
    await p.setViewportSize({width:568,height:320});
    await p.reload();
    await hit('unit-answer-1');
    assert.deepEqual((await state()).units.topics.density.proofs,{0:true});
    await hit('unit-close');
    if (!await p.locator('.rq-topic-screen').isVisible()) await hit('topics');
    await hit('topics-next');
    await p.locator('[data-route="class-measure/mass"]').click();
    await p.locator('.rq-play').waitFor();
    if (await p.locator('[data-rq=choices]').isVisible()) await hit('choices');
    await p.locator('[data-choice]:visible').first().click();
    await p.locator('[data-rq=next]').waitFor();
    const before=(await state()).runs['class-measure'];
    await hit('unit-open-kilo');
    await hit('unit-next');
    await p.reload();
    await hit('unit-answer-1');
    await hit('unit-next');
    await hit('unit-answer-0');
    await hit('unit-close');
    await p.locator('[data-rq=next]').waitFor();
    assert.deepEqual((await state()).runs['class-measure'],before);
    await p.goto(base+'#class-measure/units/small');
    await hit('unit-next');
    assert.equal((await state()).units.open,'small');
    await p.goto(base+'#english-vocabulary');
    await p.locator('[data-action=browse]').click();
    await p.locator('[data-field=search]').fill('gram');
    await p.locator('[data-word="word-gram"]').click();
    await p.locator('[data-action=example]').click();
    const gram = vocabulary.find(word => word.en === 'gram');
    assert.equal(await p.locator('.vw-word bdi').innerText(), gram.example);
    assert.equal(await p.locator('.vw-word span').innerText(), gram.exampleHe);
    await p.locator('[data-action=word]').click();
    await p.locator('a[href="#class-measure/units/kilo"]').click();
    await p.locator('[data-rq=unit-next]').waitFor({state:'attached'});
    assert.equal((await state()).units.open,'kilo');
    assert.equal((await state()).units.topics.kilo.proofs[0],true);
    await hit('unit-close');
    await p.locator('[data-rq=next]').waitFor();
    assert.deepEqual((await state()).runs['class-measure'],before);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight),0);
    assert.deepEqual(errors,[]);
  } finally { await p.close(); }
}
