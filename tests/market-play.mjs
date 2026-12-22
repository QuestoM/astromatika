import {pizzaOrder} from '../pizza-orders.js';
import assert from 'node:assert/strict';
import {newSignedInPage} from './signed-in-fixture.mjs';
import {orderFor} from '../market-model.js';
import {stageState,workshops} from '../workshop-progress.js';

export async function checkMarket(browser,base) {
  const p=await newSignedInPage(browser,base,{viewport:{width:320,height:480},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const state=async n=>stageState(await p.evaluate(key=>AstroAccounts.load(key),workshops.market.storage),n);
  const hit=selector=>p.locator(selector).tap();
  const add=id=>hit('[data-add="'+id+'"]');
  const action=key=>hit('[data-mk="'+key+'"]');
  const round=phase=>p.locator('.mk-game[data-state="'+phase+'"]').waitFor();
  const fits=async()=>assert.deepEqual(await p.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const fail=[];
    if(document.documentElement.scrollHeight>innerHeight || document.documentElement.scrollWidth>innerWidth) fail.push('document');
    for(const node of document.querySelectorAll('.mk :is(button,a,.pz-answer,.pz-wheel,.mk-order h2,.mk-note p,.mk-note bdi,.mk-totals)')){
      const {left,right,top,bottom,width,height}=node.getBoundingClientRect();
      if(left<-.5 || top<-.5 || right>innerWidth+.5 || bottom>innerHeight+.5 || !width || !height)fail.push(node.innerText);
      if(node.matches('button:enabled,a') && !node.contains(document.elementFromPoint(left+width/2,top+height/2)))fail.push(node.outerHTML.slice(0,80));
    }
    return fail;
  }),[]);
  const solve=async(n,seed)=>{
    for(const id of orderFor(n,seed).answers[0])await add(id);
    await action('check');
    await round('win');
    await fits();
  };
  try {
    await p.goto(base+'#market');
    await p.locator('.mk-map').waitFor();
    assert.equal(await p.locator('.mk-step').count(),12);
    await fits();
    await hit('a.mk-go');
    await round('demo');
    await fits();
    await action('start');
    await round('guided');
    await add(0);
    await p.reload();
    await round('guided');
    assert.deepEqual((await state(1)).draft,[0]);
    await hit('[data-take="0"]');
    await solve(1,1);
    assert.equal((await state(1)).hits,0);
    await action('next');
    await round('play');
    await action('hint');
    await round('guided');
    await solve(1,2);
    assert.equal((await state(1)).hits,0);
    await action('next');
    await add(0);
    await action('check');
    await round('retry');
    // A wrong basket is explained with its own numbers. Nothing points at the
    // next move until she asks, and the hint stays within reach.
    const wrong=orderFor(1,3);
    assert.match(await p.locator('.mk-note').innerText(),new RegExp('פרי אחד וצריך '+wrong.n));
    assert.equal(await p.locator('[data-lit]').count(),0);
    assert.equal(await p.locator('[data-mk=hint]').count(),1);
    assert.deepEqual(await p.locator('.mk-slip tr[data-ok]').evaluateAll(rows=>rows.map(row=>row.dataset.ok)),['false','false']);
    await p.setViewportSize({width:480,height:320});
    await fits();
    await add(0);
    await round('play');
    assert.equal(await p.locator('[data-lit]').count(),0);
    await action('hint');
    await round('guided');
    assert.equal(await p.locator('[data-lit]').count(),1);
    await hit('[data-take="0"]');
    await hit('[data-take="0"]');
    await solve(1,3);
    assert.equal((await state(1)).hits,0);
    await action('next');
    await solve(1,4);
    assert.equal((await state(1)).hits,1);
    await action('next');
    await solve(1,5);
    assert.equal((await state(1)).hits,2);
    const saved=await state(1);
    for(const i of [1,2]) {
      await action('practice');
      await round('play');
      assert.equal(await p.locator('.mk-advance').getAttribute('href'),'#market/2');
      await fits();
      if(i===1) await action('hint');
      await solve(1,saved.seed+i);
      assert.equal(await p.locator('a.mk-go').getAttribute('href'),'#market/2');
      assert.deepEqual(await state(1),saved);
    }
    await action('practice');
    await add(0);
    await p.reload();
    await round('win');
    assert.equal((await state(1)).hits,2);
    await hit('a.mk-back');
    await p.locator('.mk-map').waitFor();
    await fits();
    assert.equal(await p.locator('.mk-step').first().getAttribute('data-stars'),'2');
    for(const n of [2,3,4,5,6,7,8,9,10,11,12]){
      await hit('.mk-step[href="#market/'+n+'"]');
      await round('demo');
      await fits();
      await p.setViewportSize({width:320,height:480});
      await fits();
      await action('start');
      await round('guided');
      await solve(n,1);
      await action('next');
      await round('play');
      await p.setViewportSize({width:480,height:320});
      await fits();
      await solve(n,2);
      assert.equal((await state(n)).hits,1);
      await hit('a.mk-back');
      await p.locator('.mk-map').waitFor();
    }
    await hit('a[href="#market/pizza"]');
    await p.locator('.mk-moon').waitFor();
    await fits();
    const slice=async i=>{
      const {x,y}=await p.locator('.pz-wheel').evaluate((el,i)=>{
        const a=(i+.5)*Math.PI*2/el.querySelectorAll('[data-wedge]').length;
        return new DOMPoint(88*Math.sin(a),-88*Math.cos(a)).matrixTransform(el.getScreenCTM()).toJSON();
      },i);
      await p.touchscreen.tap(x,y);
    };
    const serve=()=>hit('[data-pz=serve]');
    const next=()=>hit('[data-pz=next]');
    for (const n of [13,17,24]) {
      await hit('.mk-step[href="#market/'+n+'"]');
      await p.locator('.pz[data-status="demo"]').waitFor();
      await fits();
      await hit('[data-pz=start]');
      if(n===13){
        await slice(0);
        await p.reload();
        await p.locator('.pz').waitFor();
        assert.ok((await state(n)).draft[0]);
      }
      for(let i=0;i<10 && await p.locator('[data-lit]').count();i++)
        await p.locator('[data-lit]').press('Enter');
      await serve();
      await p.locator('.pz[data-status="sent"]').waitFor();
      await fits();
      assert.equal((await state(n)).hits,0);
      await next();
      await p.setViewportSize({width:320,height:480});
      await serve();
      // Sending a bare pizza costs nothing and explains nothing: advice on
      // reading the fraction would be a free hint on an order that still
      // counts as her own. A real mistake turns the order into practice, and
      // still leaves the next slice for her to find.
      await p.locator('.pz-answer[data-error=false]').filter({hasText:'הפיצה עדיין ריקה'}).waitFor();
      assert.doesNotMatch(await p.locator('.pz-answer').innerText(),/חלקי|קבוצות|המספר התחתון|צריך|חסר|יותר מדי|\d/);
      await fits();
      assert.equal((await state(n)).assisted,false);
      assert.equal(await p.locator('[data-lit]').count(),0);
      await slice(0);
      await serve();
      if(await p.locator('.pz-answer[data-error=true]').count()){
        assert.equal((await state(n)).assisted,true);
        await slice(1);
        assert.equal(await p.locator('[data-lit]').count(),0);
        await slice(1);
      }else await next();
      await hit('[data-pz=hint]');
      for(let i=0;i<10 && await p.locator('[data-lit]').count();i++)
        await slice(Number(await p.locator('[data-lit]').getAttribute('data-wedge')));
      await serve();
      assert.equal((await state(n)).hits,0);
      for (let turn=1;turn<=2;turn++){
        await next();
        const o=pizzaOrder(n,(await state(n)).seed);
        let i=0;
        for(const t of o.toppings){
          await hit('[data-food="'+t.food+'"]');
          for(let j=0;j<t.count;j++)await slice(i++);
        }
        await serve();
        await p.locator('.pz[data-status="sent"]').waitFor();
        await fits();
        assert.equal((await state(n)).hits,turn);
      }
      const savedPizza=await state(n);
      const advance=n===24?'#market/pizza':'#market/'+(n+1);
      for(const i of [1,2]){
        await hit('[data-pz=practice]');
        await p.locator('.pz[data-status="baking"]').waitFor();
        await fits();
        assert.equal(await p.locator('.mk-advance').getAttribute('href'),advance);
        const o=pizzaOrder(n,savedPizza.seed+i);
        let index=0;
        for(const t of o.toppings){
          await hit('[data-food="'+t.food+'"]');
          for(let j=0;j<t.count;j++)await slice(index++);
        }
        await serve();
        await p.locator('.pz[data-status="sent"]').waitFor();
        assert.deepEqual(await state(n),savedPizza);
        assert.equal(await p.locator('a.mk-go').getAttribute('href'),advance);
        await fits();
      }
      await p.reload();
      await p.locator('.pz[data-status="sent"]').waitFor();
      assert.equal((await state(n)).hits,2);
      await hit('a.mk-back');
      await p.locator('.mk-moon').waitFor();
      await p.setViewportSize({width:480,height:320});
    }
    assert.deepEqual(errors,[]);
  } finally { await p.close(); }
}
