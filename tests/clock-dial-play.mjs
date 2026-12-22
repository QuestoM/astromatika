import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { researchKey } from '../research-tracks.js';
import { clockStops } from '../clock-dial.js';

export async function checkClockDial(browser, base, device={}) {
  const page = await newSignedInPage(browser, base, {viewport:{width:320,height:480}, reducedMotion:'reduce', ...device});
  const errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  const button = action=>page.locator('[data-dial="'+action+'"]');
  async function act(action) {
    const control=button(action);
    if (device.hasTouch) await control.tap();
    else await control.press('Enter');
  }
  async function saved(minute, phase) {
    await page.waitForFunction(({key,minute,phase})=>{
      const bookmark=AstroAccounts.load(key)?.clockDial;
      return bookmark?.minute===minute && bookmark.phase===phase;
    },{key:researchKey,minute,phase});
  }
  try {
    await page.goto(base+'#class-clock');
    assert.equal(await page.locator('.rq-landing-actions .rq-primary').getAttribute('data-rq'),'open-dial');
    await page.locator('[data-rq=open-dial]').click();
    for (const [i, stop] of clockStops.entries()) {
      assert.equal(await page.locator('.cd-room h2').innerText(),stop.title);
      const state=page.locator('.cd-model .rq-dial');
      const before=await state.getAttribute('aria-label');
      if (i===1) {
        await page.setViewportSize({width:568,height:320});
        // A browser can deliver the new viewport dimensions before the resize
        // event that fits the academy to the visible screen.
        await page.waitForFunction(() => {
          const height = parseFloat(document.documentElement.style.getPropertyValue('--visible-height'));
          return innerHeight === 320 && Math.abs(height - window.visualViewport.height) < 1;
        });
      }
      await act('check');
      await page.locator('.cd-clue').waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      for(const selector of ['.cd-task','.cd-clue','[data-dial=check]']) {
        const geometry = await page.locator(selector).evaluate(el => {
          const r=el.getBoundingClientRect();
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return {
            box:[r.x,r.y,r.width,r.height], viewport:[innerWidth,innerHeight],
            hit:hit?.tagName+'.'+hit?.className,
            usable:r.width>0 && r.height>0 && r.x>=0 && r.y>=0 &&
              r.right<=innerWidth+1 && r.bottom<=innerHeight+1 && el.contains(hit),
          };
        });
        assert.ok(geometry.usable,selector+' is usable at '+stop.id+' '+JSON.stringify(geometry));
      }
      const forward=stop.target>stop.start;
      const step=forward?5:-5;
      for (let minutes=stop.start; minutes!==stop.target;) {
        await act(forward?'forward':'back');
        minutes+=step;
        await saved(minutes,'prompt');
        if (i===1 && minutes===stop.start+step) {
          await page.reload();
          await state.waitFor();
          assert.notEqual(await state.getAttribute('aria-label'),before);
        }
      }
      if (i===clockStops.length-1) {
        // The long hand can also be dragged. Passing 12 carries the hour with it,
        // and a step past the target can be taken back the same way.
        await act('back');
        await saved(stop.target-5,'prompt');
        await page.locator('.cd-model .rq-dial').scrollIntoViewIfNeeded();
        const face = await page.locator('.cd-model .rq-dial').boundingBox();
        const spot = minute => [face.x+face.width/2+face.width*.3*Math.sin(minute*Math.PI/30),
          face.y+face.height/2-face.height*.3*Math.cos(minute*Math.PI/30)];
        await page.mouse.move(...spot(stop.target-5));
        await page.mouse.down();
        for (let minute=stop.target-5; minute>=stop.start-10; minute-=2) await page.mouse.move(...spot(minute));
        await page.mouse.move(...spot(stop.start-10));
        assert.match(await state.getAttribute('aria-label'),/המחוג הארוך/);
        await page.mouse.up();
        await saved(stop.start-10,'prompt');
        assert.match(await state.getAttribute('aria-label'),/הקצר בין 11 ל־12, המחוג הארוך על 9/);
        await page.mouse.move(...spot(stop.start-10));
        await page.mouse.down();
        for (let minute=stop.start-10; minute<stop.target; minute+=3) await page.mouse.move(...spot(minute));
        await page.mouse.move(...spot(stop.target));
        await page.mouse.up();
        await saved(stop.target,'prompt');
        assert.match(await state.getAttribute('aria-label'),/הקצר בין 12 ל־1, המחוג הארוך על 5/);
      }
      await act('check');
      await saved(stop.target,'result');
      assert.equal(await page.locator('.cd-task').innerText(),stop.result);
      if (i<clockStops.length-1) await act('next');
    }
    await page.locator('a.cd-primary').click();
    await page.locator('[data-rq=start]').click();
    await page.locator('.rq-play').waitFor();
    const round=await page.evaluate(key=>AstroAccounts.load(key).runs['class-clock'],researchKey);
    await page.goto(base+'#class-clock/dial');
    await button('restart').waitFor();
    await act('restart');
    await saved(clockStops[0].start,'prompt');
    await page.locator('.cd-room header a').click();
    await page.locator('.rq-play').waitFor();
    assert.deepEqual(await page.evaluate(key=>AstroAccounts.load(key).runs['class-clock'],researchKey),round);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
