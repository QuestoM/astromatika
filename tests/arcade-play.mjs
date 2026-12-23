// Exercise the real handler and secure session cookie on loopback. Only the
// clock and the number of seconds already played before the last round are seeded.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium, webkit} from 'playwright';
import {localAccountSite} from './account-local-fixture.mjs';
import {localTls} from './account-tls-fixture.mjs';

// One lost run shows only one of the explanations. The longest text in any of
// the games stands for all the others.
const sources = await Promise.all(['sky','cat','reef'].map(id=>readFile(new URL('../arcade-'+id+'.js',import.meta.url),'utf8')));
const [longestTip] = [...sources.join('\n').matchAll(/(['"])([^'"\n]*[א-ת]{2}[^'"\n]*)\1/g)]
  .map(([,,text])=>text).sort((a,b)=>b.length-a.length);

// A tap can leave the pointer hovering over the newly selected pace.
async function checkPaceContrast(button) {
  const ratio = await button.evaluate(el => {
    const style = getComputedStyle(el);
    const luminance = color => {
      const [r,g,b] = color.match(/[\d.]+/g).slice(0,3).map(value => {
        const s = Number(value) / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return .2126*r + .7152*g + .0722*b;
    };
    const a = luminance(style.color), b = luminance(style.backgroundColor);
    return (Math.max(a,b)+.05) / (Math.min(a,b)+.05);
  });
  assert.ok(ratio >= 4.5, 'Selected pace contrast was '+ratio);
}

async function play(engine) {
  let day = 0, tls, browser;
  const started = Date.now();
  const now = () => Date.UTC(2026, 4, 10 + day, 10) + Date.now() - started;
  const site = await localAccountSite(false, undefined, now);
  const row = () => [...site.memory.rows.values()].find(r=>r.rowKey==='arcade');
  try {
    tls = await localTls(site.base);
    browser = await engine.launch();
    const p = await browser.newPage({
      viewport:{width:320,height:480}, locale:'he-IL', hasTouch:true,
      ignoreHTTPSErrors:true, // self-signed localTls test server
    });
    const errors = [];
    p.on('pageerror', e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.addInitScript(()=>{window.__astroLocalAccounts=true;});
    await p.goto(tls.base);
    await p.evaluate(([user,pw])=>AstroAccounts.authenticate('register',user,pw,false),
      ['play-'+randomBytes(6).toString('hex'),randomBytes(12).toString('hex')]);
    await p.reload();
    await p.waitForFunction(()=>AstroAccounts.readyToPlay());
    const state = name=>p.locator(`.ar-room[data-state="${name}"]`).waitFor();
    const time = ()=>p.locator('.ar-time bdi').innerText();
    const open = async game=>{
      await p.goto(tls.base+'/#arcade/'+game);
      await p.locator(`.ar-room[data-game="${game}"]`).waitFor();
      await p.waitForFunction(()=>/^\d\d:\d\d$/.test(document.querySelector('.ar-time bdi')?.textContent));
    };
    const fits = async ()=>assert.deepEqual(await p.evaluate(async()=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const out=[];
      for (const el of document.querySelectorAll('.ar-room,.ar-bar,.ar-sheet,.ar-room button,.ar-room a,.ar-feedback')) {
        const r=el.getBoundingClientRect();
        if(!r.width)continue;
        if(r.left< -1 || r.top< -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
           el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2)
          out.push(el.className || el.dataset.pad);
      }
      return out;
    }),[]);
    const settled = () => p.waitForResponse(r=>r.url().endsWith('/api/academy/arcade') &&
      r.request().postDataJSON()?.op==='pause' && r.ok());
    for(const game of ['sky','cat','reef']) {
      await open(game);
      await state('ready');
      const mode = value => p.locator(`[data-mode="${value}"]`);
      const speed=async()=>Number((await p.locator('.ar-pace bdi').innerText()).slice(1));
      // Someone without a record begins at the calm pace.
      assert.equal(await mode('easy').getAttribute('aria-pressed'),'true');
      await checkPaceContrast(mode('easy'));
      const calm=await speed();
      await mode('normal').tap();
      await checkPaceContrast(mode('normal'));
      const normal=await speed();
      assert.ok(calm<normal);
      await fits();
      await mode('hard').focus();
      await p.keyboard.press('Space');
      assert.ok(await speed()>normal);
      assert.equal(await mode('hard').getAttribute('aria-pressed'),'true');
      await mode('hard').hover();
      await checkPaceContrast(mode('hard'));
      await state('ready');
      await p.setViewportSize({width:480,height:320});
      await fits();
      await p.setViewportSize({width:320,height:480});
      await fits();
      const preview = await p.locator('.ar-canvas').boundingBox();
      const prompt = await p.locator('.ar-sheet').boundingBox();
      assert.ok(preview.height>100 && preview.y+preview.height<=prompt.y+1,'The phone preview must show the entire scene');
      const timeBefore=await time();
      const usedBefore=row()?.used;
      const demo=p.locator('.ar-demo');
      await demo.tap();
      await p.waitForFunction(()=>document.querySelector('.ar-showing .ar-pad .example'));
      await fits();
      assert.equal(await time(),timeBefore);
      assert.equal(row()?.used,usedBefore);
      if(game==='cat') await demo.tap();
      if(game==='reef') await p.locator('.ar-showing').waitFor({state:'detached'});
      if(game==='sky') {
        assert.equal(await time(),'15:00');
        // The count before a run is not play time, and pausing it leads back.
        await Promise.all([settled(),(async()=>{
          await p.locator('.ar-start').tap();
          await state('waiting');
          await p.waitForFunction(()=>document.querySelector('.ar-count').textContent==='2');
          assert.equal(await time(),'15:00');
          await fits();
          await p.locator('.ar-pause').tap();
        })()]);
        await state('ready');
        assert.equal(row().used,0);
        assert.equal(await time(),'15:00');
        await p.keyboard.down('ArrowRight');
        await state('running');
        await p.locator('[data-pad=right].pressed').waitFor();
        await p.keyboard.up('ArrowRight');
        await p.waitForFunction(()=>document.querySelector('.ar-time bdi').textContent.startsWith('14:'));
      } else {
        assert.notEqual(await time(),'15:00');
        await p.locator('[data-pad=up]').tap();
        await state('running');
      }
      await fits();
      assert.equal(await p.locator('.ar-showing,.example,.ar-demo:visible').count(),0);
      const changed = p.locator('canvas.ar-canvas').evaluate(async c=>{
        const frame=c.toDataURL();
        await new Promise(done=>setTimeout(done,180));
        return c.toDataURL()!==frame;
      });
      assert.ok(await changed);
      if(game!=='cat') {
        // A finger on the stage steers, and the matching arrow shows it.
        const field=await p.locator('.ar-canvas').boundingBox();
        await p.mouse.move(field.x+field.width*.03,field.y+field.height*.5);
        await p.mouse.down();
        await p.waitForFunction(()=>document.querySelector('[data-pad=left].pressed') && !document.querySelector('[data-pad=right].pressed'));
        await p.mouse.up();
        await p.waitForFunction(()=>!document.querySelector('.ar-pad .pressed'));
      }
      const paused=settled();
      if(game==='cat') await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
      else await p.keyboard.press('Escape');
      await state('paused');
      assert.ok(await p.locator('.ar-modes').isHidden());
      await paused;
      const left=await time();
      const used=row().used;
      assert.ok(used>0 && row().grant===0);
      await p.setViewportSize({width:480,height:320});
      await fits();
      assert.equal(left,await time());
      await p.locator('.ar-start').tap();
      await state('running');
      await fits();
      if(game==='reef') {
        // Turning the phone moves every control, so the round waits.
        await Promise.all([settled(),p.setViewportSize({width:320,height:480})]);
        await state('paused');
        await fits();
      } else await Promise.all([settled(),p.locator('.ar-pause').tap()]);
      await p.locator('.ar-back').tap();
      await p.locator(`#gm-hero .st-jump[href="#arcade/${game}"]`).waitFor();
      await p.setViewportSize({width:320,height:480});
    }

    // Returning to an advanced course keeps the choice. Let the runner miss
    // three jumps to check the impact explanation and the actual retry path.
    await open('cat');
    assert.equal(await p.locator('[data-mode=hard]').getAttribute('aria-pressed'),'true');
    await p.locator('.ar-start').tap();
    await state('running');
    await p.locator('.ar-hit .ar-impact').waitFor();
    assert.match(await p.locator('.ar-impact').textContent(),/נפלה בין הגגות.*שני לבבות/);
    assert.equal(await p.locator('.ar-lives .spent').count(),1);
    await Promise.all([settled(),state('end')]);
    assert.match(await p.locator('.ar-sheet p').textContent(),/נפלה בין הגגות.*הלב האחרון/);
    // What to try next, and the whole scene with the place where it happened.
    assert.match(await p.locator('.ar-tip').innerText(),/לקפוץ כשהחתולה מגיעה לקצה המואר/);
    const last = await p.locator('.ar-canvas').boundingBox(), sheet = await p.locator('.ar-sheet').boundingBox();
    assert.ok(last.height>100 && last.y+last.height<=sheet.y+1);
    assert.equal(await p.locator('.ar-lives .spent').count(),3);
    await fits();
    await p.evaluate(tip=>{
      const words={h1:'שיא אישי חדש!',p:'זרוע של מדוזה פגעה בצב בלי מגן. זה היה הלב האחרון.',
        '.ar-tip span':tip,'.ar-total b':'12800','.ar-total span':'נקודות בשלב 12'};
      for (const [part,text] of Object.entries(words)) document.querySelector('.ar-sheet '+part).textContent=text;
      document.querySelector('.ar-total').hidden=false;
    },longestTip);
    for (const size of [{width:320,height:480},{width:844,height:390},{width:480,height:320}]) {
      await p.setViewportSize(size);
      await fits();
    }
    await p.locator('[data-mode=easy]').tap();
    await fits();
    await p.locator('.ar-start').tap();
    await state('running');
    assert.equal(await p.locator('.ar-lives .spent').count(),0);
    assert.equal(await p.locator('.ar-pace bdi').innerText(),'×1.0');
    // The service stops answering in the middle of a round. The round is kept,
    // another game is one tap away, and play is offered again with no action
    // of hers once the service is back.
    await p.route('**/api/academy/arcade',route=>route.abort());
    await state('offline');
    await fits();
    assert.equal(await p.locator('.ar-acts a:visible').getAttribute('href'),'#mind');
    assert.ok(await p.locator('.ar-wait').isVisible());
    const score = await p.locator('.ar-score bdi').innerText();
    await p.unroute('**/api/academy/arcade');
    await state('paused');
    assert.equal(await p.locator('.ar-score bdi').innerText(),score);
    await p.locator('.ar-start').tap();
    await state('running');
    await Promise.all([settled(),p.locator('.ar-pause').tap()]);
    await p.setViewportSize({width:320,height:480});
    await site.memory.transaction([['update',{...row(),used:899200},'Replace',{etag:row().etag}]]);
    await open('reef');
    assert.equal(await time(),'00:01');
    await Promise.all([settled(),p.locator('.ar-start').tap()]);
    await state('limit');
    assert.equal(row().used,900000);
    await p.reload();
    for(const game of ['reef','sky','cat']) {
      await open(game);
      await state('limit');
      await fits();
      await p.keyboard.press('Enter');
      await p.keyboard.press('ArrowUp');
      assert.equal(await time(),'00:00');
      assert.ok(await p.locator('.ar-start').isHidden());
      assert.ok(await p.locator('.ar-modes').isHidden());
      assert.equal(await p.locator('.ar-acts a:visible').getAttribute('href'),'#home');
    }
    await p.goto(tls.base+'/#market');
    await p.locator('.mk').waitFor();
    ++day;
    await open('cat');
    await state('ready');
    assert.equal(await time(),'15:00');
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'arcade count, input, rotation, pause, lost connection, shared cap, market and new day verified');
  } finally {
    await browser?.close();
    await tls?.close();
    await site.close();
  }
}
for (const engine of [chromium, webkit]) await play(engine);
