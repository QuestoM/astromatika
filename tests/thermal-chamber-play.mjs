import { finishFirstReading } from './physics-observations-play.mjs';
import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { particleAt } from '../physics-thermal.js';
import { science } from '../science-tracks.js';
import { scenario } from '../science-engine.js';

export async function checkThermalChamber(browser, base, {forceFallback=false, ...device} = {}) {
  const page = await newSignedInPage(browser,base,{
    viewport:{width:1120,height:740}, reducedMotion:'reduce', ...device,
  });
  try {
    if (forceFallback) await page.addInitScript(() => {
      const native = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type.includes('webgl') ? null : native.call(this,type,...args);
      };
    });
    await page.goto(base+'#physics/thermal-particles');
    await page.locator('[data-sc=lesson-skip]').waitFor();
    const canvas=page.locator('canvas.sc-instrument');
    const hardware=await page.evaluate(() => {
      const c=document.createElement('canvas');
      const modern=c.getContext('webgl2');
      const gl=modern || c.getContext('webgl');
      const available=!!(modern || gl?.getExtension('OES_vertex_array_object'));
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return available;
    });
    await page.waitForFunction(mode => document.querySelector('.sc-instrument')?.dataset.atomRenderer===mode,
      hardware ? 'webgl' : 'canvas');
    const action = name => page.locator('[data-sc="'+name+'"]:visible').first();
    if (!forceFallback && !device.hasTouch) {
      await action('lesson-start').click();
      await action('lesson-observe').click();
      await action('play').click();
      await finishFirstReading(page, 'thermal-particles');
      await action('lesson-run').click();
      await page.waitForSelector('.sc-app[data-phase=lesson-check]');
      await page.locator('[data-sc=lesson-answer][data-choice="0"]:visible').click();
      await page.waitForSelector('.sc-app[data-phase=lesson-explain]');
      await action('side-a').click();
      assert.match(await page.locator('.sc-reading').innerText(),/1116/);
      await action('side-b').click();
      assert.match(await page.locator('.sc-reading').innerText(),/1579/);
      await action('lesson-finish').click();
      await page.waitForURL(url=>url.hash==='#physics/thermal-particles/mission');
      await page.locator('.sc-app[data-phase=observe]').waitFor();
      const scene = (await science.physics.load()).find(s => s.id === 'thermal-particles');
      const run = await page.evaluate(() => AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles'].run);
      const applied = scenario(scene, run);
      assert.equal(applied.challenge.kind, 'transfer');
      assert.equal(run.guided, false);
      await action('play').click();
      await page.waitForSelector('.sc-app[data-phase=tune]');
      await (await temperatureControl()).fill(String(applied.b.temperature));
      await action('predict').click();
      await page.locator('[data-sc=answer][data-choice="' + applied.challenge.answer + '"]:visible').click();
      await page.waitForSelector('.sc-app[data-phase=result]');
      const evidence = await page.evaluate(()=>AstroAccounts.load('astromatika.physics.v1').scenes['thermal-particles']);
      assert.equal(evidence.history.at(-1).assisted, false);
      assert.deepEqual(evidence.clean, [run.index]);
      assert.equal(evidence.mastered,false);
      await page.goto(base+'#physics/thermal-particles');
    } else {
      await action('lesson-skip').click();
    }
    const rotate=page.locator('[data-sc=rotate-view]');
    await rotate.waitFor();
    async function temperatureControl() {
      const slider=page.locator('.sc-visible [data-param=temperature]');
      const next=page.locator('[data-sc=read-next]:visible');
      for (let i=0; i<8 && !await slider.count(); i++) {
        assert.ok(await next.isEnabled(), 'The temperature control is reachable from the free instrument');
        await next.click();
      }
      return slider;
    }
    await (await temperatureControl()).fill('400');
    await page.locator('[data-scrub]').fill('22');
    assert.match(await page.locator('.sc-reading').innerText(), /126\.85/);
    const time=7*.22;
    const atom=particleAt(8,time,400);
    // Project a known model atom into the real letterboxed entrance camera.
    const x=(atom.x-.5)*468, y=(atom.y-.5)*211, z=(atom.z-.5)*180;
    const depth=-x*Math.sin(.36)+z*Math.cos(.36);
    const px=329+.95*(x*Math.cos(.36)+z*Math.sin(.36));
    const py=179+.95*(y*Math.cos(.29)+depth*Math.sin(.29));
    const bounds=await canvas.boundingBox();
    const scale=Math.min(bounds.width/800,bounds.height/400);
    const tapX=bounds.x+bounds.width/2+scale*(px-400);
    const tapY=bounds.y+bounds.height/2+scale*(py-200);
    if (device.hasTouch) await page.touchscreen.tap(tapX,tapY);
    else await page.mouse.click(tapX,tapY);
    await page.waitForFunction(() => document.querySelector('.sc-instrument').dataset.trackedAtom==='8');
    const kept = await canvas.evaluate(c => c.toDataURL());
    await rotate.press('Enter');
    assert.notEqual(await canvas.evaluate(c => c.toDataURL()),kept,'Camera rotation must change the geometry');
    assert.equal(await canvas.getAttribute('data-tracked-atom'),'8');
    // Keyboard users have an alternate way to select a different atom.
    await page.locator('academy-header .ac-trigger').click();
    await page.getByRole('button',{name:'מעקב אחרי האטום הבא'}).press('Enter');
    assert.equal(await canvas.getAttribute('data-tracked-atom'),'9');
    await page.evaluate(()=>window.AstroAccounts.sync());
    await page.reload();
    await rotate.waitFor();
    assert.equal(await (await temperatureControl()).inputValue(),'400');
    assert.equal(await page.locator('[data-scrub]').inputValue(),'22');
  } finally {
    await page.close();
  }
}
