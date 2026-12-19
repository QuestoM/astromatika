import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { science } from '../science-tracks.js';
import { targetRound, roundLength } from '../science-targets.js';

export async function checkScienceTargets(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {
    viewport:{width:320,height:480},hasTouch:true,reducedMotion:'reduce',...device,
  });
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(30000);
  const go = page.locator('.tg-go');
  const game = page.locator('.tg-game');
  const attempt = () => page.evaluate(() => window.AstroAccounts.load('astromatika.physics.v1').scenes.inertia);
  try {
    await page.goto(new URL('#physics/map/1', base).href);
    if (!await page.evaluate(()=>window.__astroLocalAccounts === true)) return;
    await page.locator('.voy-target').click();
    await go.waitFor();
    await go.click();
    await page.locator('.tg-game[data-miss=true]').waitFor();
    assert.equal((await attempt()).target.best,0);
    const scene = (await science.physics.load()).find(s=>s.id === 'inertia');
    for (let n = 0; n < roundLength; n++) {
      const r = targetRound(scene,n);
      const c = r.adjustable[0];
      const dial = game.locator('[data-tg="0"]');
      if (n === 2) await page.setViewportSize({width:480,height:320});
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
      }
      await go.click();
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
    await game.locator('.tg-help').click();
    await go.click();
    await page.locator('.tg-game[data-hit=true]').waitFor();
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
