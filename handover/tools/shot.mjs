// usage: node shot.mjs OUT 'route|route' [d,p,l] [seedfile] -- needs file server on $PORT (default 8000)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const require = createRequire('/home/user/astromatika/package.json');
const { chromium } = require('playwright');
const { newSignedInPage } = await import('/home/user/astromatika/tests/signed-in-fixture.mjs');
const [out, routes, sizes='d,p', seed] = process.argv.slice(2);
const base = 'http://127.0.0.1:' + (process.env.PORT || 8000) + '/';
const S = { d:{viewport:{width:1440,height:900}}, n:{viewport:{width:1280,height:650}}, t:{viewport:{width:768,height:1024},hasTouch:true}, p:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}, s:{viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:1}, l:{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1} };
await mkdir(out,{recursive:true});
const browser = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const jobs = routes.split('|').flatMap(r => sizes.split(',').map(s => [r,s]));
const seedData = seed ? JSON.parse(await readFile(seed,'utf8')) : null;
async function worker() {
  for (let job; (job = jobs.shift());) {
    const [route,s] = job;
    const page = await newSignedInPage(browser, base, S[s]);
    const errs=[]; page.on('pageerror',e=>errs.push('ERR '+e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push('CON '+m.text().slice(0,160)); });
    page.on('requestfailed',r=>{ const t=r.failure()?.errorText; if(t!=='net::ERR_ABORTED') errs.push('REQ '+r.url().slice(-80)+' '+t); });
    const t0=Date.now();
    try {
      await page.goto(base + route, {waitUntil:'load',timeout:20000});
      await page.waitForFunction(()=>document.documentElement.dataset.academyAccess==='open'||!document.documentElement.hasAttribute('data-academy-entry'),null,{timeout:15000}).catch(()=>errs.push('ACCESS timeout'));
      if (seedData) {
        // The page reads the signed-in girl's own copy, so the seed goes in through the
        // shared save interface after sign-in, and the route is opened again on top of it.
        await page.evaluate(d => { for (const [k,v] of Object.entries(d)) window.AstroAccounts.save(k, v); }, seedData);
        await page.waitForTimeout(300);
        await page.goto(base + (route.startsWith('#') ? '' : route), {waitUntil:'load',timeout:20000}).catch(()=>{});
        if (route.startsWith('#')) { await page.evaluate(h => { location.hash = '#seed-reset'; location.hash = h; }, route); await page.reload({waitUntil:'load'}); }
        await page.waitForFunction(()=>document.documentElement.dataset.academyAccess==='open'||!document.documentElement.hasAttribute('data-academy-entry'),null,{timeout:15000}).catch(()=>errs.push('ACCESS timeout'));
      }
      await page.waitForTimeout(900);
      const m = await page.evaluate(()=>{ const d=document.scrollingElement; return {sw:d.scrollWidth-innerWidth, sh:d.scrollHeight-innerHeight, small:[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.offsetWidth&&parseFloat(getComputedStyle(e).fontSize)<12).length}; });
      const name = route.replace(/^#/,'').replace(/[^\w.-]+/g,'_') || 'root';
      await page.screenshot({path:`${out}/${name}.${s}.png`});
      console.log(`${route} ${s} ${Date.now()-t0}ms overflow=${m.sw},${m.sh} tiny=${m.small} ${errs.join(' ; ')}`);
    } catch (e) { console.log(route,s,'FAIL',e.message.split('\n')[0]); }
    await page.close();
  }
}
await Promise.all([1,2].map(worker));
await browser.close();
