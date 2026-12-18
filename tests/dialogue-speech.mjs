// Standalone speech smoke test. A real audio graph replays a published line
// through a synthetic MediaStream, without accessing a physical microphone.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';

const root = new URL('../',import.meta.url);
const mime = {js:'text/javascript',html:'text/html',css:'text/css',mp3:'audio/mpeg',wasm:'application/wasm',webp:'image/webp'};
let modelRequests;
const server = createServer(withSignedInAccounts(async(req,res)=>{
  try {
    const name = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
    if (!/^(?:assets\/(?:[\w-]+\/)*|models\/)?[\w-]+\.[\w.]+$/.test(name)) throw Error();
    if (name.endsWith('.bin')) {
      modelRequests++;
      if (modelRequests !== 2) return res.writeHead(503).end();
    }
    const file = await readFile(new URL(name,root));
    if (name.endsWith('.bin')) {
      res.writeHead(200,{'content-type':'application/octet-stream'});
      res.write(file.subarray(0,3000000));
      await new Promise(resolve => setTimeout(resolve,450));
      return res.end(file.subarray(3000000));
    }
    res.writeHead(200,{'content-type':mime[name.split('.').pop()] || 'application/octet-stream'}).end(file);
  } catch { res.writeHead(404).end(); }
}));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
registerSignedInSite(base);
try {
  for (const engine of [chromium,webkit]) {
    modelRequests = 0;
    const browser = await engine.launch();
    try {
      const page = await newSignedInPage(browser,base,{viewport:{width:390,height:844},hasTouch:true});
      const requests = [];
      page.on('request',r=>requests.push([r.method(),r.url()]));
      await page.goto(base+'#dialogue/en/runway/2');
      await page.evaluate(async()=>{
        window.micRequests = 0;
        const bytes = await (await fetch('./assets/dialogue/runway/en/02-0.mp3')).arrayBuffer();
        const wav = await new OfflineAudioContext(1,1,16000).decodeAudioData(bytes);
        Object.defineProperty(navigator,'mediaDevices',{value:{}});
        Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
          window.micRequests++;
          if (window.deny) throw new DOMException('','NotAllowedError');
          const audio = new AudioContext();
          await audio.resume();
          const stream = audio.createMediaStreamDestination();
          const src = audio.createBufferSource();
          src.buffer = wav;
          src.connect(stream);
          window.playSample = ()=>src.start();
          window.testTrack = stream.stream.getAudioTracks()[0];
          window.finishTest = ()=>audio.close();
          return stream.stream;
        }});
      });
      const tap = selector=>page.locator(selector).first().tap();
      const act = key=>tap('[data-act="'+key+'"]:enabled');
      const fits = async () => {
        const overflow = await page.locator('.dt-studio').evaluate(d =>
          [...d.querySelectorAll('button:not([hidden]), p, .dt-studio-line, small')].filter(child => {
            const r = child.getBoundingClientRect();
            return r.left<0 || r.right>innerWidth+1 || r.top<0 || r.bottom>innerHeight+1;
          }).map(c=>c.textContent));
        assert.deepEqual(overflow, []);
      };
      const repeat = async () => {
        await act('record');
        await page.waitForSelector('[data-phase=recording]');
        await page.evaluate(()=>playSample());
        await page.waitForSelector('[data-act=take]',{timeout:6500});
        assert.equal(await page.evaluate(()=>testTrack.readyState),'ended');
        await page.evaluate(()=>finishTest());
      };
      await tap('[data-explore]');
      await tap('[data-studio]');
      await page.waitForFunction(()=>window.AstroVoice.active);
      assert.equal(await page.evaluate(()=>micRequests),0);
      await fits();
      await repeat();
      assert.equal(modelRequests,0);
      assert.equal(await page.locator('.dt-heard').count(),0);
      await act('check');
      await page.waitForSelector('[data-phase=failed]');
      assert.equal(modelRequests,1);
      await act('check');
      await page.waitForSelector('progress[value]:not([value="0"])');
      await page.waitForSelector('.dt-heard',{timeout:50000});
      assert.equal(modelRequests,2);
      assert.equal(await page.evaluate(()=>micRequests),1);
      await page.setViewportSize({width:568,height:320});
      await fits();
      await page.setViewportSize({width:320,height:480});
      await fits();
      // Reopen the sheet to force another worker. The host now rejects
      // every model request, so a new result needs the verified cache.
      await tap('[data-close]');
      await tap('[data-explore]');
      await tap('[data-studio]');
      await page.waitForSelector('[data-act=check][aria-pressed=true]');
      await repeat();
      // The tiny offline model can repeat a word on re-sampled media.
      // An uncertain result should let the reader try again.
      await page.waitForSelector('.dt-studio [data-result]:not([data-result=""])',{timeout:50000});
      assert.equal(modelRequests,2);
      for (const key of ['take','slow']) {
        await act(key);
        await page.waitForFunction(()=>!window.AstroVoice.active);
        assert.equal(await page.evaluate(()=>window.AstroVoice.notice),'');
      }
      await act('switch');
      assert.equal(await page.locator('[data-act=take]').count(),0);
      await page.evaluate(()=>{window.deny=true;});
      await act('record');
      await page.getByText('אין גישה למיקרופון',{exact:false}).waitFor();
      await page.evaluate(()=>{window.deny=false;});
      await act('record');
      await page.waitForSelector('[data-phase=recording]');
      await tap('[data-close]');
      await page.waitForFunction(()=>testTrack.readyState==='ended');
      await page.evaluate(()=>finishTest());
      assert.deepEqual(requests.filter(([method,url])=>!(method==="GET" && url.startsWith("blob:"+base)) && !(url.startsWith(base) &&
        (method==='GET' || url.startsWith(base+'api/academy/progress/')))),[]);
      console.log(engine.name(),'auto-stop, retry, progress, cached word checks, replay, denial and cancellation passed');
    } finally { await browser.close(); }
  }
} finally { server.close(); }
