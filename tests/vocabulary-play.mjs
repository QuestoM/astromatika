import { newSignedInPage } from './signed-in-fixture.mjs';
import { checkOlderBrowser } from './dialogue-older-play.mjs';
import assert from 'node:assert/strict';

export async function checkVocabularyBulk(page) {
  const key = 'astromatika.vocabulary.v1';
  const app = page.locator('.vw-app');
  const action = name => app.locator('[data-action="' + name + '"]').click();
  const view = name => page.locator('.vw-app[data-view="' + name + '"]').waitFor();
  const field = app.locator('textarea[data-field=bulk]');
  const read = () => page.evaluate(k => AstroAccounts.load(k), key);
  const scope = await page.evaluate(() => AstroAccounts.scope());
  await page.reload();
  await view('home');
  await action('lists');
  await action('new-list');
  await app.locator('[data-field=name]').fill('ניסוי הדבקה');
  await app.locator('[type=submit]').click();
  await view('list');
  const listId = Object.values((await read()).lists).find(list => list.name === 'ניסוי הדבקה' && !list.deleted).id;
  const entries = async () => (await read()).lists[listId].entries;
  async function review(text) {
    await field.fill(text);
    await action('bulk-check');
    await view('bulk-review');
  }
  await action('bulk');
  await review('moon');
  await action('bulk-save');
  await view('list');
  const seed = await entries();
  assert.deepEqual(seed.map(w => w.id), ['word-moon']);

  const invalid = 'MOON\nFOX\norbit marble → גולת מסלול\nfox - שועל\nmissinggloss';
  await action('bulk');
  await review(invalid);
  assert.ok(await app.locator('[data-status=invalid]').first().isVisible());
  assert.equal(await app.locator('[data-action=bulk-save]:enabled').count(), 0);
  assert.deepEqual(await entries(), seed);
  await action('bulk-edit');
  assert.equal(await field.inputValue(), invalid);
  const corrected = invalid.replace('missinggloss', 'paper comet\tשביט נייר');
  await review(corrected);
  await action('bulk-save');
  await view('list');
  const imported = await entries();
  assert.deepEqual(imported.map(w => w.he), ['ירח', 'שועל', 'גולת מסלול', 'שביט נייר']);
  assert.deepEqual(imported.slice(0, 2).map(w => w.id), ['word-moon', 'word-fox']);
  assert.ok(imported.slice(2).every(w => w.id.startsWith('custom-')));
  await action('bulk');
  await review(corrected);
  assert.ok(await app.locator('[data-status=duplicate]').first().isVisible());
  assert.equal(await app.locator('[data-action=bulk-save]:enabled').count(), 0);
  await page.reload();
  await view('home');
  await action('lists');
  await app.locator('[data-list="' + listId + '"]').click();
  await view('list');
  assert.equal(await page.evaluate(() => AstroAccounts.scope()), scope);
  assert.deepEqual(await entries(), imported);
  return { listId, imported };
}

// The map opens before the dictionary does. A tap that comes too early is kept,
// and a dictionary that never arrives leaves a way to ask for it again.
export async function checkWordsArrival(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {...device, viewport:{width:390,height:844}, reducedMotion:'reduce', hasTouch:true});
  const library = /vocabulary-library[^/]*\.js/;
  const view = name => page.locator('.vw-app[data-view="' + name + '"]').waitFor();
  const act = name => page.locator('.vw-app [data-action="' + name + '"]').click();
  const notice = page.locator('.vw-notice');
  try {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route(library, async route => { await held; await route.continue().catch(() => {}); });
    // The map can open while the page itself is still loading. WebKit's load event then waits for the
    // dictionary that is held here, so the visit goes on to the map without waiting for that event.
    await page.goto(base + '#english-vocabulary', { waitUntil: 'commit' });
    await view('home');
    assert.equal(await page.locator('.vw-app [data-stop]').count(), 4);
    await act('travel');
    assert.match(await notice.innerText(), /המילון/);
    assert.equal(await page.locator('.vw-app').getAttribute('data-view'), 'home');
    // Her next tap replaces the one that is waiting.
    await act('lists');
    await view('lists');
    assert.equal(await notice.innerText(), '');
    await act('home');
    await act('travel');
    release();
    await view('play');
    assert.equal(await page.locator('.vw-app').getAttribute('data-mode'), 'flash');
    assert.equal(await notice.innerText(), '');

    await page.unroute(library);
    await page.route(library, route => route.abort());
    await page.reload();
    await view('home');
    const retry = page.locator('.vw-notice [data-retry]');
    for (let i = 0; i < 3 && !await retry.isVisible(); i++) {
      await view('home');
      await act('setup').catch(() => {});
      await retry.waitFor({timeout:4000}).catch(() => {});
    }
    assert.match(await notice.innerText(), /החיבור/);
    await page.unroute(library);
    await retry.click();
    await view('home');
    await act('setup');
    await view('setup');
  } finally { await page.close(); }
}

// On a phone held sideways the lesson of a wrong answer stays in one piece, and
// a finished round shows all of its words, even the longest ones.
export async function checkSideways(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {...device, viewport:{width:740,height:360}, reducedMotion:'reduce', hasTouch:true});
  const act = name => page.locator('.vw-app [data-action="' + name + '"]').click();
  // Every line of the card is whole, inside its window, and under nothing else.
  const covered = selectors => page.locator('.vw-app').evaluate((app, list) => {
    const bad = [], box = app.getBoundingClientRect();
    for (const selector of list) {
      const found = [...app.querySelectorAll(selector)];
      if (!found.length) bad.push(selector + ' is missing');
      for (const el of found) {
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) {
          if (r.width < 2) continue;
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (r.top < box.top || r.bottom > Math.min(box.bottom, innerHeight) + 1 || r.left < box.left || r.right > box.right ||
              !(top && (el.contains(top) || top.contains(el)))) bad.push(selector + ' ' + el.textContent.trim().slice(0, 30));
        }
      }
    }
    return bad;
  }, selectors);
  try {
    await page.goto(base + '#english-vocabulary');
    await page.locator('.vw-app[data-view=home]').waitFor();
    // Four answers into a round of the longest entries that have a sentence.
    const run = await page.evaluate(async key => {
      const {vocabulary} = await import('./vocabulary-library.js');
      const {vocabularyState, beginRound, answerTurn, advanceRound} = await import('./vocabulary-engine.js');
      const size = w => w.en.length + w.he.length;
      const words = vocabulary.filter(w => w.example).sort((a, b) => size(b) - size(a)).slice(0, 5);
      const state = vocabularyState();
      beginRound(state, words, {mode:'meaning'});
      while (state.run.index < 4) {
        answerTurn(state, state.run.current.correctIndex);
        advanceRound(state, words);
      }
      AstroAccounts.save(key, state);
      return state.run;
    }, 'astromatika.vocabulary.v1');
    await page.reload();
    await act('resume');
    await page.locator('[data-answer="' + (run.current.correctIndex + 1) % run.current.options.length + '"]').click();
    await page.locator('.vw-app[data-phase=feedback]').waitFor();
    assert.deepEqual(await covered(['.vw-verdict', '.vw-chosen p', '.vw-lesson .vw-word', '.vw-lesson .vw-said p, .vw-lesson .vw-line', '[data-action=advance]']), []);
    // Turning the phone writes the card again and leaves the keyboard on its button.
    const next = await page.locator('[data-action=advance]').elementHandle();
    await next.focus();
    for (const [width, height] of [[360,740], [740,360]]) {
      await page.setViewportSize({width, height});
      await page.waitForFunction(width => innerWidth === width, width);
      await page.evaluate(async () => { for (let frame = 0; frame < 8; frame++) await new Promise(requestAnimationFrame); });
      assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'advance');
    }
    assert.equal(await next.evaluate(button => button.isConnected), false);
    // Another word comes between the mistake and its second chance.
    for (const name of ['advance', 'flip', 'card-next']) await act(name);
    await page.locator('.vw-app[data-phase=prompt] [data-answer]').first().waitFor();
    const again = await page.evaluate(key => AstroAccounts.load(key).run, 'astromatika.vocabulary.v1');
    assert.equal(again.current.key, run.current.key);
    await page.locator('[data-answer="' + again.current.correctIndex + '"]').click();
    await act('advance');
    await page.locator('.vw-app[data-view=results]').waitFor();
    assert.equal(await page.locator('.vw-written li').count(), 5);
    assert.deepEqual(await covered(['.vw-verdict', '.vw-written bdi', '.vw-written small', '[data-action=repeat]', '[data-action=setup]']), []);
    await checkTurningTheDictionary(page, act);
    await checkTheMap(page);
  } finally { await page.close(); }
}
// In a low window as well, every number stays on one line of its round pin, and
// the text and the button of every stop stay between the strips around them.
export async function checkTheMap(page) {
  for (const [width, height] of [[844,390], [932,430], [1366,540], [568,320]]) {
    await page.setViewportSize({width, height});
    assert.deepEqual(await page.evaluate(async () => {
      const {cityStops} = await import('./vocabulary-map.js');
      const frames = async n => { while (n--) await new Promise(requestAnimationFrame); };
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const faults = [];
      await frames(5);
      for (const {id, title} of cityStops) {
        location.hash = '#english-vocabulary/city/' + id;
        for (let wait = 0; document.querySelector('.vw-stop h2')?.textContent !== title; wait++) {
          if (wait > 300) return ['The map did not open at ' + title];
          await frames(1);
        }
        await frames(3);
        const town = box('.vw-town'), copy = box('.vw-stop-copy'), launch = box('.vw-launch');
        if (copy.top < town.top || copy.bottom > launch.top || launch.bottom > town.bottom) faults.push(title);
        for (const pin of document.querySelectorAll('.vw-city-map button b')) {
          const {width, height} = pin.getBoundingClientRect();
          if (Math.abs(width - height) > 1.5) faults.push('Pin ' + pin.textContent);
        }
      }
      return [...new Set(faults)];
    }), [], width + 'x' + height);
  }
}

// Turning the phone counts the rows of the open dictionary again. No word is cut and no line is wasted.
export async function checkTurningTheDictionary(page, act) {
  await act('home');
  await act('browse');
  for (const [width, height] of [[390,844], [740,360], [320,568], [568,320]]) {
    await page.setViewportSize({width, height});
    const list = await page.evaluate(async () => {
      for (let frame = 0; frame < 8; frame++) await new Promise(requestAnimationFrame);
      const rows = document.querySelector('.vw-rows'), style = getComputedStyle(rows);
      return {
        spare:Math.round(rows.getBoundingClientRect().bottom - rows.lastElementChild.getBoundingClientRect().bottom),
        line:parseFloat(style.getPropertyValue('--row')) + parseFloat(style.rowGap),
      };
    });
    assert.ok(list.spare >= 0 && list.spare < list.line, width + 'x' + height + ' ' + JSON.stringify(list));
  }
}

// The sound of a phone can be ready seconds after the tap. By then she may have gone on,
// and the list of recorded words is not downloaded for a question she has left.
async function checkLateSound(browser, base, device) {
  const p = await newSignedInPage(browser, base, { ...device, viewport:{width:568,height:320}, reducedMotion:'reduce', hasTouch:true });
  const act = name => p.locator('.vw-app [data-action="'+name+'"]').click();
  try {
    await p.goto(base+'#english-vocabulary');
    await act('setup');
    await p.locator('.vw-app [data-field="mode"]').selectOption('listen');
    await p.evaluate(() => {
      const {fetch} = window;
      window.soundsWaiting = [];
      window.listsAsked = 0;
      (window.AudioContext || window.webkitAudioContext).prototype.resume = () => new Promise(ready => window.soundsWaiting.push(ready));
      window.fetch = (...request) => {
        if (String(request[0]).endsWith('/pronunciation/index.json')) window.listsAsked++;
        return fetch(...request);
      };
    });
    const soundReady = () => p.evaluate(async () => {
      await import('./english-pronunciations.js');
      window.soundsWaiting.splice(0).forEach(ready => ready());
      await new Promise(done => setTimeout(done));
      return window.listsAsked;
    });
    await act('begin');
    await p.waitForFunction(() => window.soundsWaiting.length);
    await act('pause');
    await p.locator('.vw-app[data-view=home]').waitFor();
    assert.equal(await soundReady(),0,'a question she has left');
    await act('resume');
    await p.locator('.vw-app[data-view=play]').waitFor();
    if (!await p.evaluate(() => window.soundsWaiting.length)) await act('sound');
    await p.waitForFunction(() => window.soundsWaiting.length);
    assert.equal(await soundReady(),1,'the question in front of her');
  } finally {await p.close();}
}

export async function checkVocabulary(browser, base, device = {}) {
  await checkWordsArrival(browser, base, device);
  await checkSideways(browser, base, device);
  await checkOlderBrowser(browser, base, device);
  await checkLateSound(browser, base, device);
  const p = await newSignedInPage(browser, base, { ...device, viewport:{width:320,height:480}, reducedMotion:'reduce', hasTouch:true });
  const errors = [];
  // This check loads the page again right after she turned a card, while the recording of the word
  // is on its way. WebKit writes a line for the request that this cuts off. For a file of our own
  // site an access check cannot fail, so during the reload the line means nothing else.
  const cutOff = /\/assets\/english\/pronunciation\/\S+ due to access control checks\.$/;
  const reload = p.reload.bind(p);
  let leaving = false;
  p.reload = async options => {
    leaving = true;
    try { return await reload(options); } finally { leaving = false; }
  };
  p.on('pageerror', e => { if (!leaving || !cutOff.test(e.message)) errors.push(e.message); });
  const key = 'astromatika.vocabulary.v1';
  const read = () => p.evaluate(k => window.AstroAccounts.load(k),key);
  const receiveOtherProgress = (switchRound = false) => p.evaluate(([key, switchRound]) => {
    const doc = AstroAccounts.load(key);
    doc.stats = { ...doc.stats, rounds:(doc.stats?.rounds || 0) + 1 };
    if (switchRound) {
      const otherId = Object.keys(doc.parked)[0];
      doc.parked[doc.run.id] = doc.run;
      doc.run = doc.parked[otherId];
      delete doc.parked[otherId];
    }
    AstroAccounts.save(key, doc);
    window.dispatchEvent(new CustomEvent('academy-progress-updated', { detail:{ keys:[key], scope:AstroAccounts.scope() } }));
  }, [key, switchRound]);
  const find = name => p.locator('.vw-app [data-action="'+name+'"]');
  const field = name => p.locator('.vw-app [data-field="'+name+'"]');
  const act = async name => {await find(name).click();};
  const wait = name => p.locator('.vw-app[data-view="'+name+'"]').waitFor();
  const submit = async (name,value) => {
    await field(name).fill(value);
    const button=field(name).locator('xpath=ancestor::form').getByRole('button');
    await button.click({timeout:7000}).catch(async err => {
      const details=await button.evaluate(el=>{
        const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
        const r=el.getBoundingClientRect();
        return [el.closest('.vw-app').dataset.view,rect(el),rect(el.closest('.vw-app')),rect(el.closest('main')),rect(document.body),
          [+innerWidth,+innerHeight,window.visualViewport?.height,window.scrollY],document.activeElement?.tagName,
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,100)];
      });
      throw new Error('Atlas form blocked: '+JSON.stringify(details),{cause:err});
    });
  };
  async function keyboard(height) {
    await p.evaluate(value => {
      const vv=window.visualViewport;
      if (value === null) delete vv.height;
      else Object.defineProperty(vv,'height',{configurable:true,get:()=>value});
      vv.dispatchEvent(new Event('resize'));
    },height);
  }
  async function fits() {
    await p.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const clipped = await p.locator('.vw-app').evaluate(app => {
      const inside = app.getBoundingClientRect(), bad=[];
      for (const el of app.querySelectorAll('button:not([disabled]),input,textarea,select,a,.vw-prompt strong,.vw-word strong')) {
        if (el.offsetParent===null) continue;
        const r=el.getBoundingClientRect();
        const x=r.left+r.width/2,y=r.top+r.height/2;
        if (r.top < inside.top-1 || r.bottom > inside.bottom+1 || r.left < inside.left-1 || r.right>inside.right+1 ||
            !el.contains(document.elementFromPoint(x,y))) bad.push([el.textContent.trim(),el.dataset.action,r.y,r.height,inside.y,inside.height,document.elementFromPoint(x,y)?.outerHTML?.slice(0,85)]);
      }
      return bad;
    });
    assert.deepEqual(clipped,[], 'clipped or obstructed atlas controls');
  }
  try {
    await p.goto(base+'#area/english');
    await p.locator('.st-card[href="#english-vocabulary"]').click();
    await wait('home');await fits();
    await act('travel');await wait('play');await fits();
    const homeRun=(await read()).run;
    assert.equal(homeRun.current.mode,'flash');
    await act('flip');await p.locator('.vw-word strong').waitFor();
    await p.reload();await act('resume');await p.locator('.vw-word strong').waitFor();
    assert.equal((await read()).run.current.phase,'revealed');
    await act('card-next');await p.waitForFunction(k=>window.AstroAccounts.load(k)?.run?.index===1,key);
    await act('pause');await act('lists');await act('new-list');
    await submit('name','טיול בכיתה');await wait('list');await fits();
    await act('list-tools');await act('new-entry');await submit('en','moon fox');
    await field('he').fill('שועל יר');
    await receiveOtherProgress();
    assert.equal(await field('he').inputValue(), 'שועל יר');
    assert.ok(await field('he').evaluate(el => el === document.activeElement));
    await submit('he','שועל ירח');await wait('list');
    await act('list-tools');await act('pick-word');await wait('browse');await fits();
    // The marks keep 1001 before 1500 inside a Hebrew option.
    assert.equal(await field('band').locator('option').nth(3).textContent(),'מילים \u20661001–1500\u2069');
    const before=await p.locator('.vw-row').first().getAttribute('data-word');
    await act('next');
    assert.notEqual(await p.locator('.vw-row').first().getAttribute('data-word'),before);
    await field('search').fill('hello');await p.locator('[data-word="word-hello"]').click();await act('choose-list');
    await wait('list');assert.equal(await p.locator('.vw-row').count(),2);
    await p.setViewportSize({width:568,height:320});
    await fits();await act('study-list');await wait('setup');await fits();
    await field('mode').selectOption('type');await act('begin');await wait('play');await fits();
    const run=(await read()).run;
    assert.equal(run.source,'list');assert.deepEqual((await read()).parked[homeRun.id].current.key,homeRun.items[1]);
    const first=run.wordSnapshots.find(w=>w.id===run.current.key);
    await field('answer').tap();await keyboard(108);await fits();
    assert.ok(await p.locator('.vw-prompt strong').isVisible());
    assert.ok(await field('answer').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
    await p.keyboard.insertText(first.en[0]);
    await receiveOtherProgress(true);
    assert.ok(await field('answer').evaluate(el => el === document.activeElement));
    await p.keyboard.insertText(first.en[1]);
    await keyboard(null);
    await p.reload();await act('resume');
    assert.equal(await field('answer').inputValue(),first.en.slice(0,2));
    await submit('answer', first.en.toUpperCase()+'!');
    await p.locator('.vw-word strong').waitFor();await fits();
    await act('advance');await field('answer').waitFor();
    const next=(await read()).run;
    const target=next.wordSnapshots.find(w=>w.id===next.current.key);
    await submit('answer',target.en);
    await act('advance');await wait('results');await fits();
    assert.equal((await read()).last.independent,2);
    assert.equal((await read()).run.id,homeRun.id);
    await act('home');await act('setup');
    await field('mode').selectOption('listen');await act('begin');await wait('play');await fits();
    const listen=(await read()).run;
    assert.equal(listen.current.mode,'listen');
    assert.equal(await p.locator('.vw-prompt strong bdi').count(),0);
    await act('sound');await act('hint');await p.locator('.vw-prompt strong bdi').waitFor();
    const wrong=(listen.current.correctIndex+1)%listen.current.options.length;
    await p.locator('[data-answer="'+wrong+'"]').click();await find('advance').waitFor();
    assert.equal((await read()).run.results[0].assisted,true);
    await fits();
    // The explanation is part of the answer: what she chose, the English word it
    // belongs to, and the word she heard with its own meaning.
    const heard=listen.wordSnapshots.find(w=>w.id===listen.current.key);
    const {vocabulary}=await import('../vocabulary-data.js');
    const why=await p.locator('.vw-chosen').innerText();
    assert.ok(why.includes(listen.current.options[wrong]),why);
    const named=await p.locator('.vw-chosen bdi').innerText();
    assert.ok(vocabulary.some(w=>w.en===named && w.he===listen.current.options[wrong] && w.en!==heard.en),named);
    assert.equal(await p.locator('.vw-lesson .vw-word > bdi').innerText(),heard.en);
    assert.equal(await p.locator('.vw-lesson .vw-word strong').innerText(),heard.he);
    assert.equal(await find('compare').count(),0);
    await act('pause');await act('saved');await p.locator('[data-saved="'+homeRun.id+'"]').click();await wait('play');
    assert.equal((await read()).run.id,homeRun.id);
    await act('pause');await act('lists');await p.locator('[data-list]').first().click();
    await p.locator('[data-word^="custom-"]').click();await act('edit-entry');await submit('en','moon fox');await submit('he','שועל הירח');await wait('list');
    assert.equal(await p.locator('.vw-row').filter({hasText:'שועל הירח'}).count(),1);
    await act('list-tools');await act('rename');await submit('name','מסע ירח');await wait('list');
    await p.locator('[data-word^="custom-"]').click();await act('remove');await wait('list');
    await act('list-tools');await act('confirm-delete');await act('delete');await wait('lists');
    assert.ok(Object.values((await read()).lists)[0].deleted);
    assert.equal(Object.keys((await read()).words).some(k=>k.startsWith('custom-')),true);
    await act('home');await act('setup');
    await field('band').selectOption('1');await field('topic').selectOption('greeting');await field('mode').selectOption('context');
    await act('begin');await wait('play');await fits();
    const contextual=(await read()).run;
    assert.equal(contextual.current.mode,'context');
    assert.ok((await p.locator('.vw-prompt strong').textContent()).includes('____'));
    const clueWord = contextual.wordSnapshots.find(word => word.id === contextual.current.key);
    assert.ok(!(await p.locator('.vw-prompt').innerText()).includes(clueWord.he));
    await p.locator('[data-answer="'+contextual.current.correctIndex+'"]').click();await find('advance').waitFor();
    assert.equal((await read()).run.results[0].assisted,false);
    await act('advance');await act('hint');
    const hinted = (await read()).run;
    const hintedWord = hinted.wordSnapshots.find(word => word.id === hinted.current.key);
    assert.ok((await p.locator('[data-context-gloss]').innerText()).includes(hintedWord.he));
    await p.locator('[data-answer="'+hinted.current.correctIndex+'"]').click();await find('advance').waitFor();
    assert.equal((await read()).run.results.at(-1).assisted,true);
    // Long teacher-written glosses remain fully readable and selectable on a small screen.
    await act('pause');await act('lists');await act('new-list');
    await submit('name','<המסע הארוך>');await wait('list');
    assert.equal(await p.locator('.vw-app h1').textContent(),'<המסע הארוך>');
    await act('list-tools');await act('new-entry');await submit('en','quiet moon path');
    const gloss='שביל שקט על הירח, שחולף ליד שלושה סלעים קטנים ומגיע עד המכתש העגול שליד המחנה שבו מחכה לנו פיפ.';
    await submit('he',gloss);await wait('list');await act('study-list');await field('mode').selectOption('meaning');
    await act('begin');await wait('play');await fits();
    const long=(await read()).run;
    const longAnswer=p.locator('[data-answer="'+long.current.correctIndex+'"]');
    const complete=async () => {
      assert.equal(await longAnswer.innerText(),gloss);
      assert.ok(await longAnswer.evaluate(el => el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1),'the long meaning is cut');
    };
    await complete();
    // With the browser bars open there is no room for four of them, so each gets a page.
    await p.setViewportSize({width:568,height:235});
    await find('choose').waitFor();await fits();
    assert.equal(await p.locator('.vw-app [data-answer]').count(),0);
    assert.equal(await p.locator('.vw-prompt strong bdi').innerText(),'quiet moon path');
    await act('choose');
    for (let i=0;i<long.current.correctIndex;i++) await act('choice-next');
    await fits();await complete();
    await act('read');await find('choose').waitFor();
    await p.setViewportSize({width:568,height:320});
    await longAnswer.click();
    await find('advance').waitFor();await fits();
    assert.equal(await p.locator('.vw-word strong').textContent(),gloss);
    await checkVocabularyBulk(p);
    // A direct entry highlights a stop, and switching districts preserves prior work.
    await p.goto(base+'#english-vocabulary/city/lab');
    await p.locator('.vw-app [data-stop=lab][aria-pressed=true]').waitFor();
    await fits();
    assert.equal(await p.locator('.vw-app [data-stop]').count(),4);
    await p.locator('[data-district="1"]').click();
    await p.locator('[data-stop=park]').click();
    await act('travel');
    await wait('play');
    assert.equal((await read()).run.visit,'park');
    for (let i=0; i<3; i++) {await act('flip');await act('card-next');}
    await find('hint').waitFor();
    assert.equal((await read()).run.current.mode,'listen');
    assert.equal(await p.locator('.vw-app [data-answer]').count(),0);
    await act('hint');
    await p.locator('.vw-app[data-city] .vw-bubble .vw-line').waitFor();
    await fits();
    assert.equal(await p.locator('.vw-app [data-answer]').count(),3);
    assert.equal((await read()).run.current.hinted,true);
    // Travel past the first map window without losing a paused listening prompt.
    await act('pause');await wait('home');
    await p.setViewportSize({width:320,height:480});
    const forward=p.locator('.vw-districts [data-shift="1"]');
    for(let i=2;i<6;i++) {
      await forward.click();
      await p.locator('[data-district="'+i+'"][aria-pressed=true]').waitFor();
      await fits();
    }
    assert.ok(await forward.isDisabled());
    await p.locator('[data-district="5"]').press('ArrowRight');
    await p.locator('[data-stop=bakery]').waitFor();
    await act('resume');await wait('play');
    assert.equal((await read()).run.visit,'park');
    assert.equal((await read()).run.current.hinted,true);
    // The shared player should also reveal listening choices, without a hint.
    await p.locator('[data-answer="'+(await read()).run.current.correctIndex+'"]').click();
    await act('advance');await find('hint').waitFor();
    assert.equal(await p.locator('.vw-app [data-answer]').count(),0);
    await p.locator('academy-header academy-voice .av-play').first().click();
    await p.locator('.vw-app [data-answer]').first().waitFor();
    assert.equal(await p.locator('.vw-app [data-answer]').count(),3);
    assert.equal((await read()).run.current.hinted,false);
    assert.deepEqual(errors,[]);
  } finally {await p.close();}
}
