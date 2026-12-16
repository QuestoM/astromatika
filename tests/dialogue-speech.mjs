// Standalone speech smoke test. A real audio graph replays a published line
// through a synthetic MediaStream, without accessing a physical microphone.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { newSignedInPage, registerSignedInSite, withSignedInAccounts } from './signed-in-fixture.mjs';

const root = new URL('../',import.meta.url);
const mime = {js:'text/javascript',html:'text/html',css:'text/css',mp3:'audio/mpeg',wasm:'application/wasm',webp:'image/webp'};
const server = createServer(withSignedInAccounts(async(req,res)=>{
  try {
    const name = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
    if (!/^(?:assets\/(?:[\w-]+\/)*|models\/)?[\w-]+\.[\w.]+$/.test(name)) throw Error();
    const file = await readFile(new URL(name,root));
    res.writeHead(200,{'content-type':mime[name.split('.').pop()] || 'application/octet-stream'}).end(file);
  } catch { res.writeHead(404).end(); }
}));
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
registerSignedInSite(base);
try {
  for (const engine of [chromium,webkit]) {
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
      await tap('[data-studio]');
      await act('check');
      assert.equal(await page.evaluate(()=>micRequests),0);
      assert.ok(!requests.some(([,url])=>url.endsWith('.bin')));
      await act('record');
      await page.waitForSelector('[data-phase=recording]');
      await page.evaluate(()=>playSample());
      await page.waitForTimeout(2800);
      await act('finish');
      await page.waitForSelector('[data-act=take]');
      assert.equal(await page.evaluate(()=>testTrack.readyState),'ended');
      await page.evaluate(()=>finishTest());
      await page.waitForSelector('[data-act=check]:enabled',{timeout:50000});
      assert.ok(requests.some(([,url])=>url.endsWith('.bin')));
      assert.ok(await page.locator('.dt-heard').count()>0);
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
      console.log(engine.name(),'local model, capture, replay, slow speech, denial and cancellation passed');
    } finally { await browser.close(); }
  }
} finally { server.close(); }
