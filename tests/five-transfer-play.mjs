import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { transferProblems } from '../math-transfer-lines.js';

export async function checkFiveTransfer(browser, base, options = {}) {
  const page = await newSignedInPage(browser, base, {viewport:{width:320,height:480},reducedMotion:'reduce',...options});
  try {
    const room = page.locator('.ft-page');
    const key = 'astromatika.five.v1';
    const click = (id) => room.locator('[data-ft="'+id+'"]').click();
    const stage = value => page.locator('[data-ft-phase="'+value+'"]').waitFor();
    async function fits() {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const problem = await room.evaluate(root => {
        for(const el of root.querySelectorAll('button,input,h1,.ft-feedback,.ft-prompt,.ft-equation')) {
          const rect=el.getBoundingClientRect(); if(!rect.width || !rect.height) continue;
          const height = Math.min(innerHeight,window.visualViewport?.height ?? innerHeight);
          if(rect.top<0 || rect.bottom>height+1 || rect.left < -1 || rect.right>innerWidth+1) return el.textContent || el.className;
          const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
          if(!el.contains(hit)) return (el.textContent || el.className)+' became hidden by '+hit?.className;
        }
        return null;
      });
      assert.equal(problem,null);
    }
    await page.goto(base+'#five/linear/transfer/1'); await stage('brief'); await fits();
    const p=transferProblems.find(p => p.id==='five-transfer-linear-1-1');
    assert.equal(await room.locator('.ft-question').innerText(),'כמה ספרים קנתה?');
    assert.equal(await room.locator('.ft-prompt').innerText(),p.story);
    assert.deepEqual(await room.locator('.ft-report dt').allTextContents(), ['מה ידוע?','מה מבררות?']);
    assert.doesNotMatch(await room.innerText(),/[x=]/);
    await click('inspect'); await stage('instrument'); await fits();
    const dial=room.locator('#ft-dial');
    await dial.focus(); await dial.press('End');
    assert.match(await room.locator('.ft-readings').innerText(),/42/);
    await click('uninspect'); await stage('brief');
    await page.reload(); await stage('brief'); await click('inspect');
    assert.equal(await dial.inputValue(),'9');
    await click('uninspect');
    await click('models'); await stage('equation');
    assert.match(await room.locator('.ft-unknown').innerText(),/מספר הספרים שנעמה קנתה/);
    await click('brief'); await stage('brief');
    await click('resume'); await stage('equation');
    const choices=room.locator('[data-ft=pick]');
    const retry = choices.nth((p.correct+1)%3);
    await retry.click();
    assert.equal(await retry.getAttribute('aria-describedby'),'ft-feedback');
    assert.equal(await room.locator('h1').innerText(),'המשוואה לא מתאימה לסיפור');
    assert.match(await room.locator('.ft-feedback').innerText(),/6 שקלים פעם אחת.*4 שקלים.*נסי משוואה אחרת/);
    for (const viewport of [{width:568,height:320},{width:320,height:480}]) {
      await page.setViewportSize(viewport); await fits();
    }
    await choices.nth(p.correct).click(); await stage('answer'); await fits();
    assert.match(await room.locator('.ft-match').innerText(),/המשוואה מתאימה/);
    assert.match(await room.locator('.ft-feedback').innerText(),/דמי הכניסה/);
    await page.reload(); await stage('answer');
    await room.locator('input').fill('12');
    await page.reload(); await stage('answer');
    assert.equal(await room.locator('input').inputValue(),'12');
    await click('brief'); await stage('brief'); await fits();
    await click('resume'); await stage('answer');
    assert.equal(await room.locator('input').inputValue(),'12');
    assert.equal(await room.locator('h1').innerText(),p.question);
    await room.locator('input').fill('26'); await room.locator('form button').click();
    await fits();
    assert.match(await room.locator('.ft-feedback').innerText(),/^המספר לא מתאים\..*110.*26.*נסי/);
    await room.locator('input').focus();
    for (const height of [240,150]) {
      await page.evaluate(height => {
        Object.defineProperty(visualViewport,'height',{configurable:true,get:() => height});
        visualViewport.dispatchEvent(new Event('resize'));
      },height);
      await room.locator('[data-ft=dismiss]').waitFor();
      await fits();
      assert.equal(await room.locator('input').inputValue(),'26');
      assert.match(await room.locator('.ft-feedback').innerText(),/^המספר לא מתאים\./);
    }
    await click('dismiss');
    await page.evaluate(() => { delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize')); });
    assert.equal(await room.locator('input').inputValue(),'26');
    await fits();
    await room.locator('input').fill(String(p.answer)); await room.locator('form button').click();
    await stage('done'); await fits(); assert.match(await room.innerText(),/נוספו 2 כוכבים/);
    assert.match(await room.locator('h1').innerText(),/נכון/);
    assert.equal(await room.locator('.ft-prompt').innerText(),p.why);
    assert.match(await room.locator('.ft-equation').innerText(),/6.*4.*5.*26/);
    const state = await page.evaluate(k=>window.AstroAccounts.load(k),key);
    assert.deepEqual(state.transfers,['linear/0/0']);
    assert.deepEqual(state.completed || {},{});
    await click('next'); await stage('brief');
    await fits(); assert.equal(await room.getAttribute('data-transfer-id'),'five-transfer-linear-1-2');
    await click('next'); await click('models'); await choices.nth(p.correct).click();
    await room.locator('input').fill('5'); await room.locator('form button').click(); await stage('done');
    assert.match(await room.innerText(),/ההישג כבר ביומן/);
    await click('exit'); await page.waitForURL(url=>url.hash==='#five/linear');
  } finally { await page.close(); }
}
