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
    const pan = p.locator('.rq-bench-model output');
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
    // All five units are whole on every screen she may hold.
    const desktop = p.viewportSize();
    for (const [width,height] of [[320,480],[568,320],[844,390],[390,844],[desktop.width,desktop.height]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(height =>
        document.documentElement.style.getPropertyValue('--visible-height')===height+'px',height);
      const cut = await p.evaluate(async () => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const board = document.querySelector('.rq-app').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.rq-unit-map .rq-topic')];
        return [cards.length, ...cards.filter(el => {
          const box = el.getBoundingClientRect();
          return box.height < 44 || box.bottom > board.bottom || el.scrollHeight > el.clientHeight+1 || el.scrollWidth > el.clientWidth+1;
        }).map(el => el.textContent)];
      });
      assert.deepEqual(cut,[5],width+'×'+height);
    }
    await hit('unit-open-density');
    // Both cups can be weighed before the first question.
    await p.locator('[data-bench=weigh-cotton]').click();
    assert.match(await pan.innerText(),/כותנה: 100 מ״ל, 5 גרם/);
    await p.locator('[data-bench=weigh-sand]').click();
    assert.match(await pan.innerText(),/אותו נפח: חול 160 גרם, כותנה 5 גרם/);
    const density = async () => (await state()).units.topics.density;
    // A wrong answer stays open with a reason. The solution is one tap away,
    // and then the guided step is answered again.
    async function retry(wrong, reason) {
      const note = p.locator('.rq-note[data-kind=again]');
      await note.waitFor();
      assert.ok(await note.evaluate(el => el === document.activeElement));
      assert.match(await note.innerText(),reason);
      assert.equal(await p.locator('.rq-choice[data-missed]').getAttribute('data-rq'),'unit-answer-'+wrong);
      assert.equal(await p.locator('.rq-choice:not(:disabled)').count(),2);
      assert.equal(await p.locator('[data-rq=unit-next]').count(),0);
    }
    await hit('unit-next');
    await hit('unit-answer-0');
    await retry(0,/^עוד לא\. מיליליטר וגרם מודדים דברים שונים/);
    await hit('reveal');
    await p.locator('.rq-again h2').waitFor();
    await hit('unit-next');
    assert.equal((await density()).phase,'guide');
    // Solving the guided step on the second try goes on from it.
    await hit('unit-answer-1');
    await retry(1,/^עוד לא\. הגובה מספר/);
    await hit('unit-answer-2');
    await p.locator('.rq-good h2').waitFor();
    assert.deepEqual((await density()).proofs,{});
    await hit('unit-next');
    assert.equal((await density()).phase,'try');
    await p.setViewportSize({width:568,height:320});
    await p.reload();
    // An independent case that needed a second try is not a proof, and it comes back.
    await hit('unit-answer-0');
    await retry(0,/^עוד לא\. עם מים/);
    await hit('unit-answer-1');
    await p.locator('.rq-good h2').waitFor();
    assert.match(await p.locator('.rq-document template').evaluate(el => el.content.textContent),/הצלחת בניסיון השני/);
    assert.deepEqual((await density()).proofs,{});
    assert.equal((await density()).choice,0);
    await hit('unit-next');
    await hit('unit-answer-0');
    assert.deepEqual((await density()).proofs,{1:true});
    await hit('unit-next');
    await hit('unit-answer-2');
    await hit('unit-next');
    assert.equal((await density()).sample,0);
    await hit('unit-answer-1');
    assert.deepEqual((await density()).proofs,{0:true,1:true,2:true});
    await hit('unit-close');
    if (!await p.locator('.rq-topic-screen').isVisible()) await hit('topics');
    const mass = p.locator('[data-route="class-measure/mass"]');
    while (!await mass.count()) await hit('topics-next');
    await mass.click();
    await p.locator('.rq-play').waitFor();
    if (await p.locator('[data-rq=choices]').isVisible()) await hit('choices');
    await p.locator('[data-choice]:visible').first().click();
    await p.locator('[data-rq=next],[data-rq=reveal]').first().waitFor();
    if (await p.locator('[data-rq=reveal]').isVisible()) await hit('reveal');
    await p.locator('[data-rq=next]').waitFor();
    const before=(await state()).runs['class-measure'];
    // On a short screen the button leaves its room to the puzzle, and the tools menu leads to the same unit.
    assert.equal(await p.locator('[data-rq=unit-open-kilo]').isVisible(),false);
    await p.locator('academy-header .ac-trigger').click();
    await p.getByRole('button',{name:'להכיר את יחידות המידה',exact:true}).click();
    await p.locator('[data-rq=unit-next]').waitFor();
    assert.equal((await state()).units.open,'kilo');
    await hit('unit-close');
    await p.setViewportSize({width:1280,height:650});
    await hit('unit-open-kilo');
    await hit('unit-next');
    await p.setViewportSize({width:568,height:320});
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
