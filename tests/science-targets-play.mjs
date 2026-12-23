import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { science } from '../science-tracks.js';
import { targetRound, roundLength, practiceRound } from '../science-targets.js';

export async function checkScienceTargets(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {
    viewport:{width:320,height:480},hasTouch:true,reducedMotion:'reduce',...device,
  });
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(30000);
  const go = page.locator('.tg-go');
  const game = page.locator('.tg-game');
  const practice = game.locator('.tg-practice');
  const layout = async () => {
    const clipped = await game.evaluate(el=>[...el.querySelectorAll('.tg-pilot:not([hidden]) .tg-actions button:not([hidden])')].some(button=>{
      const rect=button.getBoundingClientRect(), deck=el.querySelector('.tg-deck').getBoundingClientRect();
      return rect.x<deck.x || rect.right>deck.right || rect.bottom>deck.bottom || button.scrollWidth>button.clientWidth+1;
    }));
    assert.equal(clipped,false);
  };
  const compare = async () => {
    const dial=game.locator('[data-tg="0"]');
    const snapshot=async()=>[await dial.inputValue(),await game.locator('.tg-goal').textContent(),await game.locator('.tg-veil').isVisible()];
    const before=await snapshot();
    await game.locator('.tg-help').click();
    await game.locator('.tg-example').waitFor();
    assert.equal(await go.isVisible(),false);
    await layout();
    const baseline=await game.locator('.tg-reading').textContent();
    await game.locator('[data-example-at="1"]').click();
    assert.notEqual(await game.locator('.tg-reading').textContent(),baseline);
    await layout();
    await game.locator('.tg-return').click();
    assert.deepEqual(await snapshot(),before);
    assert.equal(await game.locator('.tg-help').evaluate(b=>document.activeElement===b),true);
  };
  const solve = async round => {
    for(const [i,dial] of round.adjustable.entries())
      await game.locator('[data-tg="'+i+'"]').fill(String(dial.values.indexOf(round.solution[dial.id])));
    await go.click();
  };
  const attempt = () => page.evaluate(() => window.AstroAccounts.load('astromatika.physics.v1').scenes.inertia);
  try {
    await page.goto(new URL('#physics/map/1', base).href);
    if (!await page.evaluate(()=>window.__astroLocalAccounts === true)) return;
    await page.locator('.voy-target').click();
    await go.waitFor();
    assert.match(await game.locator('.tg-rule').textContent(),/ששווה בדיוק ליעד.*חמישה אורות/,'the first flag explains a hit and a finished round');
    await go.click();
    await page.locator('.tg-game[data-miss=true]').waitFor();
    assert.equal((await attempt()).target.best,0);
    const scene = (await science.physics.load()).find(s=>s.id === 'inertia');
    const shot = (await attempt()).target.lastShot, gap = Math.abs(targetRound(scene,0).goal-shot);
    const missed = (await game.locator('.tg-message[role=status]').textContent()).replace(/[\u2066-\u2069]/g,'');
    assert.ok(missed.includes('הפער: '+Number(gap.toFixed(4))+' מ׳'),'a miss says how far it landed: '+missed);
    for (let n = 0; n < roundLength; n++) {
      const r = targetRound(scene,n);
      const c = r.adjustable[0];
      const dial = game.locator('[data-tg="0"]');
      if (n === 2) await page.setViewportSize({width:480,height:320});
      if (n === 0 || n === 2) {
        const saved=await attempt();
        await compare();
        assert.deepEqual(await attempt(),saved);
      }
      assert.equal(await game.locator('.tg-veil').isVisible(),!r.forecast);
      await dial.fill(String(c.values.indexOf(r.solution[c.id])));
      await go.click();
      await page.locator('.tg-game[data-hit=true]').waitFor();
      assert.equal((await attempt()).target.best,n+1);
      assert.equal(await game.locator('.tg-lights .lit').count(),n+1);
      assert.equal(await dial.isVisible(),false);
      if (n === 0) {
        await page.reload();
        await page.locator('.tg-game[data-hit=true]').waitFor();
        await game.locator('.tg-help').click();
        await go.waitFor();
        await page.waitForFunction(()=>!document.querySelector('.tg-go')?.disabled);
        assert.equal((await attempt()).target.best,1);
        await layout();
        const earned=(await attempt()).target;
        await practice.click();
        await page.locator('.tg-game[data-practice=true][data-hit=false]').waitFor();
        assert.match(await game.locator('.tg-rule').textContent(),/תרגול לא מדליק אור/);
        await layout();
        await go.click();
        await page.locator('.tg-game[data-miss=true]').waitFor();
        await compare();
        await solve(practiceRound(scene,r));
        await page.locator('.tg-game[data-practice=true][data-hit=true]').waitFor();
        assert.deepEqual((await attempt()).target,earned);
        assert.equal(await game.locator('.tg-lights .lit').count(),1);
        await practice.click();
        await dial.waitFor();
        await page.reload();
        await page.locator('.tg-game[data-practice=false][data-hit=true]').waitFor();
        assert.equal((await attempt()).target.best,1);
      }
      if (n===roundLength-1) {
        await layout();
        await practice.click();
        await dial.waitFor();
        await layout();
        assert.equal(await game.locator('.tg-lights .lit').count(),roundLength);
        await practice.click(); // Exit an unfinished rehearsal into the next cycle.
      } else await go.click();
    }
    assert.equal((await attempt()).target.hit,false);
    assert.ok(!(await attempt()).mastered);
    await page.goto(new URL('#physics/map/1',base).href);
    await page.locator('[data-journey-launch][href="#physics/inertia/target"]').waitFor();
    await page.locator('.voy-target').click();
    await page.locator('.sc-app[data-phase=lesson-intro]').waitFor();
    assert.equal((await attempt()).target.best,roundLength);
    await page.goto(new URL('#physics/collision/target',base).href);
    await page.locator('.sc-app[data-phase=locked]').waitFor();
    assert.equal(await game.count(),0);
    await page.goto(new URL('#astronomy/lunar-phases/target',base).href);
    const lunar=(await science.astronomy.load()).find(s=>s.id==='lunar-phases');
    const first=targetRound(lunar,0);
    await compare();
    await solve(first);
    await page.locator('.tg-game[data-hit=true]').waitFor();
    await practice.click();
    await compare();
    await solve(practiceRound(lunar,first));
    await page.locator('.tg-game[data-practice=true][data-hit=true]').waitFor();
    await layout();
    await go.click();
    await page.locator('.tg-game[data-practice=false][data-hit=false]').waitFor();
    const moon=await page.evaluate(()=>window.AstroAccounts.load('astromatika.astronomy.v1').scenes['lunar-phases']);
    assert.equal(moon.target.best,1);
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
