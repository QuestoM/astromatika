import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { transferProblems } from '../math-transfer-lines.js';
import { algebraHint, equationFeedback, shownEquation } from '../five-story-hints.js';

export async function checkFiveTransfer(browser, base, options = {}) {
  const page = await newSignedInPage(browser, base, {viewport:{width:320,height:480},reducedMotion:'reduce',...options});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const room = page.locator('.ft-page');
    const key = 'astromatika.five.v1';
    const click = (id) => room.locator('[data-ft="'+id+'"]').click();
    const stage = value => page.locator('[data-ft-phase="'+value+'"]').waitFor();
    const answer = room.locator('#ft-answer'), check = room.locator('form [type=submit]');
    const note = room.locator('.fl-note'), dial = room.locator('#ft-dial');
    async function fits() {
      const inspect = () => room.evaluate(async root => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const height = Math.min(innerHeight,window.visualViewport?.height ?? innerHeight);
        for(const el of root.querySelectorAll('button,a,input,h1,h2,canvas,.fl-note,.fl-foot,.ft-prompt,.ft-question,.ft-equation')) {
          const rect=el.getBoundingClientRect(); if(!rect.width || !rect.height) continue;
          if(rect.top<0 || rect.bottom>height+1 || rect.left < -1 || rect.right>innerWidth+1) return (el.textContent || el.className)+' leaves the screen';
          const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
          if(!el.contains(hit)) return (el.textContent || el.className)+' became hidden by '+hit?.className;
        }
        const scroller = document.scrollingElement;
        return scroller.scrollHeight>innerHeight+1 || scroller.scrollWidth>innerWidth+1 ? 'the page scrolls' : null;
      });
      // After a rotation the visual viewport can lag behind the layout for some frames.
      const deadline = Date.now()+1000;
      let problem;
      do problem = await inspect(); while (problem && Date.now()<deadline);
      assert.equal(problem,null,'at '+page.viewportSize().width+'x'+page.viewportSize().height);
    }
    // The picture belongs to every step, so she never has to open it.
    async function picture() {
      const box = await room.locator('.fl-glass canvas').boundingBox();
      assert.ok(box.width>=150 && box.height>=60,'the picture is '+Math.round(box.width)+' by '+Math.round(box.height));
    }
    await page.goto(base+'#five/linear/transfer/1'); await stage('brief'); await fits(); await picture();
    const p=transferProblems.find(p => p.id==='five-transfer-linear-1-1');
    assert.equal(await room.locator('.ft-question').innerText(),'כמה ספרים קנתה?');
    assert.equal(await room.locator('.ft-prompt').innerText(),p.story);
    assert.deepEqual(await room.locator('.ft-report dt').allTextContents(), ['מה ידוע?','מה מבררות?']);
    assert.doesNotMatch(await room.innerText(),/[x=]/);
    await dial.focus(); await dial.press('End');
    assert.match(await room.locator('.ft-readings').innerText(),/42/);
    await room.locator('.fl-nudge').first().click();
    assert.equal(await dial.inputValue(),'8');
    await click('tip');
    assert.equal(await note.getAttribute('data-kind'),'tip'); await fits();
    await click('tip'); assert.equal(await note.count(),0);
    await dial.press('End');
    await page.reload(); await stage('brief');
    assert.equal(await dial.inputValue(),'9');

    await click('models'); await stage('equation'); await fits(); await picture();
    assert.match(await room.locator('.ft-unknown').textContent(),/מספר הספרים שנעמה קנתה/);
    await click('brief'); await stage('brief');
    await click('resume'); await stage('equation');
    const choices=room.locator('[data-ft=pick]');
    // Each wrong equation tells a story of its own, and the feedback says which.
    const right = shownEquation(p.options[p.correct]), reasons = [];
    for (const i of [(p.correct+1)%3,(p.correct+2)%3]) {
      await choices.nth(i).click();
      assert.equal(await note.locator('h3').innerText(),'המשוואה לא מתאימה לסיפור');
      const reason = await note.locator('p').innerText();
      assert.equal(reason,equationFeedback(p,i).replace(/[\u2066-\u2069]/g,''));
      assert.ok(!reason.includes(right),'the feedback leaves the choice to her');
      assert.equal(await choices.nth(i).isDisabled(),true);
      assert.equal(await room.evaluate(root => root.contains(document.activeElement) && document.activeElement.id),'fl-note-title');
      reasons.push(reason);
      await fits(); await picture();
    }
    assert.notEqual(reasons[0],reasons[1]);
    const chosen = options.viewport || {width:320,height:480};
    for (const viewport of [{width:568,height:320},{width:320,height:480},{width:844,height:390},chosen]) {
      await page.setViewportSize(viewport); await fits(); await picture();
    }
    await choices.nth(p.correct).click(); await stage('answer'); await fits(); await picture();
    assert.match(await room.locator('.fl-verdict').textContent(),/המשוואה מתאימה.*דמי הכניסה/);
    assert.equal(await room.locator('.ft-equation').innerText(),right);
    await page.reload(); await stage('answer');
    await answer.fill('12');
    await page.reload(); await stage('answer');
    assert.equal(await answer.inputValue(),'12');
    await click('brief'); await stage('brief'); await fits();
    await click('resume'); await stage('answer');
    assert.equal(await answer.inputValue(),'12');
    assert.equal(await room.locator('h2').innerText(),p.question);
    await answer.fill('26'); await check.click();
    await fits(); await picture();
    assert.match(await note.locator('h3').innerText(),/^x = 26 לא מתאים$/);
    assert.match(await note.locator('p').innerText(),/110.*26/);
    await answer.focus();
    for (const height of [240,150]) {
      await page.evaluate(height => {
        Object.defineProperty(visualViewport,'height',{configurable:true,get:() => height});
        visualViewport.dispatchEvent(new Event('resize'));
      },height);
      await room.locator('[data-ft=dismiss]').waitFor();
      await fits();
      assert.equal(await answer.inputValue(),'26');
      for (const part of [answer,check,room.locator('.ft-equation')]) assert.equal(await part.isVisible(),true);
    }
    await click('dismiss');
    await page.evaluate(() => { delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize')); });
    assert.equal(await answer.inputValue(),'26');
    await fits();
    // A hint takes the place of the old answer's feedback. The step stays on screen.
    await click('tip');
    assert.equal(await note.getAttribute('data-kind'),'tip');
    assert.doesNotMatch(await note.innerText(),/לא מתאים/);
    assert.equal(await note.locator('.fl-line').innerText(),shownEquation(algebraHint(p)[1]));
    assert.equal(await answer.isVisible(),true); await fits();
    // Where the dial measures x, the picture moves to the number she tried.
    await answer.fill('7'); await check.click();
    assert.match(await note.locator('p').innerText(),/34.*26/);
    assert.match(await room.locator('.ft-readings').innerText(),/34/);
    // No number at all is a reminder, and it is not a mistake.
    await answer.fill(''); await check.click();
    assert.equal(await note.getAttribute('data-kind'),'notice');
    assert.equal(await room.locator('[data-five-verdict=retry]').count(),0);
    await answer.fill(String(p.answer)); await check.click();
    await stage('done'); await fits(); await picture();
    assert.match(await room.innerText(),/נוספו 2 כוכבים/);
    assert.match(await room.locator('h2').innerText(),/מתאים לסיפור/);
    assert.equal(await room.locator('.ft-prompt').innerText(),p.why);
    assert.equal(await room.locator('.ft-equation').innerText(),'6 + 4×5 = 26');
    assert.match(await room.locator('.ft-readings').innerText(),/שווים/,'the picture shows the solved story');
    const state = await page.evaluate(k=>window.AstroAccounts.load(k),key);
    assert.deepEqual(state.transfers,['linear/0/0']);
    assert.deepEqual(state.completed || {},{});
    await click('next'); await stage('brief');
    await fits(); assert.equal(await room.getAttribute('data-transfer-id'),'five-transfer-linear-1-2');
    // With reduced motion the ride moves one lap at a time, when she asks.
    await click('run'); assert.equal(await dial.inputValue(),'2');
    await click('next'); await click('models'); await choices.nth(p.correct).click();
    await answer.fill('5'); await check.click(); await stage('done');
    assert.match(await room.innerText(),/ההישג כבר ביומן/);

    // After both stories the main button leads on to the practice.
    await click('next'); await stage('brief'); await click('models');
    const second=transferProblems.find(p => p.id==='five-transfer-linear-1-2');
    await choices.nth(second.correct).click(); await stage('answer');
    await answer.fill(String(second.answer)); await answer.press('Enter'); await stage('done'); await fits();
    const onward = room.locator('.fl-foot .fl-primary');
    assert.equal(await onward.getAttribute('href'),'#five/linear/play/1');
    assert.match(await onward.innerText(),/^לשלב 1 · /);
    await room.locator('.fl-foot [data-ft=exit]').click(); await page.waitForURL(url=>url.hash==='#five/linear');
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
}
