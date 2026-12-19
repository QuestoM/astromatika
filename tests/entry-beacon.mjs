import assert from 'node:assert/strict';

const readyMessage = 'test: required entry is open';
export async function observeEntryEscapes(page) {
  await page.addInitScript(ready => {
    const state = window.__entryEscapeTest = {closes:0, presses:[]};
    const snapshot = () => {
      const dialog = document.querySelector('.aa-dialog');
      return Boolean(dialog?.open && dialog.matches(':modal') && dialog.contains(document.activeElement) &&
        !AstroAccounts.canPlay() && document.documentElement.dataset.academyAccess==='locked' &&
        !document.querySelector('#content > *, #worlds [data-world], .flight-dialog[open]'));
    };
    state.protected = snapshot;
    window.addEventListener('close',e=>{if(e.target.matches?.('.aa-dialog')) state.closes++;},true);
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape') state.presses.push({closes:state.closes,protected:snapshot(),activated:navigator.userActivation.hasBeenActive});
    },true);
    const observer=new MutationObserver(()=>{
      if (!document.querySelector('.aa-dialog[open]')) return;
      observer.disconnect();
      console.debug(ready);
    });
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  },readyMessage);
}

export async function checkRepeatedEscapes(page, untouched=false) {
  // Playwright's DOM evaluation can set Chromium's userGesture flag. Send only
  // keyboard input during the burst, reading all native snapshots afterwards.
  for (let i=0;i<20;i++) await page.keyboard.press('Escape');
  const result=await page.evaluate(()=>{
    const state=window.__entryEscapeTest;
    return {presses:state.presses.slice(-20),closes:state.closes,protected:state.protected()};
  });
  assert.equal(result.presses.length,20);
  assert.ok(result.protected && result.presses.every(p=>p.protected && p.closes===result.closes),'Escape dismissed or lost focus on the required entrance');
  if(untouched) assert.ok(result.presses.every(p=>!p.activated),'test started with pre-existing browser activation');
}

export async function checkEntryBeacon(browser, base, compact = false) {
  const context = await browser.newContext({viewport:compact ? {width:320,height:480} : {width:1280,height:800},
    isMobile:compact,hasTouch:compact,locale:'he-IL',reducedMotion:compact ? 'reduce' : 'no-preference'});
  await context.addInitScript(()=>{window.__astroLocalAccounts=true;});
  const page = await context.newPage();
  await observeEntryEscapes(page);
  const writes=[],audio=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(path.startsWith('/api/') && !['GET','HEAD'].includes(request.method())) writes.push(path);
    if(path.endsWith('.mp3')) audio.push(path);
  });
  try {
    await Promise.all([page.waitForEvent('console',{predicate:msg=>msg.text()===readyMessage}),page.goto(base+'/math.html?world=1')]);
    await checkRepeatedEscapes(page,true);
    const dialog=page.locator('.aa-dialog[open]'), form=dialog.locator('form[data-kind=login]');
    const name=form.locator('[name=username]'), password=form.locator('[name=password]');
    const offer=dialog.locator('[data-aa=beacon]');
    await offer.waitFor();
    assert.equal(await name.evaluate(el=>getComputedStyle(el).textAlign),'right');
    assert.equal(await name.evaluate(el=>getComputedStyle(el,'::placeholder').textAlign),'right');
    assert.equal(await offer.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}),true);
    await name.fill('נועה');await password.fill('space');await password.press('Space');await password.press('x');
    assert.equal(await password.inputValue(),'space x');
    assert.equal(await dialog.locator('.eb-game').count(),0);
    await password.blur();
    const before = await page.evaluate(()=>[localStorage,sessionStorage].map(store=>Object.entries(store).sort()));
    await offer.click();
    const game=dialog.locator('.eb-game'), pulse=game.locator('[data-eb=pulse]'), steps=game.locator('[data-eb-steps]');
    const phase=state=>game.locator('[data-eb=pulse]').evaluate((el,state)=>el.closest('section').dataset.phase===state,state);
    assert.equal(await steps.isChecked(),compact);
    assert.equal(await pulse.evaluate(el=>el===document.activeElement),true);
    assert.equal(await game.locator('[data-eb=leave]').isVisible(),true);
    assert.equal(await page.evaluate(()=>AstroAccounts.canPlay()),false);
    assert.equal(await page.locator('#worlds [data-world], .flight-dialog[open]').count(),0);
    const signal=async()=>compact ? pulse.tap() : pulse.press('Space');
    await signal();assert.ok(await phase('sweep'),'one press must start exactly one action');
    if (!compact) {
      await signal();assert.ok(await phase('miss'));
      await signal();await game.locator('[data-eb=pause]').click();assert.ok(await phase('paused'));
      const cell=await game.locator('.eb-rail').getAttribute('data-cell');
      await page.waitForTimeout(120);assert.equal(await game.locator('.eb-rail').getAttribute('data-cell'),cell);
      await signal();
      await page.waitForFunction(()=>['3','4'].includes(document.querySelector('.eb-rail')?.dataset.cell));
      await signal();assert.ok(await phase('hit'));
      await steps.check();
      await pulse.focus();
      await signal();
    }
    for(let count=0;count<24 && !await phase('done');count++) await signal();
    assert.ok(await phase('done'));assert.equal(await game.locator('.eb-received').count(),3);
    if(!compact) {
      const messages=new Set([await game.locator('.eb-words').innerText()]);
      for(let mission=1;mission<10;mission++) {
        await signal();
        for(let presses=0;presses<24 && !await phase('done');presses++) await signal();
        assert.ok(await phase('done'));
        assert.equal(await game.locator('.eb-received').count(),3);
        messages.add(await game.locator('.eb-words').innerText());
      }
      assert.equal(messages.size,10);
      assert.ok(await game.locator('.eb-note').innerText().then(text=>text.includes('גז ואבק')));
    }
    await signal();assert.ok(await phase('sweep'));
    if(compact) {
      await page.setViewportSize({width:568,height:320});
      await page.waitForFunction(()=>document.querySelector('.aa-dialog').dataset.tight==='true');
      for (const item of [pulse,steps,game.locator('[data-eb=leave]')]) {
        const hit=await item.evaluate(async el=>{
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const r=el.getBoundingClientRect(),v=visualViewport;
          const cover=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
          return {target:el.dataset.eb||'steps',cover:cover?.outerHTML.slice(0,120),
            top:r.top,bottom:r.bottom,viewportTop:v.offsetTop,viewportHeight:v.height,
            ok:r.width>0 && r.height>0 && r.top>=v.offsetTop-1 && r.bottom<=v.offsetTop+v.height+1 && el.contains(cover)};
        });
        assert.ok(hit.ok,JSON.stringify(hit));
      }
      await game.locator('[data-eb=leave]').tap();
    } else await page.keyboard.press('Escape');
    await form.waitFor();assert.equal(await name.inputValue(),'נועה');assert.equal(await password.inputValue(),'space x');
    assert.equal(await dialog.locator('.eb-game').count(),0);
    await checkRepeatedEscapes(page);
    // A platform dismissal bypassing the cancel event must restore the same form.
    await page.evaluate(()=>new Promise(done=>{
      const el=document.querySelector('.aa-dialog');
      el.addEventListener('close',()=>requestAnimationFrame(done),{once:true});
      el.close();
    }));
    assert.ok(await form.isVisible());
    assert.equal(await password.inputValue(),'space x');
    await checkRepeatedEscapes(page);
    assert.equal(await page.evaluate(()=>AstroAccounts.canPlay()),false);
    assert.deepEqual(await page.evaluate(()=>[localStorage,sessionStorage].map(store=>Object.entries(store).sort())),before);
    assert.deepEqual(writes,[]);
    assert.deepEqual(audio.filter(src=>!/\/account\.[a-f0-9]+\.mp3$/.test(src)),[], 'only the sign-in guide may play before requesting the beacon guide');
    if (!compact) {
      await offer.click();
      const recording=page.waitForResponse(response=>/\/entry-beacon\.[a-f0-9]+\.mp3$/.test(new URL(response.url()).pathname) && response.ok());
      await game.locator('.av-play').click();
      await recording;
      assert.ok(await page.evaluate(()=>document.documentElement.dataset.voiceSpeaker==='roni'));
      await game.locator('[data-eb=leave]').click();
      assert.equal(await page.evaluate(()=>document.documentElement.dataset.voiceSpeaker),'');
    }
    await dialog.locator('[data-aa=recovery]').click();
    await dialog.locator('[data-aa-recovery] a[href="tel:+972522313366"]').waitFor();
  } finally {await context.close();}
}
