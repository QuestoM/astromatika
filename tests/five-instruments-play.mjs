import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';

export async function checkFiveInstruments(browser,base,profile={}) {
  const page=await newSignedInPage(browser, base, {viewport:{width:900,height:620},...profile,locale:'he-IL',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.stack||error.message));
  const act=k=>page.locator('[data-five-act="'+k+'"]');
  const tap=e=>profile.hasTouch?e.tap():e.click();
  async function ensureReachable(el){
    assert.ok(await el.evaluate(node=>{
      const r=node.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&node.contains(hit);
    }), 'voluntary control is inside the viewport and directly reachable');
  }
  try{
    await page.bringToFront();
    for(const game of fiveGames){
      await page.goto(base+'#five/'+game.id+'/free');
      const control=page.locator('[data-five-knob]').first();
      await control.waitFor();await ensureReachable(control);
      const before=await page.locator('[data-five-reading]').innerText();
      const art=()=>page.locator('[data-five-canvas]').evaluate(c=>c.toDataURL());
      const image=await art(),max=await control.getAttribute('max');
      await control.press(await control.inputValue()===max?'Home':'End');
      assert.notEqual(await art(),image,game.id+' instrument visibly reacts');
      assert.notEqual(await page.locator('[data-five-reading]').innerText(),before);
      if(game.id==='chance'){
        await tap(act('sample'));assert.match(await page.locator('[data-five-sample]').innerText(),/10 הגרלות/);
        await tap(act('reset'));assert.equal(await page.locator('[data-five-sample]').innerText(),'');
      }
      if(game.id==='linear'){
        const original=await control.inputValue();
        const tab=k=>page.locator('[data-five-variant="'+k+'"]');
        await tap(tab('race'));await ensureReachable(act('race'));await tap(act('race'));
        const timer=page.locator('[data-five-knob="dist"]');
        assert.equal(await timer.inputValue(),'1','reduced-motion race advances one untimed step');
        await timer.press('ArrowRight');assert.equal(await timer.inputValue(),'2');
        await tap(tab('default'));assert.equal(await page.locator('[data-five-knob="base"]').inputValue(),original);
        // Keep another tab's write lock through the last tap and reload. A real
        // navigation must recover that selection even when the queued write is lost.
        await page.waitForFunction(async () => (await import('./five-progress.js')).readFive().drafts['linear/0/free']?.variant === 'default');
        const lockName = await page.evaluate(() => navigator.locks && 'astromatika.five.v1:' + AstroAccounts.scope());
        const sibling = lockName ? await page.context().newPage() : null;
        try {
          if (sibling) {
            await sibling.goto(base + 'assets/orbit.svg');
            await sibling.evaluate(async name => {
              const held = new Promise(resolve => { window.releaseFiveTestLock = resolve; });
              await new Promise(acquired => navigator.locks.request(name, () => { acquired(); return held; }));
            }, lockName);
          }
          await page.bringToFront();
          await tap(tab('race'));assert.equal(await timer.inputValue(),'2','the second model retains its own controls');
          await page.reload();
        } finally {
          if (sibling) {
            await sibling.evaluate(() => window.releaseFiveTestLock?.());
            await sibling.close();
          }
        }
        await timer.waitFor();assert.equal(await timer.inputValue(),'2');
        await tap(act('guide'));
        const mission=page.locator('[data-five-orientation="mission"]');
        await mission.waitFor();
        assert.match(await mission.innerText(),/מרוץ/,'the optional guide describes the active pursuit');
        await tap(act('orientation-return'));
        assert.equal(await tab('race').getAttribute('aria-pressed'),'true');
        assert.equal(await timer.inputValue(),'2','returning from the optional guide keeps the time on the track');
      }
    }
    await page.goto(base+'#five/graph/play/1');
    await page.locator('[data-five-orientation="mission"]').waitFor();
    await tap(act('orientation-worked'));
    const example = page.locator('[data-five-example-scene]');
    await example.waitFor();
    assert.equal(await example.getAttribute('data-five-example-scene'),'start');
    await tap(act('demo'));
    assert.equal(await example.getAttribute('data-five-example-scene'),'nearby');
    await tap(act('demo'));
    assert.equal(await example.getAttribute('data-five-example-scene'),'verify');
    await tap(act('begin'));
    await tap(act('check'));await page.locator('[data-five-layer="feedback"]').waitFor();
    await tap(act('tip'));await tap(act('guided'));await tap(act('close-help'));await tap(act('check'));
    await page.locator('[data-five-stage="equation"]').waitFor();
    await tap(act('glossary'));assert.match(await page.locator('[data-five-layer="glossary"]').innerText(),/דוגמה במספרים אחרים/);
    await tap(act('close-help'));await tap(act('model-peek'));
    await page.locator('[data-five-layer="peek"] canvas').waitFor();await tap(act('close-help'));
    await page.reload();await page.locator('[data-five-stage="equation"]').waitFor();
    const saved=await page.evaluate(async()=>(await import('./five-progress.js')).readFive().drafts['graph/0/practice']);
    assert.ok(saved.attempts[0].hint);assert.equal(saved.attempts[0].mistakes,1);
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}
