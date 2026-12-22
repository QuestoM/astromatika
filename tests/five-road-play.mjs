import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';
import { initialSettings, makeFiveProblem, readFive } from '../five-model.js';
import { choiceFeedback, modelFeedback, valueFeedback } from '../five-feedback.js';
import { fiveAlgebra } from '../five-algebra.js';

const mathKey = 'astromatika.progress.v1';

export async function checkFiveRoad(browser, base, profile = {}) {
  const page = await newSignedInPage(browser, base, {viewport:{width:1280,height:800}, ...profile, reducedMotion:'reduce', locale:'he-IL'});
  page.setDefaultTimeout(12_000);
  await page.bringToFront();
  const errors=[];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  const stage = phase => page.locator('[data-five-stage="' + phase + '"]').waitFor();
  const activate = control => profile.hasTouch ? control.tap() : control.click();
  const act = name => activate(page.locator('[data-five-act="' + name + '"]'));
  const summary = () => page.evaluate(async () => (await import('./five-progress.js')).readFive());
  // Every screen of the road offers one next step, in the brass of the whole academy.
  async function oneNextStep(where) {
    const steps = await page.locator('[data-fr-screen] :is(a,button), .fl-lab :is(a,button)').evaluateAll(controls => controls
      .filter(control => control.getClientRects().length && getComputedStyle(control).backgroundColor==='rgb(239, 191, 112)')
      .map(control => control.innerText.trim()));
    assert.equal(steps.length,1,where+' offers '+JSON.stringify(steps));
  }
  async function waitForDraft(key, phase, index) {
    await page.waitForFunction(async ({key,phase,index}) => {
      const d=(await import('./five-progress.js')).readFive().drafts[key];
      return d?.phase===phase && d.index===index;
    }, {key,phase,index});
    return (await summary()).drafts[key];
  }
  async function checkAnswerKeyboard(algebra) {
    const original=page.viewportSize();
    await page.setViewportSize({width:Math.max(original.width,original.height),height:Math.min(original.width,original.height)});
    const answer=page.locator('[data-five-answer]');
    await answer.focus();
    for(const height of [240,150]) {
      await page.evaluate(async height=>{
        Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>height});
        visualViewport.dispatchEvent(new Event('resize'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      },height);
      const compact=page.locator('[data-five-keyboard]');
      await compact.waitFor();
      assert.equal(await compact.locator('.fl-expression').textContent(),algebra.reduced);
      for(const selector of ['.fl-expression','[data-five-answer]','[data-five-act="answer"]','[data-five-act="dismiss-keyboard"]']) {
        const reachable=await compact.locator(selector).evaluate(node=>{
          const r=node.getBoundingClientRect(), v=visualViewport;
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return r.width>0 && r.height>0 && r.left>=v.offsetLeft-1 && r.right<=v.offsetLeft+v.width+1 &&
            r.top>=v.offsetTop-1 && r.bottom<=v.offsetTop+v.height+1 && node.contains(hit);
        });
        assert.ok(reachable,selector+' must fit above the keyboard at '+height+'px');
      }
    }
    await act('dismiss-keyboard');
    await page.evaluate(()=>{
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    assert.equal(await answer.inputValue(),String(algebra.target));
    assert.equal(await answer.evaluate(field=>document.activeElement===field),false);
    await page.setViewportSize(original);
  }
  async function solveModel(mode, level, index, reload) {
    const key='balance/'+level+'/'+mode;
    await stage('model');
    const d=await waitForDraft(key,'model',index);
    const model=makeFiveProblem('balance',level,d.seeds[index]), algebra=fiveAlgebra(model);
    const retry=mode==='practice' && index===0;
    // The answer to a miss names what this very attempt says. The question, the
    // picture and the controls all stay in reach, with nothing to close first.
    async function checkRetry(explanation, question, control, ruledOut=[]) {
      const title=page.locator('[data-five-verdict="retry"]');
      await title.waitFor();
      assert.ok(await title.evaluate(el=>el===document.activeElement),'the answer is announced');
      assert.equal(await page.locator('.fl-note p').textContent(),explanation);
      assert.deepEqual((await page.locator('[data-tried]').allTextContents()).sort(),[...ruledOut].sort());
      for(const option of await page.locator('[data-tried]').all()) assert.equal(await option.isDisabled(),true);
      for(const selector of [question,'.fl-note p','[data-five-canvas], .fl-visual .fl-scale',control]) {
        const usable=await page.locator(selector).first().evaluate(el=>{
          const r=el.getBoundingClientRect();
          return r.height>0 && r.top>=-1 && r.bottom<=innerHeight+1 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
        assert.equal(usable,true,selector+' stays usable beside the answer');
      }
    }
    if(retry){
      await act('check');
      await checkRetry(modelFeedback(model,readFive(model,initialSettings(model))),'.fl-prompt','[data-five-act="check"]');
    }
    for (const ctrl of model.controls) {
      const slider=page.locator('[data-five-knob="'+ctrl.key+'"]');
      const target=model.solution[ctrl.key];
      const fromEnd=ctrl.max-target < target-ctrl.min;
      await slider.press(fromEnd?'End':'Home');
      const steps=fromEnd?ctrl.max-target:target-ctrl.min;
      for (let i=0;i<steps;i++) await slider.press(fromEnd?'ArrowLeft':'ArrowRight');
      assert.equal(await slider.inputValue(),String(target));
    }
    await act('check'); await stage('equation');
    assert.match(await page.locator('[data-five-verdict=correct]').innerText(),/הדגם נכון/);
    if (reload) {
      await waitForDraft(key,'equation',index);
      await page.goto(base+'#five');
      await activate(page.locator('a[href="#five/resume"]'));
      await stage('equation');
      assert.equal((await waitForDraft(key,'equation',index)).attemptId,d.attemptId);
    }
    if(retry){
      await activate(page.getByRole('button',{name:algebra.equations[1],exact:true}));
      await checkRetry(choiceFeedback(model,algebra,'equation',1),'.fl-ask h2','[data-five-option]:not([data-tried])',[algebra.equations[1]]);
    }
    await activate(page.getByRole('button',{name:algebra.equations[0],exact:true}));
    await stage('operation');
    assert.match(await page.locator('[data-five-verdict=correct]').innerText(),/המשוואה נכונה/);
    if(retry){
      await activate(page.getByRole('button',{name:algebra.actions[1],exact:true}));
      await checkRetry(choiceFeedback(model,algebra,'operation',1),'.fl-ask h2','[data-five-option]:not([data-tried])',[algebra.actions[1]]);
    }
    await activate(page.getByRole('button',{name:algebra.actions[0],exact:true}));
    await stage('value');
    if(retry){
      await page.locator('[data-five-answer]').fill('0');
      await act('answer');
      assert.match(await page.locator('.fl-note p').innerText(),/באגף השמאלי.*בימני/);
      assert.match(await page.locator('[data-five-verdict="retry"]').innerText(),/^x = 0 לא מתאים$/);
      assert.equal(await page.locator('[data-five-answer]').getAttribute('aria-invalid'),'true');
      await checkRetry(valueFeedback(model,algebra,0),'.fl-ask h2','[data-five-answer]');
    }
    await page.locator('[data-five-answer]').fill(String(algebra.target));
    if(profile.hasTouch && mode==='placement' && index===0) await checkAnswerKeyboard(algebra);
    await act('answer');
    await stage('proof');
    assert.equal(await page.locator('[data-five-verdict=correct]').innerText(),'התשובה נכונה');
    await act('next');
  }
  try {
    await page.goto(base+'#games/math');
    await page.locator('.st-grid').waitFor();
    const libraryEntry=page.locator('.st-grid a[data-track="five"]');
    assert.equal(await libraryEntry.count(),1);
    for(let pageNumber=0;pageNumber<8 && !(await libraryEntry.isVisible());pageNumber++)
      await activate(page.locator('.st-pager [data-turn="1"]'));
    await activate(libraryEntry);
    await page.locator('[data-fr-screen="map"]').waitFor();
    await page.goto(base+'math.html');
    await page.evaluate(key=>AstroAccounts.save(key,{completed:{'0-0':true,'1-0-field':true},xp:100,missions:2}),mathKey);
    await page.reload();
    const old=await page.evaluate(key=>AstroAccounts.load(key),mathKey);
    await activate(page.locator('[data-world="0"]'));
    assert.ok(await page.locator('dialog[open] input[value="classic"]').isChecked());
    await activate(page.locator('dialog[open] .ap-close'));
    await activate(page.locator('a.five-road-entry'));
    await page.locator('[data-fr-screen="map"]').waitFor();
    const play = page.locator('[data-fr-play]');
    assert.equal(await play.getAttribute('href'),'#five/linear/play/1','a first visit launches a real first chapter');
    await oneNextStep('the map on a first visit');
    assert.equal(await page.locator('[data-fr-game]').count(),3,'show three routes at a time on every size');
    const seen = await page.locator('[data-fr-game]').evaluateAll(nodes => nodes.map(n=>n.dataset.frGame));
    const pager=page.locator('[data-fr-page]');
    if(await pager.count()) {
      await activate(pager);
      seen.push(...await page.locator('[data-fr-game]').evaluateAll(nodes=>nodes.map(n=>n.dataset.frGame)));
      await activate(pager);
    }
    assert.deepEqual(seen,fiveGames.map(g=>g.id));
    await activate(page.locator('[data-fr-game="balance"]'));
    await page.locator('[data-fr-screen="levels"]').waitFor();
    assert.equal(await page.locator('[data-fr-level][data-open="true"]').count(),1);
    assert.equal(await page.locator('[data-fr-recommended]').getAttribute('data-fr-level'),'1');
    await oneNextStep('the levels on a first visit');
    const advanced=page.locator('[data-fr-level="3"]');
    assert.match(await advanced.innerText(),/משוואה/);
    await activate(advanced);
    await page.locator('[data-fr-screen="jump"]').waitFor();
    assert.equal(Object.keys((await summary()).drafts).length,0,'reading a gate does not start an assessment');
    await oneNextStep('the leap to a locked level');
    await activate(page.locator('a[href="#five/balance/placement/3"]'));
    for(let i=0;i<3;i++) await solveModel('placement',1,i,i===1);
    await stage('summary');
    assert.match(await page.locator('.fl-foot .fl-primary').innerText(),/^לשלב 3 · /,'the open level is the next step');
    await oneNextStep('the summary of a leap');
    await activate(page.getByRole('button',{name:'למפת השלבים',exact:true}));
    await page.locator('[data-fr-screen="levels"]').waitFor();
    assert.deepEqual((await summary()).placement,{balance:2});
    assert.deepEqual((await summary()).completed,{});
    assert.equal(await page.locator('[data-fr-level][data-open="true"]').count(),3);
    await activate(page.locator('[data-fr-level="2"]'));
    await page.locator('[data-five-example-step="0"]').waitFor();
    assert.equal(await page.locator('[data-five-orientation]').count(),0,'the tier demonstrated in placement opens its worked example directly');
    await act('exit');
    await page.locator('[data-fr-screen="levels"]').waitFor();
    await activate(advanced);
    await page.locator('[data-five-orientation="mission"]').waitFor();
    await act('begin');
    for(let i=0;i<3;i++) await solveModel('practice',2,i,false);
    await stage('summary');
    assert.equal(await page.locator('.fl-foot .fl-primary').getAttribute('href'),'#five/balance/transfer/3','after the last level the stories come next');
    assert.equal(await page.locator('.fl-gallery li').count(),3);
    assert.deepEqual(await page.locator('.fl-gallery li').evaluateAll(items=>items.map(item=>item.dataset.alone)),['false','true','true']);
    await activate(page.getByRole('button',{name:'למפת השלבים',exact:true}));
    await page.locator('[data-fr-screen="levels"]').waitFor();
    assert.deepEqual((await summary()).completed,{balance:[2]});
    assert.match(await advanced.innerText(),/הושלם/);
    await oneNextStep('the levels after a finished level');
    await page.reload();
    await page.locator('[data-fr-screen="levels"]').waitFor();
    assert.equal(await page.locator('[data-fr-level][data-open="true"]').count(),3);
    await activate(advanced);
    await stage('intro');
    await page.locator('[data-five-example-step="0"]').waitFor();
    assert.equal(await page.locator('[data-five-orientation]').count(),0,'a mastered level reopens its worked example directly');
    assert.deepEqual((await summary()).completed,{balance:[2]},'replaying does not duplicate mastery');
    await page.goto(base+'#five/graph/play/3');
    await page.locator('[data-fr-screen="jump"]').waitFor();
    assert.equal((await summary()).placement.graph,undefined,'a jump is local to one instrument');
    await page.goto(base+'#five/graph/free'); await stage('model');
    await page.goto(base+'math.html');
    assert.deepEqual(await page.evaluate(key=>AstroAccounts.load(key),mathKey),old);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
