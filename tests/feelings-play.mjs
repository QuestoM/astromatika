import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { feelingCases } from '../feelings-cases.js';
import { feelings, observations } from '../feelings-narration.js';
import { knowledgeKey, knowledgeSummary } from '../knowledge-progress.js';
import { PROGRESS_KEYS } from '../progress-merge.js';
import { academyStars } from '../academy-stars.js';

function observeVoice() {
  const NativeAudio=window.Audio;
  window.Audio=class extends NativeAudio {
    constructor(...args){super(...args);window.feelingsAudio=this;}
  };
}

async function listenToEnding(page,story,index,touch) {
  const id='feelings-reflect-'+story.id+(index?'-b':'');
  const take=await page.evaluate(id=>window.AstroVoiceLines[id],id);
  assert.ok(take?.src,'published recording available for '+id);
  assert.equal(take.speaker,'luma','the published ending belongs to Luma');
  assert.ok(take.text.includes(story.responses[index].effect), 'Luma describes the chosen event');
  assert.ok(!take.text.includes(story.responses[1-index].effect),'Luma leaves the other ending unexplored');
  const play=page.locator('academy-header .av-play:visible').first();
  const toggle=()=>touch?play.tap():play.press('Enter');
  // The ending starts automatically. Do not interrupt it with a second tap.
  await page.waitForFunction(src=>{
    const audio=window.feelingsAudio;
    return audio && !audio.paused && audio.currentTime>0 && new URL(src,location.href).href===audio.currentSrc;
  },take.src);
  await toggle();assert.ok(await page.evaluate(()=>window.feelingsAudio.paused));
}

async function fits(page, room, size) {
  await page.setViewportSize(size);
  const problems = await room.evaluate(async el => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const bad = [];
    for (const child of el.querySelectorAll('a,select,button,h1,.fl-copy,.fl-effect,.fl-tip,.fl-permission,.fl-scene p')) {
      const r = child.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const at = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
      if (r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 || !child.contains(at))
        bad.push((child.textContent || child.tagName).trim());
    }
    return bad;
  });
  assert.deepEqual(problems, [], 'accessible story layout at ' + size.width + '×' + size.height);
}

// The shelf fills the window it has. Whatever does not fit is one page away.
async function browseShelf(room, click) {
  const seen = [], open = room.locator('.fl-story:visible'), turn = way => room.locator('[data-fl=page][data-index="' + way + '"]:enabled:visible');
  while (await turn(-1).count()) await click('page', -1);
  for (;;) {
    seen.push(...await open.locator('> span').allInnerTexts());
    if (!await turn(1).count()) break;
    await click('page', 1);
  }
  assert.deepEqual(seen, feelingCases.map(c => c.title), 'every story is offered once, in its own order');
}

export async function checkFeelings(browser, base, device = {}) {
  const portrait = device.viewport || {width:1280, height:800};
  const sizes = [portrait, {width:320,height:480}, {width:568,height:320}];
  const page = await newSignedInPage(browser, base, {...device,viewport:portrait,locale:'he-IL',reducedMotion:'reduce'});
  await page.addInitScript(observeVoice);
  try {
    const errors = [], room = page.locator('.fl-room');
    page.on('pageerror', e => errors.push(page.url() + '\n' + e.stack));
    async function click(action, i) {
      const control = room.locator('[data-fl="' + action + '"]' + (i === undefined ? '' : '[data-index="' + i + '"]'));
      if (device.hasTouch) await control.tap();
      else await control.press('Enter');
    }
    const raw = () => page.evaluate(key => window.AstroAccounts.load(key), knowledgeKey);
    const stars = async()=>{
      const docs=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,AstroAccounts.load(k)])),PROGRESS_KEYS);
      return academyStars(key=>docs[key]).stars;
    };
    await page.goto(base + '#knowledge');
    const door = page.locator('a[href="#knowledge/feelings"]');
    if (device.hasTouch) await door.tap(); else await door.press('Enter');
    await room.locator('[data-fl="start"]').waitFor();
    const original = await raw(), openingStars=await stars();
    for (const size of sizes) { await fits(page,room,size); await browseShelf(room,click); }
    await room.locator('.fl-story:visible').last()[device.hasTouch ? 'tap' : 'click']();
    assert.equal(await room.getAttribute('data-fl-case'), feelingCases.at(-1).id, 'a title opens its own story');
    await room.locator('[data-fl-group]').selectOption('class');
    await click('guide');
    for (const size of sizes) await fits(page,room,size);
    await click('return');
    await click('start');
    const story = feelingCases[0], obs = observations(story), right = obs.findIndex(o => o.observed);
    for (const size of sizes) await fits(page,room,size);
    await click('observation', 1 - right);
    await room.locator('[role="status"]').waitFor();
    const missed = room.locator('[data-fl-missed]');
    assert.equal(await missed.innerText(), story.assumption, 'the line she picked stays marked');
    assert.equal(await missed.locator('mark').innerText(), story.tell);
    assert.ok((await room.locator('.fl-tip').innerText()).includes(story.tell), 'the retry names something she can look for in the story');
    assert.equal(await room.locator('.fl-answers > button:enabled').count(), 2);
    for (const size of sizes) await fits(page,room,size);
    await click('observation', right);
    assert.match(await room.locator('.fl-tip').innerText(), /אפשר היה לראות או לשמוע/, 'a fact is confirmed in words');
    assert.ok((await room.locator('.fl-tip:visible, .fl-trail:visible').allInnerTexts()).join(' ').includes(story.observation), 'the fact itself stays in view');
    for (const size of sizes) await fits(page,room,size);
    assert.equal(await room.locator('[data-fl-lens]').count(), 0, 'nothing is tinted before she looks through a lens');
    await click('lens', 1);
    assert.equal(await room.locator('.fl-scene').getAttribute('data-fl-lens'), '1');
    for (const size of sizes) await fits(page,room,size);
    assert.equal(await room.locator('.fl-copy').innerText(), story.lenses[1]);
    const emotions=room.locator('[data-fl=feeling]');
    assert.equal(await emotions.count(),6);
    assert.equal(await room.locator('[data-fl=feeling]:disabled,[data-fl=feeling][aria-invalid=true]').count(),0);
    if (device.hasTouch) await click('feeling',5);
    else {
      await emotions.first().focus();
      for(let i=1;i<6;i++)await page.keyboard.press('Tab');
      assert.ok(await emotions.last().evaluate(el=>el===document.activeElement),'all named feelings are available by keyboard');
      await page.keyboard.press('Enter');
    }
    await click('scene');
    assert.equal(await room.locator('h1').innerText(), story.title);
    assert.equal(await room.locator('.fl-copy').innerText(), story.scene);
    assert.equal(await room.locator('[data-fl-lens]').count(), 0, 'the moment itself has no interpretation over it');
    for (const size of sizes) {
      await fits(page,room,size);
      const [scene, spread] = await Promise.all(['.fl-scene','.fl-spread'].map(part => room.locator(part).boundingBox()));
      assert.ok(scene.width * scene.height > spread.width * spread.height * .98, 'its picture takes the whole room');
    }
    await click('return');
    for (const size of sizes) await fits(page,room,size);
    assert.deepEqual(await raw(), original, 'no interpretations, emotions or in-progress choices in the account');
    await click('response', 1);
    await page.locator('[data-fl-stage=reflect]').waitFor();
    assert.equal(await room.locator('h1').innerText(),'מה קרה אחר כך?');
    assert.equal(await room.locator('.fl-copy').innerText(),story.responses[1].line);
    assert.equal(await room.locator('.fl-effect').innerText(), story.responses[1].effect);
    await listenToEnding(page,story,1,device.hasTouch);
    assert.equal(await stars(),openingStars+3,'completing the fictional story earns its single neutral receipt');
    const summary = knowledgeSummary(await raw());
    assert.deepEqual(summary.proofs, {['feel-' + story.id]:['reflection']});
    assert.equal(summary.resume,null);
    assert.equal(await room.locator('.fl-before').count(),0,'one way through the story has nothing to stand next to');
    for (const size of sizes) await fits(page,room,size);
    await click('try-lens'); await click('lens',0); await click('feeling',0); await click('response',0);
    await page.locator('[data-fl-stage=reflect]').waitFor();
    assert.deepEqual(await room.locator('.fl-trail:not(.fl-before) .fl-pick').allTextContents(),
      [story.observation,story.lenses[0],feelings[0],story.responses[0].line],'the trail holds the way she has just taken');
    assert.deepEqual(await room.locator('.fl-before .fl-pick').allTextContents(),
      [story.lenses[1],feelings[5],story.responses[1].line],'the same event can be compared through both lenses');
    for (const size of sizes) await fits(page,room,size);
    assert.equal(await room.locator('.fl-effect').innerText(),story.responses[0].effect);
    await listenToEnding(page,story,0,device.hasTouch);
    assert.equal(await stars(),openingStars+3,'changing a response or emotion never changes its score');
    assert.deepEqual(knowledgeSummary(await raw()),summary,'different branch, same neutral completion');
    await click('next');
    await room.locator('[data-fl-group]').selectOption('safety');
    const safety = feelingCases.find(c => c.group === 'safety');
    assert.equal(await room.getAttribute('data-fl-case'),safety.id);
    await click('start'); await click('observation',observations(safety).findIndex(o=>o.observed));
    await click('lens',0); await click('feeling',2);
    for (const size of sizes) await fits(page,room,size);
    const support=await room.locator('[data-fl=response]').allInnerTexts();
    assert.match(support[0],/מחנכת|יועצת|מבוגר/);
    assert.match(support[1],/מחנכת|יועצת|מבוגר/,'the character can ask for adult help in either version of recurring bullying');
    await click('skip'); assert.deepEqual(knowledgeSummary(await raw()),summary,'skip adds no completion');
    assert.equal(await stars(),openingStars+3,'leaving before the end never rewards or deducts points');
    await page.reload();
    await page.locator('[data-fl-stage=cover]').waitFor();
    assert.equal(await room.locator('.fl-story').first().locator('.fl-sr').count(),1,'the shelf shows where she has been');
    assert.equal(await room.locator('.fl-before,.fl-pick').count(),0,'the ways she tried are gone with the visit');
    assert.notEqual(await room.getAttribute('data-fl-case'),story.id,'next visit offers an unfinished scenario');
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}
