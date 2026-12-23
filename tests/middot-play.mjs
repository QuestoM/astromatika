import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';
import { middotCards, middotInvitations } from '../middot-cards.js';
import { duoSpeech, oddShapes, openings, radioLine, twists } from '../middot-duo-content.js';
import { PROGRESS_KEYS } from '../progress-merge.js';
import { academyStars } from '../academy-stars.js';

const hub = '#knowledge/middot';
const markerStory = 'mid-dry-marker';

function interactions(touch) {
  return async control => {
    await control.waitFor({state:'visible'});
    if (touch) await control.tap();
    else await control.press('Enter');
  };
}

async function rotate(page,size) {
  await page.setViewportSize(size);
  await page.waitForFunction(width=>Math.abs(visualViewport.width-width)<2,size.width);
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i=0;i<5;i++) await new Promise(requestAnimationFrame);
  });
}

async function reachable(control) {
  const sample = () => control.evaluate(el => {
    const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {ok:r.width>0 && r.height>0 && r.x>=-1 && r.y>=-1 && r.right<=innerWidth+1 &&
      r.bottom<=innerHeight+1 && el.contains(hit),label:el.textContent.trim().slice(0,45),
      rect:[r.left,r.top,r.right,r.bottom].map(Math.round),hit:hit?.className||hit?.tagName};
  });
  // WebKit settles the visual viewport and fitted pages on different frames after rotation.
  let result;
  for (let i=0;i<4;i++) {
    await control.page().evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    result=await sample();
    if (result.ok) return;
  }
  assert.fail('action is clipped or covered: '+JSON.stringify(result));
}

// The one main action of a screen has the same colour in every game.
async function looksLikeMain(control) {
  const [colour,main]=await control.evaluate(el=>{
    const probe=el.ownerDocument.createElement('i');
    probe.style.background='var(--action, #efbf70)';
    el.append(probe);
    const result=[el,probe].map(node=>getComputedStyle(node).backgroundColor);
    probe.remove();
    return result;
  });
  assert.equal(colour,main);
}

async function accountState(page) {
  const docs = await page.evaluate(keys => Object.fromEntries(keys.map(key => [key, AstroAccounts.load(key)])), PROGRESS_KEYS);
  return {stars:academyStars(k => docs[k]).stars, docs};
}

// Compare locally in the actual document. A failing test reports key names
// only, so an authenticated fixture's credentials cannot enter a CI log.
async function rememberStorage(page) {
  await page.evaluate(keys => {
    // Sync can acknowledge the page visit in the background. Account envelopes
    // are compared by their complete logical values separately in accountState.
    const envelopes=new Set(keys.map(k=>'astromatika.profile.'+AstroAccounts.scope()+'.'+k));
    const copy=store=>Object.fromEntries(Object.keys(store).filter(k=>!envelopes.has(k)).map(k=>[k,store.getItem(k)]));
    window.middotTestStores=[copy(localStorage),copy(sessionStorage)];
    window.middotTestEnvelopes=envelopes;
  },PROGRESS_KEYS);
}
async function assertNoChoiceSaved(page) {
  const changed = await page.evaluate(() => [localStorage,sessionStorage].flatMap((store,i) => {
    const expected = window.middotTestStores[i];
    return [...new Set([...Object.keys(expected),...Object.keys(store)])]
      .filter(key => !window.middotTestEnvelopes.has(key) && expected[key] !== store.getItem(key));
  }));
  assert.deepEqual(changed,[], 'reading alternative perspectives writes no local or session record');
}

function observeAudio() {
    localStorage.setItem('astromatika.audio.follow.v1','1');
    const NativeAudio=window.Audio;
    window.middotPlayAttempts=[];
    window.Audio=class extends NativeAudio {
      constructor(...args) {super(...args); window.middotAudio=this;}
      play() {
        window.middotPlayAttempts.push(new URL(this.src || this.currentSrc,location.href).pathname);
        return super.play();
      }
    };
}

async function expectNoAudio(page) {
  // Automatic narration, when enabled, starts on the shared player's 350ms timer.
  await page.waitForTimeout(430);
  assert.deepEqual(await page.evaluate(() => window.middotPlayAttempts),[],
    'an optional perspective never starts sound by itself, even with voice follow enabled');
}
async function listenTo(page, button, cue, click, stopButton=button) {
  const url = await page.evaluate(id => {
    const src = window.AstroVoiceLines?.[id]?.src;
    return src ? new URL(src,location.href).href : null;
  },cue);
  assert.ok(url, 'recorded narration exists for '+cue);
  await click(button);
  await page.waitForFunction(url => {
    const a=window.middotAudio;
    return a && !a.paused && a.currentTime > 0 && a.currentSrc === url;
  },url);
  await click(stopButton);
  assert.ok(await page.evaluate(() => window.middotAudio.paused));
  await page.evaluate(() => {window.middotPlayAttempts=[];});
}

async function findInStory(room, target, click) {
  // Small screens paginate the passage and keep only the current sheet in the DOM.
  for (const direction of [1,-1]) {
    const turn=room.locator('[data-kn-page="'+direction+'"]');
    for (let i=0;i<20;i++) {
      if (await target.first().isVisible()) return target.first();
      if (!await turn.isVisible() || !await turn.isEnabled()) break;
      await click(turn);
    }
  }
  assert.fail('story control/text was unreachable: '+target);
}
async function readBoth(page,room,action,click,landscape,portrait) {
  const story=middotCards.find(c=>c.id===markerStory);
  const choice=i=>room.locator('[data-mdt-choice="'+i+'"]');
  assert.equal(await room.locator('.mdt-primary').count(),0,'going on without a choice is offered quietly');
  await listenTo(page,page.locator('academy-header .av-play:visible').first(),markerStory+'-scene',click);
  for (const i of [0,1]) {
    await click(await findInStory(room,choice(i),click));
    await page.locator('[data-mdt-stage=compare]').waitFor();
    assert.equal(await (await findInStory(room,choice(i),click)).getAttribute('aria-pressed'),'true');
    assert.equal((await (await findInStory(room,room.locator('.mdt-effect'),click)).innerText()).trim(),story.choices[i].response);
    await listenTo(page,page.locator('academy-header .av-play:visible').first(),markerStory+(i?'-b':'-a'),click);
    if (i===0 && landscape) {
      await rotate(page,landscape);
      await reachable(await findInStory(room,choice(1),click));
    }
    await expectNoAudio(page);
  }
  await looksLikeMain(await findInStory(room,action('ask'),click));
  await click(await findInStory(room,action('compare'),click));
  await room.locator('[data-mdt-action=compare]').waitFor({state:'hidden'});
  assert.equal(await room.getAttribute('data-mdt-both'),'true');
  for (const i of [0,1]) {
    const effect=await findInStory(room,room.locator('.mdt-pair[data-mdt-path="'+i+'"] p'),click);
    assert.equal(await effect.innerText(),story.choices[i].response);
    // Each version is heard from its own card, also when the sound was off.
    await page.evaluate(()=>document.querySelector('academy-header .av-mute').click());
    assert.equal(await page.evaluate(()=>AstroVoice.muted),true);
    await listenTo(page,await findInStory(room,action(i?'hear-b':'hear-a'),click),markerStory+(i?'-b':'-a'),click,
      page.locator('academy-header .av-play:visible').first());
  }
  await click(await findInStory(room,action('ask'),click));
  await page.locator('[data-mdt-stage=ask]').waitFor();
  assert.equal(await (await findInStory(room,room.locator('.mdt-reply'),click)).innerText(),story.reply);
  const ending=await findInStory(room,action('practice'),click);
  assert.equal(await ending.innerText(),'לסוף הסיפור');
  await click(ending);
  await page.locator('[data-mdt-stage=practice]').waitFor();
  assert.equal(await (await findInStory(room,room.locator('h1'),click)).innerText(),story.reflection);
  assert.equal(await (await findInStory(room,room.locator('.mdt-practice'),click)).innerText(),story.tryIt);
  await listenTo(page,page.locator('academy-header .av-play:visible').first(),markerStory+'-try',click);
  assert.equal(await action('pass').count(),1,'the end of a story has one way on');
  assert.equal(await action('pass').innerText(),'לסיפור הבא');
  await looksLikeMain(action('pass'));
  if (landscape) {
    await rotate(page,landscape);
    await reachable(await findInStory(room,action('pass'),click));
  }
  await click(await findInStory(room,action('pass'),click));
  await page.locator('[data-mdt-stage=scene]').waitFor();
  assert.notEqual(await room.getAttribute('data-kn-id'),markerStory,'voluntary skip offers a new fictional scene');
  if (landscape) await rotate(page,portrait);
}

// A response held by the test keeps the loading control stable, even on a
// fast localhost connection or when the browser has a previous cached visit.
async function withDelayedReaderCSS(page,enter,inspectLoading) {
  const stylesheet=/\/middot\.css(?:\?|$)/;
  let release, forwarded;
  const blocked=new Promise(resolve=>{release=resolve;});
  const hold=route=>{
    forwarded=blocked.then(()=>route.continue());
    return forwarded;
  };
  await page.route(stylesheet,hold);
  try {
    await Promise.all([page.waitForRequest(stylesheet),enter()]);
    await page.locator('.st-loading [data-mdt-action=exit]').waitFor();
    await inspectLoading();
  } finally {
    release();await forwarded;await page.unroute(stylesheet,hold);
  }
}

async function openColdShelf(page,enter) {
  // On a slow connection the old layout paginated unstyled Hebrew into 242
  // sheets and briefly put the word "מה" alone on the child's first screen.
  await withDelayedReaderCSS(page,enter,async()=>{
    assert.equal(await page.locator('[data-mdt-stage=library] .kn-passage:visible').count(),0,
      'a cold start never presents unstyled pages as the story library');
    assert.equal(await page.locator('.st-loading [data-mdt-action=exit]').getAttribute('href'),'#knowledge',
      'a cold shelf returns to the regular knowledge hub');
  });
  await page.locator('[data-mdt-stage=library] [data-mdt-card]').first().waitFor();
}

async function checkConsent(page,base,room,click) {
  // One character tries a voice in a private recording. Hearing the example
  // never implies permission to send that recording to the group.
  await page.goto(base+hub+'/mid-voice-sample');
  await room.locator('[data-mdt-action=ask]').waitFor();
  const before=await accountState(page);
  await click(await findInStory(room,room.locator('[data-mdt-action=ask]'),click));
  const reply=await findInStory(room,room.locator('.mdt-reply'),click);
  assert.match(await reply.innerText(),/ההקלטה.*בינינו/);
  await click(room.locator('[data-mdt-action=exit]'));
  await page.locator('[data-mdt-stage=library]').waitFor();
  assert.deepEqual(await accountState(page),before,'consent and leaving a story are never scored');
}

async function checkTogether(page,base,click,landscape,touch) {
  await page.goto(base+hub+'/together');
  const mapLink=page.locator('a[href="'+hub+'/together/map"]');
  if(landscape)await rotate(page,landscape);
  await reachable(mapLink);
  await click(mapLink);
  const board=side=>page.locator('[data-duo-board="'+side+'"]');
  const step=name=>page.locator('[data-duo="'+name+'"]');
  await board('original').waitFor();
  const original=await board('original').locator('[role=img]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
  await rememberStorage(page);
  const before=await accountState(page);
  await click(step('pass'));
  const tiles=page.locator('[data-duo-cell]');
  assert.equal(await tiles.count(),4);
  assert.equal(await board('original').isVisible(),false, 'second partner builds from the description');
  const boxes=await tiles.evaluateAll(els=>els.map(el=>{
    const r=el.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)];
  }));
  assert.ok(boxes[0][0]<boxes[1][0] && boxes[0][1]===boxes[1][1] && boxes[0][1]<boxes[2][1],
    'the first two cells form the visually left-to-right top row');
  const circle=original.findIndex(s=>s.includes('עיגול')), triangle=original.findIndex(s=>s.includes('משולש'));
  assert.ok(circle>=0 && triangle>=0 && circle!==triangle);
  await click(tiles.nth(triangle));await click(tiles.nth(circle));
  await click(step('compare'));
  if (landscape) await rotate(page,landscape);
  for (const side of ['original','copy']) {await board(side).waitFor();await reachable(board(side));}
  assert.deepEqual(await board('original').locator('[role=img]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label'))),original);
  const copy=await board('copy').locator('[role=img]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
  assert.ok(copy[triangle].includes('עיגול') && copy[circle].includes('משולש'),'both chosen cells appear in the partner’s map');
  assert.equal(await page.locator('[data-duo-cue]').getAttribute('data-duo-cue'),'map-look-swap');
  assert.equal(await page.locator('[data-duo-prompt]').innerText(),duoSpeech['map-look-swap'][1]);
  await reachable(step('again'));
  await click(step('again'));
  await board('original').waitFor();
  assert.equal(await board('copy').isVisible(),false);
  assert.notDeepEqual(await board('original').locator('[role=img]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label'))),original);
  await click(step('pass'));
  assert.equal(await step('compare').isVisible() && await step('compare').isEnabled(),false,
    'another round begins with no tiles selected');
  await assertNoChoiceSaved(page);
  assert.deepEqual(await accountState(page),before,'cooperative play has no graded evidence');

  await page.goto(base+hub+'/together/odd');
  const pick=i=>page.locator('[data-duo-pick="'+i+'"]');
  if (!touch) {
    // The pointer still lies where the first player pressed. The same drawer
    // opens under it for the second player, who must not learn which one it was.
    const box=await pick(2).boundingBox(), x=box.x+box.width/2, y=box.y+box.height/2;
    // Buttons change colour over a moment, so look once that has ended.
    const looks=async()=>{
      await page.waitForTimeout(350);
      return page.locator('[data-duo-pick]').evaluateAll(els=>new Set(els.map(el=>{
        const style=getComputedStyle(el);
        return [style.borderTopColor,style.boxShadow,style.backgroundColor,style.outlineStyle].join();
      })).size);
    };
    await page.mouse.move(x,y);
    assert.equal(await looks(),2,'a stamp answers to the pointer');
    await page.mouse.click(x,y);
    await page.locator('[data-duo-cue=odd-second]').waitFor();
    assert.equal(await looks(),1,'nothing on the second turn marks the first choice');
    await page.mouse.move(x+12,y);
    assert.equal(await looks(),2,'the pointer works as usual once it moves');
    await page.goto(base+hub+'/together');
    await page.goto(base+hub+'/together/odd');
    await page.locator('[data-duo-cue=odd-first]').waitFor();
  }
  for (const [a,b,cue] of [[1,1,'odd-look-same'],[1,3,'odd-look']]) {
    await click(pick(a));await click(pick(b));
    assert.equal(await page.locator('[data-duo-cue]').getAttribute('data-duo-cue'),cue);
    assert.equal(await page.locator('[data-duo-prompt]').innerText(),duoSpeech[cue][1]);
    if(a!==b) {
      await click(step('ideas'));
      assert.equal(await page.locator('[data-duo-cue]').getAttribute('data-duo-cue'),'odd-inspect');
      const selected=page.locator('[data-duo=read-shape][data-shape="'+b+'"]');
      await reachable(selected);
    }
    await click(step('again'));
  }
  await page.goto(base+hub+'/together/radio');
  await click(pick(1));
  const turn=2,expected=radioLine(1,turn);
  assert.equal(await pick(turn).innerText(),expected.text,'the twist belongs to the chosen opening');
  await click(pick(turn));
  assert.deepEqual(await page.locator('.duo-script strong').allInnerTexts(),[radioLine(1).text,expected.text]);
  await listenTo(page,page.locator('[data-duo=read][data-line="1"]'),expected.id,click,
    page.locator('academy-header .av-play:visible').first());
  // The bulletin goes on air whole: the opening, and then the twist.
  const lit=line=>page.locator('[data-duo-line="'+line+'"][data-on-air]');
  const recordings=await page.evaluate(ids=>ids.map(id=>new URL(AstroVoiceLines[id].src,location.href).pathname),
    [radioLine(1).id,expected.id]);
  await looksLikeMain(step('air'));
  await click(step('air'));
  await lit(0).waitFor();
  await page.waitForFunction(()=>window.middotAudio.currentTime>0 && window.middotAudio.duration>0);
  await page.evaluate(()=>{window.middotAudio.currentTime=window.middotAudio.duration-.1;});
  await lit(1).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.middotPlayAttempts),recordings);
  await click(page.locator('academy-header .av-play:visible').first());
  await page.waitForFunction(()=>window.middotAudio.paused && !document.querySelector('[data-on-air]'));
  // With the sound off, the light alone moves over the lines for reading aloud.
  await page.evaluate(()=>{document.querySelector('academy-header .av-mute').click();window.middotPlayAttempts=[];});
  await click(step('air'));
  await lit(0).waitFor();
  await lit(1).waitFor();
  assert.deepEqual(await page.evaluate(()=>[AstroVoice.muted,window.middotPlayAttempts]),[true,[]]);
  await page.evaluate(()=>AstroVoice.enableSound());
  assert.deepEqual(await accountState(page),before,'co-writing a story and choosing shapes do not award points');
}

// Two players may share a small phone, an upright tablet or a wide screen.
// Every stage has to lie whole on its table, with the longest words there are.
async function checkTables(browser,base) {
  const windows=[[390,844],[390,664],[360,640],[320,568],[768,1024],[1024,1366],[1280,650],[1920,1080],[844,390],[568,320]];
  const page=await newSignedInPage(browser,base,{viewport:{width:390,height:664},hasTouch:true,reducedMotion:'reduce'});
  const lies=async stage=>{
    await page.locator('[data-duo-stage="'+stage+'"]').waitFor();
    for (const [width,height] of windows) {
      await page.setViewportSize({width,height});
      const problems=await page.evaluate(async()=>{
        for (let i=0;i<3;i++) await new Promise(requestAnimationFrame);
        const box=el=>el?.getBoundingClientRect(), found=[], name=el=>el.getAttribute('class')||el.tagName;
        const table=document.querySelector('.duo-play'), paper=document.querySelector('.duo-paper');
        const inside=(el,frame)=>{
          const a=box(el), b=box(frame);
          return !a.width || a.left>=b.left-1 && a.right<=b.right+1 && a.top>=b.top-1 && a.bottom<=b.bottom+1;
        };
        for (const el of table.querySelectorAll('div,figure,button,b,strong,small,figcaption')) if (!inside(el,table)) found.push('off the table '+name(el));
        const around=[...document.querySelectorAll('.duo-paper>header>*,.duo-actions>*')];
        for (const el of around) if (!inside(el,paper)) found.push('off the page '+name(el));
        const boxes=[table,...around].map(box).filter(r=>r.width);
        boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>{
          if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1) found.push('parts overlap');
        }));
        const root=document.documentElement;
        if (root.scrollWidth>innerWidth+1 || root.scrollHeight>innerHeight+1) found.push('the page scrolls');
        return found;
      });
      assert.deepEqual(problems,[],stage+' at '+width+'x'+height);
    }
    await page.setViewportSize({width:390,height:664});
  };
  const longest=(items,words=line=>line)=>items.map((_,i)=>i).sort((a,b)=>words(items[b]).length-words(items[a]).length)[0];
  const tap=selector=>page.locator(selector).tap();
  try {
    await page.goto(base+hub+'/together');
    await lies('hall');
    await page.goto(base+hub+'/together/map');
    await lies('show');
    await tap('[data-duo=pass]');
    await tap('[data-duo-cell="0"]');
    await lies('place');
    await tap('[data-duo-cell="3"]');
    await tap('[data-duo=compare]');
    await lies('look');
    await page.goto(base+hub+'/together/odd');
    const wordy=longest(oddShapes,shape=>shape.why);
    await tap('[data-duo-pick="'+wordy+'"]');
    await lies('second');
    await tap('[data-duo-pick="'+wordy+'"]');
    await tap('[data-duo=ideas]');
    await lies('look');
    await page.goto(base+hub+'/together/radio');
    await lies('first');
    const opening=longest(openings);
    await tap('[data-duo-pick="'+opening+'"]');
    await lies('second');
    await tap('[data-duo-pick="'+longest(twists[opening])+'"]');
    await lies('look');
  } finally {await page.close();}
}

// The picture of a story keeps her company for as long as it fits with the words.
// It leaves before they are broken into pages, and no line is ever cut.
async function checkPicture(browser,base) {
  const page=await newSignedInPage(browser,base,{viewport:{width:390,height:844},locale:'he-IL',reducedMotion:'reduce'});
  const words=story=>(story.scene+story.question+story.choices.map(c=>c.label+c.response).join('')).length;
  const room=page.locator('.mdt-room'), click=interactions(false);
  const lies=async(story,stage)=>{
    for (const [width,height] of [[320,480],[320,568],[375,667],[844,390],[1280,650],[390,844]]) {
      await page.setViewportSize({width,height});
      const sheet=await page.evaluate(async()=>{
        for (let i=0;i<6;i++) await new Promise(requestAnimationFrame);
        const box=document.querySelector('.kn-window').getBoundingClientRect();
        return {
          paged:!document.querySelector('.kn-page-nav').hidden,
          picture:document.querySelector('.mdt-art').getBoundingClientRect().height,
          cut:[...document.querySelectorAll('.kn-passage :is(h1,h2,p,button)')].filter(el=>{
            const own=el.getBoundingClientRect();
            return own.height && (own.top<box.top-2 || own.bottom>box.bottom+2);
          }).map(el=>el.textContent.slice(0,24)),
        };
      });
      const where=story.id+' '+stage+' at '+width+'×'+height;
      assert.deepEqual(sheet.cut,[],'every line of '+where+' is whole');
      if (width<height) assert.ok(!sheet.paged || !sheet.picture,'the words of '+where+' come before the picture');
      assert.ok(!sheet.picture || sheet.picture>80,'the picture of '+where+' is a picture and not a strip');
      if (height===650 || height===844) assert.ok(sheet.picture,'the picture stays with '+where);
    }
  };
  try {
    await page.goto(base+hub);
    for (const story of [middotCards.find(card=>card.id===markerStory),middotCards.reduce((a,b)=>words(a)>=words(b)?a:b)]) {
      await page.goto(base+hub+'/'+story.id);
      await page.locator('.mdt-room[data-kn-id="'+story.id+'"][data-mdt-stage=scene]').waitFor();
      await lies(story,'scene');
      for (const [target,stage] of [['[data-mdt-choice="0"]','compare'],['[data-mdt-action=compare]','both'],
        ['.mdt-forward [data-mdt-action=ask]','ask'],['[data-mdt-action=practice]','practice']]) {
        await click(await findInStory(room,room.locator(target),click));
        await lies(story,stage);
      }
    }
  } finally {await page.close();}
}

async function openNotebook(page,base,area) {
  await page.goto(base+'#'+area+'/notebook');
  const slot=page.locator('[data-mid-slot="'+area+'"]');
  await slot.waitFor({state:'attached'});
  await page.evaluate(async () => {
    await Promise.all([customElements.whenDefined('middot-invitation'),import('./middot-cards.js'),document.fonts.ready]);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  return slot;
}

async function rapidReopen(tab, modal, touch, click) {
  // Native dismissal restores the invitation button before the browser dispatches
  // "close" on a later frame. Re-activate that same real button in between.
  await modal.evaluate(previous => {
    const trigger=document.querySelector('[data-mid-invite]');
    window.middotReopenResult=null;
    const observer=new MutationObserver(() => {
      if (previous.open) return;
      observer.disconnect();
      trigger.click();
      const current=document.querySelector('dialog[data-mid-invitation-dialog][open]');
      const reopened=Boolean(current && current !== previous);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        window.middotReopenResult={
          reopened, staysOpen:Boolean(current?.open && current.isConnected),
          dialogs:document.querySelectorAll('dialog[data-mid-invitation-dialog][open]').length,
        };
      }));
    });
    observer.observe(previous,{attributes:true,attributeFilter:['open']});
  });
  if (touch) await click(modal.locator('[data-mid-close]'));
  else await tab.keyboard.press('Escape');
  await tab.waitForFunction(()=>window.middotReopenResult !== null);
  assert.deepEqual(await tab.evaluate(()=>window.middotReopenResult),
    {reopened:true,staysOpen:true,dialogs:1},'an immediate second activation opens and keeps exactly one fresh invitation');
}

async function checkInvites(main,base,pref,touch) {
  const context=main.context(), tab=await context.newPage();
  const click=interactions(touch), errors=[];
  const observeTab=p=>{p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(p.url()+'\n'+e.stack));};
  observeTab(tab);
  let fresh;
  try {
    await tab.bringToFront();
    await tab.addInitScript(observeAudio);
    await tab.goto(base+'#times/play/daily');
    await tab.locator('[data-mt-answer]').waitFor();
    assert.equal(await tab.locator('[data-mid-invite],[data-mid-slot],[data-mid-invitation-dialog]').count(),0,
      'an unanswered timed exercise never offers or opens a reflection');
    const slot=await openNotebook(tab,base,'physics');
    const invite=slot.locator('[data-mid-invite]');
    await invite.waitFor(); await reachable(invite);
    assert.match(await invite.innerText(), /סיפור/, 'the optional action describes a story, not an unrelated task');
    const modal=tab.locator('dialog[data-mid-invitation-dialog][open]');
    assert.equal(await modal.count(),0,'the contextual invitation starts as an optional button');
    await click(invite);
    await modal.waitFor();
    assert.match(await modal.locator('.mdi-choice').innerText(), /שתי דרכים/);
    assert.match(await modal.locator('[data-mid-story]').innerText(), /לבחור/);
    await tab.evaluate(()=>{window.middotPlayAttempts=[];});
    await expectNoAudio(tab);
    const contextId=await slot.getAttribute('data-mid-context');
    const inArea=middotInvitations.filter(v=>v.area==='physics');
    const situation=modal.locator('[data-mid-situation]');
    assert.deepEqual(new Set(await situation.locator('option').evaluateAll(opts=>opts.map(o=>o.value))),
      new Set(inArea.map(item=>item.context)));
    const afterHelp=inArea.find(v=>v.context==='after-help');
    await situation.selectOption(afterHelp.context);
    const selectedStory=middotCards.find(item=>item.id===afterHelp.card);
    assert.equal(await modal.locator('h2').innerText(),selectedStory.title,'the invitation introduces the fictional event');
    assert.equal(await situation.locator('option:checked').innerText(),selectedStory.setting,'situations are named by their fictional setting');
    assert.equal(await modal.locator('.mdi-text').innerText(),afterHelp.text);
    assert.equal(new URL(await modal.locator('[data-mid-story]').getAttribute('href'),tab.url()).hash,hub+'/'+afterHelp.card);
    await expectNoAudio(tab);
    await situation.selectOption(contextId);
    const cue=inArea.find(v=>v.context===contextId);
    assert.equal(await modal.locator('.mdi-text').innerText(),cue.text);
    await listenTo(tab,modal.locator('.av-play'),cue.id,click);
    await rapidReopen(tab,modal,touch,click);
    if (touch) await click(modal.locator('[data-mid-close]')); else await tab.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.ok(await invite.evaluate(el=>el===document.activeElement),'closing returns focus to the offering activity');
    await click(invite);
    const preferences=() => ({follow:AstroVoice.follow,muted:AstroVoice.muted,crew:window.AstroCrew?.quietMode()});
    const originalPreferences=await tab.evaluate(preferences);
    await click(modal.locator('[data-mid-quiet]'));
    await modal.waitFor({state:'hidden'});
    assert.equal(await invite.isVisible(),false);
    assert.deepEqual(await tab.evaluate(preferences),originalPreferences,'reminder choice is independent of all voice and crew preferences');
    await main.bringToFront();
    await main.goto(base+hub);
    await pref.waitFor();
    assert.equal(await pref.isChecked(),false,'quiet setting survives navigation and propagates between tabs');
    const quietAccount=await accountState(main);
    await main.goto(base+hub+'/'+markerStory);
    await main.locator('[data-mdt-stage=scene]').waitFor();
    const quietRoom=main.locator('.mdt-room');
    await click(await findInStory(quietRoom,quietRoom.locator('[data-mdt-choice="1"]'),click));
    await main.locator('[data-mdt-stage=compare]').waitFor();
    assert.deepEqual(await accountState(main),quietAccount,'reading a story while invitations are off never changes progress');
    await main.goto(base+hub);await pref.waitFor();
    assert.equal(await pref.isChecked(),false,'opening a story by choice does not re-enable invitations');
    fresh=await context.newPage();
    observeTab(fresh);
    await fresh.bringToFront();
    const inFresh=interactions(touch);
    await openNotebook(fresh,base,'astronomy');
    assert.equal(await fresh.locator('[data-mid-invite]:visible').count(),0,'disabled even in a fresh tab');
    await main.bringToFront();
    if (touch) await pref.tap(); else await pref.press('Space');
    assert.equal(await pref.isChecked(),true);
    await main.reload();await pref.waitFor();assert.equal(await pref.isChecked(),true);
    await tab.bringToFront();
    await tab.reload();
    await openNotebook(tab,base,'astronomy');
    assert.equal(await tab.locator('[data-mid-invite]:visible').count(),0,'reenabling keeps the one-per-tab cap across areas');
    await fresh.bringToFront();
    await fresh.reload();
    const other=fresh.locator('[data-mid-invite]');
    await other.waitFor();
    await inFresh(other);
    const story=fresh.locator('[data-mid-story]');
    const href=await story.getAttribute('href');
    await withDelayedReaderCSS(fresh,()=>inFresh(story),async()=>{
      const loadingBack=fresh.locator('.st-loading [data-mdt-action=exit]');
      await reachable(loadingBack);
      assert.equal(await loadingBack.getAttribute('href'),'#astronomy/notebook',
        'an invitation preserves the originating notebook before the reader stylesheet arrives');
    });
    assert.equal(new URL(fresh.url()).hash,href);
    const back=fresh.locator('[data-mdt-stage=scene] [data-mdt-action=exit]');
    await back.waitFor();
    assert.equal(await back.getAttribute('href'),'#astronomy/notebook');
    // At the end of a break, the way back to her own game is the main one.
    const freshRoom=fresh.locator('.mdt-room');
    await inFresh(await findInStory(freshRoom,freshRoom.locator('[data-mdt-action=ask]'),inFresh));
    await inFresh(await findInStory(freshRoom,freshRoom.locator('[data-mdt-action=practice]'),inFresh));
    const home=fresh.locator('[data-mdt-stage=practice] [data-mdt-action=exit]');
    assert.equal(await home.getAttribute('href'),'#astronomy/notebook');
    await looksLikeMain(home);
    assert.equal(await freshRoom.locator('.mdt-primary').count(),1);
    await inFresh(home);
    await fresh.waitForURL('**/#astronomy/notebook');
    await openNotebook(fresh,base,'astronomy');
    assert.deepEqual(errors,[]);
    assert.equal(await fresh.locator('[data-mid-invite]:visible').count(),0);
  } finally {await tab.close(); await fresh?.close();}
}

export async function checkMiddot(browser, base, device = {}, landscape) {
  const portrait = device.viewport || {width:1100,height:760};
  const page = await newSignedInPage(browser,base,{...device,viewport:portrait,locale:'he-IL',reducedMotion:'reduce'});
  await page.addInitScript(observeAudio);
  const click = interactions(device.hasTouch);
  const errors=[];
  page.on('pageerror',e=>errors.push(page.url()+'\n'+e.stack));
  page.setDefaultTimeout(12000);
  const room = page.locator('.mdt-room'), stage = name => page.locator('[data-mdt-stage="'+name+'"]');
  const action = name => room.locator('[data-mdt-action="'+name+'"]');
  const pref = page.locator('input[data-mid-preference]');
  try {
    // The hall may ask for the room before she does, so its stylesheet is held
    // back from the start.
    await openColdShelf(page,async()=>{
      await page.goto(base+'#knowledge');
      const door=page.locator('a[href="'+hub+'"]');
      if (landscape) await rotate(page,landscape);
      await reachable(door);
      await click(door);
    });
    if (landscape) await rotate(page,portrait);
    await stage('library').waitFor();
    assert.equal(await room.getAttribute('dir'),'rtl');
    assert.equal(await room.locator('h1').innerText(),'מה קרה אחר כך?');
    const shelf=room.locator('select[data-mdt-filter]');
    assert.deepEqual(await shelf.locator('option').evaluateAll(items=>items.map(item=>item.value).sort()),
      ['all','home','outdoors','road','school','studio'],'browse by a place in the story');
    await shelf.selectOption('school');
    const storyLink=await findInStory(room,room.locator('[data-mdt-card="'+markerStory+'"]'),click);
    assert.equal(await storyLink.getAttribute('href'),hub+'/'+markerStory);
    await click(storyLink);
    await stage('scene').waitFor();
    await click(action('exit'));
    await stage('library').waitFor();
    assert.equal(await shelf.inputValue(),'school','a story leads back to the shelf it came from');
    assert.ok(await room.locator('[data-mdt-card="'+markerStory+'"]').isVisible(),'and to its place on that shelf');
    await shelf.selectOption('all');
    // A first visit has one clear thing to do, on every size of screen.
    await looksLikeMain(action('today'));
    await reachable(action('today'));
    if (landscape) {
      await rotate(page,landscape);
      await reachable(room.locator('[data-mdt-action=together]'));
      await reachable(pref);
      await rotate(page,portrait);
    }
    assert.equal(await pref.isChecked(),true, 'a fresh account may receive one quiet invitation');
    await page.goto(base+hub+'/'+markerStory);
    await stage('scene').waitFor();
    const baseline = await accountState(page);
    // Switching the sound off and on again leaves this setting as it is here.
    await page.evaluate(()=>AstroVoice.enableSound());
    await rememberStorage(page);
    assert.equal(await page.evaluate(()=>AstroVoice.follow),true);
    await page.evaluate(()=>{window.middotPlayAttempts=[];});
    await expectNoAudio(page);
    // Read both perspectives on the same fictional situation. Moving between
    // the views must be possible without selecting a "correct" perspective.
    await readBoth(page,room,action,click,landscape,portrait);
    await assertNoChoiceSaved(page);
    const finished = await accountState(page);
    assert.equal(finished.stars,baseline.stars);
    assert.deepEqual(finished.docs,baseline.docs,'all learning records stay independent of perspective or pass');
    await checkConsent(page,base,room,click);
    await checkTogether(page,base,click,landscape,device.hasTouch);
    if (!landscape) {
      await checkTables(browser,base);
      await checkPicture(browser,base);
    }
    await checkInvites(page,base,pref,device.hasTouch);
    assert.deepEqual(errors,[]);
    console.log('Verified voluntary middot perspectives, quiet prompts, sign-in scope and unchanged learning evidence');
  } finally {await page.close();}
}
