import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

// Observe the shapes actually drawn, independently of the lesson's numeric
// model, caption and data attributes. A stale illustration used to pass while
// the accompanying text said weights had been removed from both pans.
function observeLesson() {
  const NativeAudio = window.Audio;
  window.Audio = class extends NativeAudio {
    constructor(...args) { super(...args); window.lessonAudio = this; }
  };
  const proto = CanvasRenderingContext2D.prototype;
  const observe = (name, callback) => {
    const original = proto[name];
    proto[name] = function (...args) {
      if (this.canvas.hasAttribute('data-five-canvas')) callback(this, ...args);
      return original.apply(this, args);
    };
  };
  observe('setTransform', ctx => { ctx.canvas.lessonPaint = {labels:[], rectangles:[], disks:[], stars:0}; });
  observe('beginPath', ctx => { ctx.lessonPoints = 0; ctx.lessonCircle = null; });
  observe('moveTo', ctx => { ctx.lessonPoints++; });
  observe('lineTo', ctx => { ctx.lessonPoints++; });
  observe('arc', (ctx, x, y, r) => { ctx.lessonCircle = {x,y,r}; });
  observe('fill', ctx => {
    const paint = ctx.canvas.lessonPaint;
    if (!paint) return;
    if (ctx.lessonPoints === 10) paint.stars++;
    if (ctx.lessonCircle) paint.disks.push(ctx.lessonCircle);
  });
  observe('fillRect', (ctx, x, y) => {
    if (typeof ctx.fillStyle === 'string') ctx.canvas.lessonPaint?.rectangles.push({x,y});
  });
  observe('fillText', (ctx, text, x, y) => {
    ctx.canvas.lessonPaint?.labels.push({text:String(text), x, y, align:ctx.textAlign});
  });
}

const lessons = [
  // Visible symbols on the left and right pan, plus outlines for equal groups.
  {id:'balance', seed:476, frames:[
    [['x','x','x','4'], ['4','27'], 0],
    [['x','x','x'], ['27'], 0],
    [['x','x','x'], ['9','9','9'], 3],
    [['x'], ['9'], 0],
    [['9','9','9','4'], ['31'], 0],
  ]},
  // Distance, price; map coordinates; two rectangle dimensions; stars/total; rows/tiles.
  {id:'linear', seed:277, independent:[[0], /52/], frames:[[0,4],[1,6],[3,10]]},
  {id:'graph', seed:103, independent:[[0,0], /4, -2/], frames:[[0,0],[-2,0],[-2,3]]},
  {id:'scale', seed:43, independent:[[3,2], /3.*2/], frames:[[2,3],[4,3],[4,6]]},
  {id:'chance', seed:79, independent:[[0], /4\/5/], frames:[[0,8],[8,8],[2,8]]},
  {id:'growth', seed:319, independent:[[1], /25/], frames:[[1,3],[2,5],[3,7],[4,9]]},
];
const compoundBalance = {id:'balance', level:3, seed:583, frames:[
  [['x','x','x','x','3'], ['x','x','3','10'], 0],
  [['x','x','3'], ['3','10'], 0],
  [['x','x'], ['10'], 0],
  [['x','x'], ['5','5'], 2],
  [['x'], ['5'], 0],
  [['5','5','5','5','3'], ['5','5','13'], 0],
]};

async function expectDrawing(page, id, expected) {
  const canvas = page.locator('[data-five-canvas]');
  await page.waitForFunction(() => !!document.querySelector('[data-five-canvas]')?.lessonPaint?.labels.length);
  const {paint, width, accessible, groups} = await canvas.evaluate(c => ({
    paint:c.lessonPaint, width:c.clientWidth, accessible:c.getAttribute('aria-label'), groups:Number(c.dataset.balanceGroups)
  }));
  assert.ok(accessible?.length > 10, id+' has a spoken equivalent for its diagram');
  const {labels,rectangles,disks,stars} = paint;
  if (id === 'balance') {
    const weights = labels.filter(v => /^(?:x|\d+)$/.test(v.text));
    // Geometry can wrap parcels above the weights on a small phone.
    const pan = right => weights.filter(v => (v.x > width/2) === right).map(v => v.text).sort();
    assert.deepEqual(pan(false), [...expected[0]].sort(), 'visible left pan');
    assert.deepEqual(pan(true), [...expected[1]].sort(), 'visible right pan');
    assert.equal(groups, expected[2], 'matched partitions on both pans');
    assert.ok(labels.some(v => v.text === '='), 'balanced during every operation');
    return;
  }
  if (id === 'chance') return assert.deepEqual([stars,stars+disks.length],expected,'actual stars / visible tokens');
  if (id === 'scale' || id === 'growth') {
    const tiles = rectangles.filter(v => id==='growth' || v.x>width*.39);
    const rows = new Set(tiles.map(v => v.y)).size;
    const cols = new Set(tiles.map(v => v.x)).size;
    return assert.deepEqual(id==='growth' ? [rows,tiles.length] : [cols,rows],expected,'visible tile arrangement');
  }
  const coordinate = (position, a, b, axis) => {
    const t=(position-a[axis])/(b[axis]-a[axis]);
    return 0 + Math.round(Number(a.text) + t*(Number(b.text)-Number(a.text)));
  };
  if (id === 'linear') {
    assert.equal(disks.length,1,'one moving tariff marker');
    const marker = disks[0];
    const km = labels.filter(v => v.align==='center' && /^\d+$/.test(v.text));
    const price = labels.filter(v => v.align==='right' && /^\d+$/.test(v.text));
    assert.deepEqual([coordinate(marker.x,km[0],km.at(-1),'x'),coordinate(marker.y,price[0],price.at(-1),'y')],expected,'price marker relative to numbered axes');
  } else {
    const marker=disks.at(-1);
    assert.ok(disks.some(mark => mark!==marker && mark.x===marker.x && mark.y===marker.y && mark.r>marker.r),'visible map marker has a contrasting outline');
    const endLabels = text => labels.filter(v => v.text===text).sort((a,b) => a.x-b.x);
    const [yMin,xMin] = endLabels('-5'), [yMax,xMax] = endLabels('5');
    assert.deepEqual([coordinate(marker.x,xMin,xMax,'x'),coordinate(marker.y,yMin,yMax,'y')],expected,'map marker relative to numbered axes');
  }
}

async function expectReadable(page) {
  const clips=await page.locator('.fl-lesson-card, .fl-lesson figcaption').evaluateAll(panels=>{
    const clipped=[];
    for(const panel of panels){
      const bounds=panel.getBoundingClientRect(), tree=document.createTreeWalker(panel,NodeFilter.SHOW_TEXT);
      let node;
      while((node=tree.nextNode())){
        if (!node.textContent.trim()) continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const r of range.getClientRects()){
          if (r.left < Math.max(0,bounds.left)-2 || r.top < Math.max(0,bounds.top)-2 ||
              r.right > Math.min(innerWidth,bounds.right)+2 || r.bottom > Math.min(innerHeight,bounds.bottom)+2)
            clipped.push(node.textContent);
        }
      }
    }
    return clipped;
  });
  assert.deepEqual(clips,[], 'all instruction and caption text fit in their visible panels');
}

async function reachable(control) {
  assert.ok(await control.evaluate(el => {
    const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return r.width>=24 && r.height>=24 && r.left>=-1 && r.top>=-1 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1 && el.contains(hit);
  }), 'lesson control has an unobstructed hit target inside the screen: '+await control.innerText());
}

async function listenTo(page, tap, id) {
  const button=page.locator('.fl-voice .av-play');
  await tap(button);
  await page.waitForFunction(id => {
    const a=window.lessonAudio, src=window.AstroVoiceLines?.[id]?.src;
    return src && a && !a.paused && a.currentTime>0 && new URL(src,location.href).href===a.currentSrc;
  }, id);
  await tap(button);
  await page.waitForFunction(() => window.lessonAudio.paused);
}

async function readOwnDraft(page, key) {
  return page.evaluate(async key => (await import('./five-progress.js')).readFive().drafts[key],key);
}

export async function checkFiveWalkthrough(browser, base, profile={}) {
  const page=await newSignedInPage(browser,base,{viewport:{width:1100,height:720},...profile,locale:'he-IL',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror', e=>errors.push(page.url()+' '+(e.stack||e.message)));
  const act=name=>page.locator('[data-five-act="'+name+'"]');
  const frame=index=>page.locator('[data-five-example-step="'+index+'"]');
  const tap=target=>profile.hasTouch ? target.tap() : target.click();
  try {
    await page.addInitScript(observeLesson);
    await page.goto(base+'#five');
    await page.locator('[data-fr-screen=map]').waitFor();
    await page.bringToFront();
    for (const {id,seed,level=1,frames,independent} of [...lessons,compoundBalance]) {
      if (level===3) {
        // A returning signed-in learner who already passed both jump tests.
        await page.evaluate(async()=>{
          const {fiveKey}=await import('./five-progress.js');
          const now=AstroAccounts.load(fiveKey,{});
          await AstroAccounts.save(fiveKey,{...now,placement:{...now.placement,balance:2}});
        });
      }
      await page.evaluate(seed=>{
        const original=crypto.getRandomValues.bind(crypto);
        let i=0;
        Object.defineProperty(crypto,'getRandomValues',{configurable:true,value:view=>{
          if (view instanceof Uint32Array && view.length===1) {view[0]=seed+i++*1000;return view;}
          return original(view);
        }});
      },seed);
      if (id==='balance' && level===1) {
        await tap(page.locator('[data-fr-game=balance]'));
        await tap(page.locator('[data-fr-level="1"]'));
      } else await page.goto(base+'#five/'+id+'/play/'+level);
      await frame(0).waitFor();
      await page.evaluate(()=>{delete crypto.getRandomValues;});
      assert.equal(Number(await frame(0).getAttribute('data-five-example-count')),frames.length,id);
      const key=id+'/'+(level-1)+'/practice';
      if (id==='balance' && level===1) {
        assert.match(await page.locator('#fl-step-instruction').innerText(), /כמה שוקלת קופסה|מסה של קופסה אחת/);
        assert.doesNotMatch(await page.locator('.fl-lesson').innerText(), /(?:x\s*=\s*9|\b9\b)/, 'solution is not revealed before working');
        assert.match(await act('demo').innerText(),/4.*מכל כף/);
      }
      for (const [step,expected] of frames.entries()) {
        await frame(step).waitFor();
        await expectDrawing(page,id,expected);
        await expectReadable(page);
        assert.match(await page.locator('#fl-step-instruction').innerText(),/[א-ת]{2,}/);
        await reachable(act('begin'));
        if (step===1 && id==='balance' && level===1) await listenTo(page,tap,'five-balance-step-remove-units');
        if (step===0 && id==='graph') await listenTo(page,tap,'five-walk-graph-1-1');
        if (step===2 && id==='balance' && level===1) {
          await page.reload();await frame(step).waitFor();
          await expectDrawing(page,id,expected);
          if (profile.hasTouch) {
            const portrait=page.viewportSize(), landscape={width:568,height:320};
            for (const viewport of [landscape,portrait]) {
              await page.setViewportSize(viewport);
              await page.waitForFunction(width=>Math.abs(innerWidth-width)<2,viewport.width);
              await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
              await expectReadable(page);await reachable(act('demo'));
              await expectDrawing(page,id,expected);
            }
          }
          await tap(act('demo-back'));await frame(1).waitFor();await expectDrawing(page,id,frames[1]);
          await tap(act('demo'));await frame(2).waitFor();
        }
        if (step<frames.length-1) {
          await reachable(act('demo'));
          assert.doesNotMatch(await act('demo').innerText(),/^הצעד הבא$/);
          await tap(act('demo'));
        }
      }
      await tap(act('demo-replay'));await frame(0).waitFor();await expectDrawing(page,id,frames[0]);
      await tap(act('begin'));
      await page.locator('[data-five-stage=model]').waitFor();
      assert.equal(await page.locator('[data-five-example-step]').count(),0);
      if (independent) {
        const values=await page.locator('[data-five-knob]').evaluateAll(inputs=>inputs.map(input=>Number(input.value)));
        assert.deepEqual(values,independent[0],id+' initializes separate live instruments');
        assert.match(await page.locator('.fl-prompt').innerText(),independent[1],id+' presents a new goal');
      }
      const draft=await readOwnDraft(page,key);
      assert.equal(draft.seeds[0],seed,'fixture exercised chosen normal generated task');
      assert.deepEqual(draft.attempts[0],{hint:false,mistakes:0,complete:false});
      if (id==='balance' && level===1) {
        const mass=page.locator('[data-five-knob=mass]');
        assert.equal(await mass.inputValue(),'1','independent problem starts with its own hypothesis');
        await mass.press('ArrowRight');await mass.press('ArrowRight');
        await tap(act('review-example'));
        await frame(0).waitFor();await tap(act('demo'));await tap(act('begin'));
        assert.equal(await mass.inputValue(),'3','return from example restores my unsolved experiment');
        for(let i=3;i<7;i++)await mass.press('ArrowRight');
        await tap(act('check'));
        await tap(page.getByRole('button',{name:'3x + 2 = 23',exact:true}));
        await tap(page.getByRole('button',{name:'להחסיר 2 משני האגפים',exact:true}));
        const answer=page.locator('[data-five-answer]');
        assert.equal(await answer.inputValue(),'');
        await answer.fill('7');
        await tap(act('answer'));
        await page.locator('[data-five-stage=proof]').waitFor();
        assert.match(await page.locator('.fl-expression').innerText(),/3 × 7 \+ 2 = 23/);
        assert.deepEqual((await readOwnDraft(page,key)).attempts[0],{hint:false,mistakes:0,complete:true});
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
