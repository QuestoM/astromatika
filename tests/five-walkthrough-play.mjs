import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

// Observe the shapes actually drawn, independently of the lesson's numeric
// model, caption and data attributes. A stale illustration used to pass while
// the accompanying text said weights had been removed from both pans.
function observeLesson() {
  // Follow is explicitly off for this silent, manual-replay journey.
  localStorage.setItem('astromatika.audio.follow.v1','0');
  const NativeAudio = window.Audio;
  window.lessonAudioStarts=0;
  window.Audio = class extends NativeAudio {
    constructor(...args) { super(...args); window.lessonAudio = this; }
    play() { window.lessonAudioStarts++;return super.play(); }
  };
  const proto = CanvasRenderingContext2D.prototype;
  const observe = (name, callback) => {
    const original = proto[name];
    proto[name] = function (...args) {
      if (this.canvas.hasAttribute('data-five-canvas')) callback(this, ...args);
      return original.apply(this, args);
    };
  };
  observe('setTransform', ctx => { ctx.canvas.lessonPaint = {labels:[], rectangles:[], disks:[], segments:[], stars:0}; });
  observe('beginPath', ctx => { ctx.lessonPoints = []; ctx.lessonCircle = null; });
  for(const name of ['moveTo','lineTo']) observe(name,(ctx,x,y)=>{ ctx.lessonPoints.push({x,y}); });
  observe('stroke',ctx=>{
    if(ctx.lessonPoints?.length===2) ctx.canvas.lessonPaint?.segments.push(ctx.lessonPoints);
  });
  observe('arc', (ctx, x, y, r) => { ctx.lessonCircle = {x,y,r}; });
  observe('fill', ctx => {
    const paint = ctx.canvas.lessonPaint;
    if (!paint) return;
    if (ctx.lessonPoints.length === 10) paint.stars++;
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
  {id:'balance', seed:476, firstSeed:481, frames:[
    [['x','2'], ['2','2'], 0],
    [['x'], ['2'], 0],
    [['2','2'], ['4'], 0],
  ]},
  // Distance, price; map coordinates; two rectangle dimensions; stars/total; rows/tiles.
  // Each seed is the lightest of the three it draws, so its task opens the flight.
  {id:'linear', seed:178431, independent:[[0], /52/], frames:[[0,4],[1,6],[3,10]]},
  {id:'graph', seed:68040, independent:[[0,0], /4, −2/], frames:[[0,0],[-2,0],[-2,3]]},
  {id:'scale', seed:43, independent:[[3,2], /3.*2/], frames:[[2,3],[4,3],[4,6]]},
  {id:'chance', seed:874, independent:[[0], /4\/5/], frames:[[0,8],[8,8],[2,8]]},
  {id:'growth', seed:77580, independent:[[1], /25/], frames:[[1,3],[2,5],[3,7],[4,9]]},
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
    const weights = labels.filter(v => /^(?:x|\?|\d+)$/.test(v.text));
    // Geometry can wrap parcels above the weights on a small phone.
    const pan = right => weights.filter(v => (v.x > width/2) === right).map(v => v.text).sort();
    assert.deepEqual(pan(false), [...expected[0]].sort(), 'visible left pan');
    assert.deepEqual(pan(true), [...expected[1]].sort(), 'visible right pan');
    assert.equal(groups, expected[2], 'matched partitions on both pans');
    if (expected.length===4) {
      const beam=paint.segments.find(([a,b])=>a.x<width*.3 && b.x>width*.7 && b.x-a.x<width*.5);
      assert.ok(beam,'one rigid support extends between the two pans');
      assert.equal(Math.sign(beam[1].y-beam[0].y),expected[3],'the physical beam tips towards the heavier pan');
    } else assert.ok(labels.some(v => v.text === '='), 'balanced during every operation');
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
    const [from,to]=[a,b].map(v=>Number(v.text.replace('−','-')));
    return 0 + Math.round(from + t*(to-from));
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
    const [yMin,xMin] = endLabels('−5'), [yMax,xMax] = endLabels('5');
    assert.deepEqual([coordinate(marker.x,xMin,xMax,'x'),coordinate(marker.y,yMin,yMax,'y')],expected,'map marker relative to numbered axes');
  }
}

async function expectReadable(page, panels='.fl-lesson-card, .fl-lesson figcaption') {
  const clips=await page.locator(panels).evaluateAll(panels=>{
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

async function checkBothOrientations(page, inspect) {
  const portrait=page.viewportSize(), landscape={width:568,height:320};
  for (const viewport of [landscape,portrait]) {
    await page.setViewportSize(viewport);
    await page.waitForFunction(({width,height})=>{
      const visible=window.visualViewport, fitted=getComputedStyle(document.documentElement).getPropertyValue('--visible-height');
      return Math.abs(innerWidth-width)<2 && (!visible || Math.abs(visible.height-height)<2 && Math.abs(visible.width-width)<2)
        && (!fitted || Math.abs(parseFloat(fitted)-height)<2);
    },viewport);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await inspect();
  }
}

async function listenTo(page, tap, id) {
  // One guide speaks for the whole academy, so the lab has no second player.
  assert.equal(await page.locator('.fl-lab academy-voice').count(),0);
  const button=page.locator('academy-header academy-voice .av-play');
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

// Fixed, directly observable first-visit experiments. The real instrument is
// used both before a guess and after it, with no practice problem answer on it.
const firstVisits = {
  balance:{goal:/קופס/,objects:[/קופס/,/משקולת/,/מוט/],correct:0,before:[['?','?'],['8'],0,0],after:[['?','?'],['8','2'],0,1]},
  linear:{goal:/רכיב|אופניים|לרכוב/,objects:[/סרגל|ציר/,/נקוד/,/מרחק/],correct:1,before:[0,4],after:[1,6]},
  graph:{goal:/כתובת|חביל|שליח/,objects:[/אופקי|ימינה|ימין/,/אנכי|למעלה/,/סמן|נקוד|עיגול/],correct:0,before:[0,0],after:[1,0]},
  scale:{goal:/תכנית|דגם/,objects:[/תכנית/,/דגם/,/משבצ|אריח|רוחב/],correct:1,before:[2,3],after:[4,3]},
  chance:{goal:/שק|אסימונ|הגרל/,objects:[/כוכב/,/עיגול|עגול/,/שק|אסימונ/],correct:0,before:[1,4],after:[2,4]},
  growth:{goal:/אריח|דגם/,objects:[/אריח/,/שלב/,/שורה|תוספת|כמות/],correct:1,before:[1,3],after:[2,5]},
};

async function expectPictured(page, lab) {
  const canvas=page.locator('[data-five-orientation] canvas');
  const visible=await canvas.evaluate(el=>{
    let r=el.getBoundingClientRect(), top=Math.max(0,r.top), bottom=Math.min(innerHeight,r.bottom);
    let left=Math.max(0,r.left), right=Math.min(innerWidth,r.right);
    for(let p=el.parentElement;p;p=p.parentElement){
      const box=p.getBoundingClientRect(), style=getComputedStyle(p);
      if(style.overflowY!=='visible'){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);}
      if(style.overflowX!=='visible'){left=Math.max(left,box.left);right=Math.min(right,box.right);}
    }
    return {width:right-left,height:bottom-top};
  });
  assert.ok(visible.width>=140 && visible.height>=70,lab+' legend objects have a visible diagram: '+JSON.stringify(visible));
}

async function checkFirstVisit(page,id,level,tap,hasTouch) {
  const stage=k=>page.locator('[data-five-orientation="'+k+'"]');
  const act=k=>page.locator('[data-five-act="'+k+'"]');
  const choice=i=>page.locator('[data-five-orientation-choice="'+i+'"]');
  const reading=page.locator('[data-five-reading]');
  const key=id+'/'+(level-1)+'/practice';
  const goByKeyboard=async control=>{
    await page.locator('[data-five-orientation] [data-five-focus]').focus();
    for(let i=0;i<10 && !(await control.evaluate(el=>el===document.activeElement));i++) await page.keyboard.press('Tab');
    assert.ok(await control.evaluate(el=>el===document.activeElement),'control is reachable by tabbing from the reading heading');
    await page.keyboard.press('Enter');
  };
  await stage('mission').waitFor();
  let quiet=await page.evaluate(()=>window.lessonAudioStarts);
  const mission=stage('mission'), goal=page.locator('[data-five-orientation-goal]');
  assert.match(await page.locator('[data-five-orientation-question]').innerText(),/\?/);
  assert.match(await goal.innerText(),firstVisits[id].goal);
  assert.match(await mission.innerText(),/קפלר.*מדריך/, 'guide identifies himself in readable text');
  assert.doesNotMatch(await mission.innerText(),/\bx\s*=|\d+x\b|\b\d+\s*=\s*\d+\b/,'concrete goal before algebra');
  assert.equal(await page.locator('.fl-lesson-equation:visible, [data-five-example-step], [data-five-knob], [data-five-option]').count(),0);
  await expectReadable(page,'.fl-orient-card, .fl-orientation figcaption');
  await reachable(act('orientation-next'));
  if (level===3) {
    await tap(act('orientation-worked')); // Express route for a returning learner.
    return;
  }
  const model=firstVisits[id];
  await expectDrawing(page,id,model.before);
  if (id==='graph') {
    await tap(act('begin'));
    await page.locator('[data-five-stage=model] [data-five-knob=x]').waitFor();
    await page.reload();await page.locator('[data-five-stage=model] [data-five-knob=x]').waitFor();
    quiet=await page.evaluate(()=>window.lessonAudioStarts);
    assert.equal(await page.locator('[data-five-orientation]').count(),0,'skipping stays skipped on reload');
    await tap(act('review-example'));
    await tap(act('orientation-open'));await mission.waitFor();
  }
  if (hasTouch) await tap(act('orientation-next'));else await goByKeyboard(act('orientation-next'));
  const legend=stage('legend');
  await legend.waitFor();
  const keyNames=legend.locator('.fl-orient-key dt');
  const meanings=legend.locator('.fl-orient-key dd');
  assert.ok(await keyNames.count()>=2 && await keyNames.count()===await meanings.count(),'pictured objects each have a named explanation');
  const objects=legend.locator('[data-five-orientation-object]');
  assert.equal(await objects.count(),await keyNames.count());
  const definitions=[];
  for(let i=0;i<await objects.count();i++){
    await tap(objects.nth(i));
    assert.equal(await objects.nth(i).getAttribute('aria-pressed'),'true');
    const description=legend.locator('dd:visible');
    assert.equal(await description.count(),1);
    definitions.push(await description.innerText());
    await expectPictured(page,id+' item '+i);
    if (id==='balance') assert.equal(await page.locator('[data-five-canvas]').getAttribute('data-balance-highlight'),
      ['box','weight','beam'][i],'picture points to the selected part');
    await expectReadable(page,'.fl-orient-card, .fl-orientation figcaption');
  }
  const dictionary=[...(await keyNames.allInnerTexts()),...definitions].join(' ');
  for(const object of model.objects) assert.match(dictionary,object,id+' explains a visible part');
  if (id==='balance') {
    await page.reload();await legend.waitFor();
    assert.equal(await objects.last().getAttribute('aria-pressed'),'true','last inspected object survives reload');
    quiet=await page.evaluate(()=>window.lessonAudioStarts);
  }
  await expectReadable(page,'.fl-orient-card, .fl-orientation figcaption');
  await tap(act('orientation-next'));
  await stage('try').waitFor();
  if (id==='balance') {
    await page.reload();await stage('try').waitFor();
    quiet=await page.evaluate(()=>window.lessonAudioStarts);
    await expectDrawing(page,id,model.before);
  }
  if (hasTouch && id==='balance') await checkBothOrientations(page,async()=>{
    await expectReadable(page,'.fl-orient-card, .fl-orientation figcaption');
    await reachable(choice(0));await reachable(choice(1));await expectDrawing(page,id,model.before);
  });
  await reachable(choice(0));await reachable(choice(1));
  let firstResponse;
  for(const index of [1-model.correct,model.correct]){
    const guess=choice(index);
    await guess.waitFor();
    if (hasTouch) await tap(guess);else await goByKeyboard(guess);
    await stage('feedback').waitFor();
    assert.match(await page.locator('#fl-orient-title').innerText(),index===model.correct?/התחזית שלך התאימה/:/התחזית לא התאימה/);
    await expectDrawing(page,id,model.after);
    const response=await page.locator('[data-five-orientation-response]').innerText();
    assert.ok(response.length>20 && (await reading.innerText()).length>4,'prediction gets a visible explanation and resulting observation');
    assert.doesNotMatch(response,/טעית|נכשלת|הפסדת/);
    if(firstResponse)assert.notEqual(response,firstResponse,'feedback explains the selected prediction');
    firstResponse=response;
    const attempt=(await readOwnDraft(page,key)).attempts[0];
    assert.deepEqual(attempt,{complete:false,hint:false,mistakes:0},'no prediction is graded or assisted');
    await expectReadable(page,'.fl-orient-card, .fl-orientation figcaption');
    if(index!==model.correct){
      await tap(act('orientation-retry'));await stage('try').waitFor();
      await expectDrawing(page,id,model.before);
    }
  }
  assert.equal(await page.evaluate(()=>window.lessonAudioStarts),quiet,'the whole experiment works in silence');
  if(id==='balance')await listenTo(page,tap,'five-first-balance-1-a');
  await tap(act('orientation-worked'));
  if(id==='balance'&&level===1){
    const scale=page.locator('.fl-small .fl-scale');
    await scale.waitFor();
    assert.ok(!(await scale.textContent()).includes('x ='));
    await tap(act('small-next'));
    await tap(act('small-wrong'));
    assert.match(await page.locator('.fl-small p').innerText(),/ריקה/);
    await tap(act('small-next'));
    await tap(act('small-next'));
    assert.match(await page.locator('.fl-small p').innerText(),/אִיקְס/);
    await tap(act('small-leave'));
  }
}

// Checkpoints from the last release have no orientation key. A change to
// first-time teaching must not restart a child's solved questions or worked example.
async function legacyCheckpoints(page,base) {
  const key='balance/0/practice';
  for (const phase of ['intro','value']) {
    await page.goto(base+'#five');
    await page.locator('[data-fr-screen=map]').waitFor();
    const record=await page.evaluate(async phase=>{
      const progress=await import('./five-progress.js');
      const attemptId=progress.newFiveAttempt();
      const attempts=[
        {complete:phase==='value',mistakes:0,hint:false},
        {complete:false,mistakes:phase==='value'?1:0,hint:false},
        {complete:false,mistakes:0,hint:false},
      ];
      const draft={schema:1,gameId:'balance',level:0,mode:'practice',seeds:[476,1477,2478],
        index:phase==='value'?1:0,phase,settings:{mass:4},attempts,variant:'default',views:{},
        exampleStep:2,reviewing:false,answer:phase==='value'?'6':'',samples:{draws:0,wins:0}};
      await progress.saveFiveDraft('balance',0,'practice',attemptId,draft);
      return {...draft,attemptId};
    },phase);
    await page.goto(base+'#five/balance/play/1');
    const lesson=phase==='intro'?'[data-five-example-step="2"]':'[data-five-stage=value] input[data-five-answer]';
    await page.locator(lesson).waitFor();
    await page.reload();await page.locator(lesson).waitFor();
    assert.equal(await page.locator('[data-five-orientation]').count(),0,'previously saved work opens at its original checkpoint');
    if (phase==='intro') await expectDrawing(page,'balance',[['x','x','x'], ['9','9','9'], 3]);
    else assert.equal(await page.locator(lesson).inputValue(),'6','typed answer survives release migration');
    const help=page.locator('.fl-head [data-five-guide]');
    await reachable(help);await help.click();
    await page.locator('[data-five-orientation=mission]').waitFor();
    const back=phase==='intro'?'orientation-worked':'orientation-return';
    await page.locator('[data-five-act="'+back+'"]').click();
    await page.locator(lesson).waitFor();
    if(phase==='value')assert.equal(await page.locator(lesson).inputValue(),'6');
    const saved=await readOwnDraft(page,key);
    for(const field of ['attemptId','index','phase','settings','attempts','seeds','answer','exampleStep'])
      assert.deepEqual(saved[field],record[field],'restores original '+field);
  }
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
    for (const {id,seed,firstSeed=seed,level=1,frames,independent} of [...lessons,compoundBalance]) {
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
      await checkFirstVisit(page,id,level,tap,profile.hasTouch);
      await frame(0).waitFor();
      await page.evaluate(()=>{delete crypto.getRandomValues;});
      assert.equal(Number(await frame(0).getAttribute('data-five-example-count')),frames.length,id);
      const key=id+'/'+(level-1)+'/practice';
      if (id==='balance' && level===1) {
        assert.match(await page.locator('#fl-step-instruction').innerText(), /כמה שוקלת קופסה|מסה של קופסה אחת/);
        assert.doesNotMatch(await page.locator('.fl-lesson').innerText(), /x\s*=\s*2/, 'solution is not revealed before working');
        assert.match(await act('demo').innerText(),/2.*מכל כף/);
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
            await checkBothOrientations(page,async()=>{
              await expectReadable(page);await reachable(act('demo-replay'));await expectDrawing(page,id,expected);
            });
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
      assert.equal(draft.seeds[0],firstSeed,'fixture exercised chosen normal generated task');
      assert.deepEqual(draft.attempts[0],{hint:false,mistakes:0,complete:false});
      if (id==='balance' && level===1) {
        const mass=page.locator('[data-five-knob=mass]');
        assert.equal(await mass.inputValue(),'1','independent problem starts with its own hypothesis');
        await mass.press('ArrowRight');await mass.press('ArrowRight');
        await tap(act('review-example'));
        await frame(0).waitFor();await tap(act('demo'));await tap(act('begin'));
        assert.equal(await mass.inputValue(),'3','return from example restores my unsolved experiment');
        for(let i=3;i<4;i++)await mass.press('ArrowRight');
        await tap(act('check'));
        const equation=page.getByRole('button',{name:'x + 3 = 7',exact:true});
        assert.equal(await equation.getAttribute('aria-description'),'איקס ועוד 3 שווה 7');
        await tap(equation);
        await page.locator('.fl-scale').waitFor();
        await tap(act('glossary'));
        assert.match(await page.locator('.fl-term').innerText(),/אגף/);
        await tap(act('close-help'));
        await tap(act('small'));await tap(act('small-next'));await tap(act('small-leave'));
        await page.locator('[data-five-stage=operation]').waitFor();
        await tap(page.getByRole('button',{name:'להחסיר 3 משני האגפים',exact:true}));
        const answer=page.locator('[data-five-answer]');
        assert.equal(await answer.inputValue(),'');
        await answer.fill('4');
        await tap(act('answer'));
        await page.locator('[data-five-stage=proof]').waitFor();
        assert.match(await page.locator('.fl-expression').innerText(),/1 × 4 \+ 3 = 7/);
        assert.deepEqual((await readOwnDraft(page,key)).attempts[0],{hint:false,mistakes:0,complete:true});
      }
    }
    await legacyCheckpoints(page,base);
    // A direct external link has no previous map visit, stored practice or
    // in-memory lesson state. It should introduce the same guide and tools.
    const cold=await newSignedInPage(browser,base,{...profile,locale:'he-IL',reducedMotion:'reduce'});
    try {
      await cold.goto(base+'#five/linear/play/1');
      const intro=cold.locator('[data-five-orientation=mission]');
      await intro.waitFor();
      assert.match(await intro.innerText(),/אופניים|לרכוב/);
      assert.equal(await cold.locator('[data-five-example-step]').count(),0);
      await cold.getByRole('button',{name:'הכירי את הכלים'}).click();
      assert.ok(await cold.locator('[data-five-orientation=legend] dt').count()>=2);
    } finally {await cold.close();}
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
