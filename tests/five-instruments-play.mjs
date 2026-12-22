import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';

export async function checkFiveInstruments(browser,base,profile={}) {
  const page=await newSignedInPage(browser, base, {viewport:{width:900,height:620},...profile,locale:'he-IL',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.stack||error.message));
  const act=k=>page.locator('[data-five-act="'+k+'"]');
  const tap=e=>profile.hasTouch?e.tap():e.click();
  const shown=n=>String(n).replace('-','−');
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
      // Every slider has a pair of steps for a finger that cannot land on one mark.
      const knob=await control.getAttribute('data-five-knob');
      const nudge=n=>page.locator('[data-five-nudge="'+n+'"][data-five-for="'+knob+'"]');
      await ensureReachable(nudge(1));await ensureReachable(nudge(-1));
      const [low,high,from]=await control.evaluate(field=>[field.min,field.max,field.value].map(Number));
      const way=from<high?1:-1;
      await tap(nudge(way));assert.equal(Number(await control.inputValue()),from+way);
      assert.equal(await page.locator('[data-five-output="'+knob+'"]').innerText(),shown(from+way));
      await tap(nudge(-way));assert.equal(Number(await control.inputValue()),from);
      if(low<0){
        await control.press('Home');
        const output=page.locator('[data-five-output="'+knob+'"]');
        assert.equal(await output.innerText(),shown(low));
        assert.equal(await output.evaluate(el=>getComputedStyle(el).direction),'ltr','a minus sign stays on the left of its number');
      }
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
    const canvas=page.locator('[data-five-canvas]'), prompt=page.locator('.fl-prompt');
    const layer=k=>page.locator('[data-five-layer="'+k+'"]');
    await tap(act('check'));await layer('feedback').waitFor();
    // Help answers beside the question, the map and the sliders. None of them
    // leaves the screen and nothing has to be closed before the next attempt.
    async function stillWorking(){
      for(const el of [prompt,canvas,act('check'),page.locator('[data-five-knob="x"]'),page.locator('[data-five-knob="y"]')])await ensureReachable(el);
      assert.ok((await canvas.boundingBox()).height>=80,'the map is large enough to read');
    }
    await stillWorking();
    await page.locator('[data-five-knob="x"]').press('ArrowRight');
    assert.equal(await page.locator('[data-five-verdict="retry"]').innerText(),'בבדיקה הקודמת','an old answer does not describe the new map');
    await tap(act('tip'));await layer('tip').waitFor();await stillWorking();
    await tap(act('tip'));assert.equal(await page.locator('.fl-note').count(),0,'the hint folds away with the same button');
    await tap(act('tip'));await tap(act('guided'));await layer('guided').waitFor();await stillWorking();
    await tap(act('check'));
    await page.locator('[data-five-stage="equation"]').waitFor();
    // The map she built stays in view while she chooses its equation.
    await ensureReachable(canvas);await ensureReachable(page.locator('.fl-ask h2'));
    for(const option of await page.locator('[data-five-option]').all())await ensureReachable(option);
    await tap(act('glossary'));assert.match(await layer('glossary').innerText(),/דוגמה במספרים אחרים/);
    await tap(act('close-help'));await ensureReachable(canvas);
    await page.reload();await page.locator('[data-five-stage="equation"]').waitFor();
    const saved=await page.evaluate(async()=>(await import('./five-progress.js')).readFive().drafts['graph/0/practice']);
    assert.ok(saved.attempts[0].hint);assert.equal(saved.attempts[0].mistakes,1);
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}
