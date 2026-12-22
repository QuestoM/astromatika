import assert from 'node:assert/strict';
import { editions } from '../dialogue-catalog.js';
import { deliveryKey, updateAttempt } from '../dialogue-dispatch.js';

// The page takes in a new window height with the resize event, and a browser may
// hold that event until its next frame. Until then the room keeps its old height.
// A check that builds a screen and measures it in one go starts after that.
async function resize(page,viewport) {
  await page.setViewportSize(viewport);
  await page.waitForFunction(height=>innerHeight===height &&
    document.documentElement.style.getPropertyValue('--visible-height')===window.visualViewport.height+'px',viewport.height);
}

// Every message, its sender and every answer stay on their own paper, in all
// 48 deliveries and in the extra practice of each, in the narrowest windows.
export async function checkMessagesFit(page) {
  for (const viewport of [{width:320,height:568},{width:568,height:320}]) {
    await resize(page,viewport);
    assert.deepEqual(await page.evaluate(async key=>{
      const {mountDispatch} = await import('./dialogue-express.js');
      const {districts} = await import('./dialogue-deliveries.js');
      const {openStory} = await import('./dialogue-stories.js');
      const host = document.querySelector('#content'), saved = window.AstroAccounts.load(key), spilled = [];
      const measure = name => {
        const page = host.querySelector('.dx-window').getBoundingClientRect();
        for (const el of host.querySelectorAll('.dx-caller strong,.dx-message,.dx-choice [data-send]')) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const text = range.getBoundingClientRect(), box = el.getBoundingClientRect();
          if (text.left<box.left-1 || text.right>box.right+1 || box.left<page.left || box.right>page.right)
            spilled.push(name+' '+el.textContent.trim());
        }
      };
      window.AstroAccounts.save(key,{});
      for (const {id,jobs} of districts) {
        await openStory('en',id);
        for (let i=1; i<=jobs.length; i++) {
          const leave = mountDispatch(host,['en','express',id]);
          host.querySelector('[data-hint]')?.click();
          measure(id+' '+i);
          host.querySelector('.dx-choice[data-guided] [data-send]').click();
          host.querySelector('[data-extra]').click();
          measure(id+' '+i+' extra');
          leave();
        }
      }
      window.AstroAccounts.save(key,saved);
      return spilled;
    },'astromatika.dialogue.v1'),[],viewport.width+' wide');
  }
}

// The end of a district keeps its stamp, its words and its buttons on the
// card, also in the low window of a laptop. The help she had is still listed.
export async function checkEndingFits(page) {
  const helped = i => ['hint','sent'].reduce((job,action)=>updateAttempt(job,i,action,1),updateAttempt(undefined,i,'start',1));
  const routes = {en:Object.fromEntries(Array.from({length:8},(_,i)=>[deliveryKey('scoop',i),helped(i)]))};
  for (const viewport of [{width:1366,height:640},{width:1280,height:600},{width:320,height:568},{width:568,height:320}]) {
    await resize(page,viewport);
    assert.deepEqual(await page.evaluate(async ([key,routes])=>{
      const {mountDispatch} = await import('./dialogue-express.js');
      const {openStory} = await import('./dialogue-stories.js');
      const host = document.querySelector('#content'), saved = window.AstroAccounts.load(key);
      window.AstroAccounts.save(key,{routes});
      await openStory('en','scoop');
      const leave = mountDispatch(host,['en','express','scoop']);
      host.querySelector('[data-hint]').click();
      host.querySelector('.dx-choice[data-guided] [data-send]').click();
      host.querySelector('[data-next]').click();
      for (const motion of document.getAnimations()) motion.finish();
      const final = host.querySelector('.dx-final'), card = final.getBoundingClientRect();
      const cut = [...host.querySelectorAll('.dx-stamp,.dx-done>*')].filter(el=>{
        const box = el.getBoundingClientRect();
        return box.top<card.top || box.bottom>card.bottom || box.left<card.left || box.right>card.right;
      }).map(el=>el.textContent.trim());
      if (final.scrollHeight>final.clientHeight) cut.push(final.scrollHeight-final.clientHeight+' too tall');
      // What the card measured, so that a failure seen in one engine only explains itself.
      if (cut.length) {
        const box = el => { const {width,height} = el.getBoundingClientRect(); return Math.round(width)+'x'+Math.round(height); };
        const post = final.closest('.dx-post'), style = getComputedStyle(post);
        cut.push('window '+innerWidth+'x'+innerHeight+', room '+box(host)+', card '+box(final)+', stamp '+box(host.querySelector('.dx-stamp svg'))+
          ', --stamp '+style.getPropertyValue('--stamp')+', --tap '+style.getPropertyValue('--tap')+', laid as a '+getComputedStyle(final).flexDirection+
          ', parts '+[...host.querySelectorAll('.dx-stamp,.dx-done>*')].map(box).join(' ')+', header '+box(post.querySelector('header'))+
          ', letters '+getComputedStyle(final).fontSize+' '+document.fonts.status);
      }
      leave();
      window.AstroAccounts.save(key,saved);
      return cut;
    },['astromatika.dialogue.v1',routes]),[],viewport.width+' by '+viewport.height);
  }
}

export async function checkDialogue(page,base,portrait,landscape) {
  const tap = selector => page.locator(selector).first().tap();
  const active = () => page.evaluate(()=>window.AstroVoice.active);
  const muted = () => page.evaluate(()=>window.AstroVoice.muted);
  const lit = () => page.locator('.dt-lit,.dt-speaking,.dt-yours').count();
  const visible = async selector => {
    await page.locator(selector).first().waitFor();
    await page.waitForFunction(s=>{
      const el = document.querySelector(s);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      // Only measure actual content. Speech bubble tails extend outside the box.
      const fits = rect => rect.left >= 0 && rect.top >= 0 &&
        rect.right <= innerWidth+1 && rect.bottom <= innerHeight+1;
      return fits(r) && [...el.querySelectorAll('button:not([hidden]), a, p')].every(child => {
        const box = child.getBoundingClientRect();
        return fits(box) && (!el.open || box.bottom <= r.bottom);
      });
    },selector);
  };
  await page.goto(base+'#area/english');
  await visible('[data-map-lang=it]');
  await tap('[data-map-lang=en]');
  for (const mode of ['only','mixed']) {
    const count = await page.locator('[data-shelf="'+mode+'"] .ja-book-count').textContent();
    assert.equal(Number(count), editions(mode).length);
  }
  await tap('[data-shelf=only]');
  await visible('.dt-library');
  assert.equal(await page.locator('.dt-volume').count(),Math.min(4,editions('only').length));
  // Choosing a book needs none of the books.
  assert.deepEqual(await page.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name)
    .filter(name=>/dialogue-(?:runway|midnight|scoop|frame|radio|balloon|books|reader|express|times|words)[\w-]*\.js/.test(name))),[]);
  await tap('.dt-modes [data-express]');
  await visible('.dx-post[data-mode=map]');
  // Sideways the way to begin has to be there too, without knowing the map.
  await page.setViewportSize(landscape);
  await visible('.dx-splash');
  await visible('.dx-splash .dx-gold');
  await page.setViewportSize(portrait);
  await visible('.dx-splash');
  await tap('.dx-station[data-place=scoop]');
  await visible('.dx-work');
  if (!await page.locator('.dx-choice[data-guided]').count()) await tap('[data-hint]');
  // Reading the message and hearing it are two choices. Only a button that
  // says so turns the sound back on.
  await tap('academy-header .av-mute');
  await tap('.dx-inbox [data-audio]');
  assert.equal(await muted(),true);
  assert.equal(await active(),false);
  await tap('.dx-belt [data-sound]');
  assert.equal(await muted(),false);
  await visible('.dx-belt [data-slow]');
  if (!await page.locator('.dx-choice[data-bounced]').count()) {
    const wrong = page.locator('.dx-choice:not([data-guided]) [data-send]:enabled').first();
    const item = (await wrong.getAttribute('aria-label'))?.replace('לשלוח ','');
    await wrong.tap();
    await visible('.dx-choice[data-bounced]');
    if (item) assert.ok((await page.locator('.dx-hint').innerText()).includes('שלחת ״'+item+'״'),'The answer does not say what came back');
  }
  await visible('.dx-choice[data-bounced]');
  await tap('.dx-choice[data-guided] [data-send]');
  await visible('.dx-receipt');
  // What she sent for is explained in Hebrew once it has arrived.
  assert.match(await page.locator('.dx-receipt [data-audio] small').innerText(),/[א-ת]/);
  assert.match(await page.locator('[data-open-story]').getAttribute('href'),/^#dialogue\/en\/scoop\/\d+$/);
  const deliveries=()=>page.evaluate(()=>JSON.stringify(window.AstroAccounts.load('astromatika.dialogue.v1')?.routes));
  const earned=await deliveries();
  const original=await page.locator('[data-audio]').innerText();
  await tap('.dx-receipt [data-extra]');
  await visible('.dx-post[data-practicing] .dx-work');
  const extra=await page.locator('.dx-work h2').innerText();
  await tap('[data-hint]');
  await tap('.dx-choice:not([data-guided]) [data-send]');
  await visible('.dx-choice[data-bounced]');
  await tap('.dx-choice[data-guided] [data-send]');
  await visible('.dx-post[data-practicing] .dx-receipt');
  await tap('[data-extra]');
  assert.notEqual(await page.locator('.dx-work h2').innerText(),extra);
  await tap('[data-end-practice]');
  await visible('.dx-receipt');
  assert.equal(await page.locator('[data-audio]').innerText(),original);
  assert.equal(await deliveries(),earned);
  await tap('[data-extra]');
  await tap('[data-hint]');
  await tap('.dx-choice[data-guided] [data-send]');
  await tap('[data-next]');
  await visible('.dx-post:not([data-practicing])');
  if (!await page.locator('.dx-final').count()) assert.notEqual(await page.locator('[data-audio]').innerText(),original);
  // Four parcels later the same district asks for answers. A reply in two
  // languages reads as one sentence, not as a column for every word.
  const route = Object.fromEntries([0,1,2,3].map(i=>
    [deliveryKey('radio',i),updateAttempt(updateAttempt(undefined,i,'start',1),i,'sent',2)]));
  await page.evaluate(route=>{
    const doc = window.AstroAccounts.load('astromatika.dialogue.v1');
    doc.routes.en = {...doc.routes.en,...route};
    window.AstroAccounts.save('astromatika.dialogue.v1',doc);
  },route);
  await page.reload();
  await tap('.dx-station[data-place=radio]');
  await visible('.dx-window[data-type=reply]');
  const replies = await page.locator('.dx-window[data-type=reply] [data-send]').evaluateAll(buttons=>buttons.map(button=>
    ({pieces:[...button.childNodes].filter(node=>node.nodeName!=='svg' && node.textContent.trim()).length,
      foreign:button.querySelectorAll('bdi').length,text:button.textContent.trim()})));
  assert.ok(replies.some(({foreign,text})=>foreign && /[א-ת]/.test(text)),JSON.stringify(replies));
  assert.deepEqual(replies.map(({pieces})=>pieces),replies.map(()=>1));
  await tap('[data-map]');
  await checkMessagesFit(page);
  await checkEndingFits(page);
  await page.setViewportSize(portrait);
  await page.reload();
  await visible('.dx-splash');
  await tap('.dx-exit');
  await tap('.dt-link');
  await visible('[data-map-lang=en]');
  await page.goto(base+'#comics');
  await tap('.cb-talk');
  await tap('.dt-volume[data-book=frame]');
  await visible('.df-page');
  // Entering from the shelf should play the dialogue without a second
  // request. The bubble lights up on the real player's playing event.
  await page.locator('[data-slot="0"].dt-speaking').waitFor();
  await tap('[data-play]');
  assert.equal(await active(),false);
  assert.equal(await page.locator('.dt-lit,.dt-speaking').count(),0);
  await tap('[data-play]');
  await page.locator('.dt-reader[data-panel="beat"]').waitFor();
  await page.locator('[data-slot="1"].dt-speaking').waitFor();
  await tap('[data-find]');
  await visible('.dt-find-note');
  await tap('[data-dismiss]');
  await tap('[data-word="0-0"]');
  await visible('.dt-tip');
  await tap('[data-close]');
  await tap('.dt-forward');
  await page.waitForURL('**/#dialogue/en/frame/2');
  await page.setViewportSize(landscape);
  await visible('.df-page');
  await page.locator('[data-slot="0"].dt-speaking').waitFor();
  await tap('[data-explore]');
  await visible('.dt-explore');
  await tap('.dt-langs a[href*="/it/"]');
  await page.waitForURL('**/#dialogue/it/frame/2');
  await page.locator('[data-slot="0"].dt-speaking').waitFor();
  await tap('[data-back]');
  await tap('.dt-langs a[href*="/en"]');
  await page.setViewportSize(portrait);
  await visible('.dt-library');
  await tap('.dt-volume[data-book=runway]');
  await visible('.dt-reader');
  assert.equal(await page.locator('[data-enlarge],.dt-art,.dt-he').count(),0);
  assert.equal(await page.locator('[data-studio],[data-phrase]').count(),0);
  await tap('[data-explore]');
  await visible('.dt-explore');
  await tap('[data-guess]');
  await visible('.dt-guess');
  await page.waitForFunction(()=>window.AstroVoice.active);
  const actor = await page.locator('.dt-reader').evaluate(reader=>{
    const line = reader.querySelector('.dt-mystery p').textContent;
    return [...reader.querySelectorAll('[data-slot]')].find(b=>b.querySelector('.dt-words').textContent===line).dataset.actor;
  });
  await tap('[data-pick="'+(1-actor)+'"]');
  assert.match(await page.locator('.dt-guess [role=status]').innerText(), /נסי שוב/);
  await tap('[data-pick="'+actor+'"]');
  await visible('[data-return]');
  await tap('[data-return]');
  await page.locator('.dt-bubble[data-actor="'+actor+'"].dt-speaking').waitFor();
  await tap('[data-find]');
  await visible('.dt-find-note');
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.locator('.dt-find-note span').isVisible(),false);
  await tap('[data-meaning]');
  assert.match(await page.locator('.dt-find-note span').innerText(),/[א-ת]/);
  await tap('[data-dismiss]');
  await tap('.dt-face');
  await page.waitForFunction(()=>window.AstroVoice.active);
  await tap('[data-pages]');
  await visible('.dt-directory');
  await tap('[data-jump="18"]');
  await page.waitForURL('**/#dialogue/en/runway/18');
  await tap('[data-explore]');
  await tap('.dt-langs a[href*="/it/"]');
  await page.waitForURL('**/#dialogue/it/runway/18');
  await tap('[data-explore]');
  await tap('[data-phrase]');
  await tap('[data-save]');
  assert.equal(await page.locator('[data-save]').getAttribute('aria-pressed'),'true');
  await page.reload();
  await tap('[data-pages]');
  await tap('[data-saved]');
  await visible('[data-recall="18"]');
  await tap('[data-close]');
  await tap('.dt-arrow');
  await page.waitForURL('**/#dialogue/it/runway/17');
  // An address that names only the story opens it where she stopped.
  await page.locator('[data-pages][aria-label^="עמוד 17 מתוך 18"]').waitFor();
  await page.goto(base+'#dialogue/it/scoop/1');
  await visible('.dt-reader[data-book=scoop]');
  await page.goto(base+'#dialogue/it/runway');
  await visible('.dt-reader[data-book=runway]');
  assert.match(await page.locator('[data-pages]').getAttribute('aria-label'),/^עמוד 17 מתוך 18/);
  await page.goto(base+'#dialogue/it/runway/18');
  await tap('.dt-forward[data-end]');
  await visible('.dt-end');
  assert.equal(await page.locator('.dt-end .dt-main').getAttribute('href'),'#dialogue/it/express/runway/18');
  await tap('.dt-end [data-close]');
  await tap('.dt-arrow');
  await page.waitForURL('**/#dialogue/it/runway/17');
  await tap('[data-back]');
  await visible('.dt-library');
  assert.equal(await page.locator('[data-book="runway"]').getAttribute('href'),'#dialogue/it/runway/17');
  await tap('.dt-volume[data-book="midnight"]');
  await tap('academy-header .av-mute');
  await tap('[data-word="0-2"]');
  await visible('.dt-tip');
  assert.equal(await active(),false);
  assert.match(await page.locator('.dt-pron b').innerText(),/[א-ת]/);
  await page.setViewportSize(landscape);
  await visible('.dt-tip');
  await tap('[data-sound]');
  await tap('[data-isolated]');
  await page.waitForFunction(()=>!window.AstroVoice.active);
  assert.equal(await page.evaluate(()=>window.AstroVoice.notice),'');
  await tap('[data-sample]');
  await visible('.dt-lit');
  await tap('dialog [data-sound]');
  assert.equal(await active(),false);
  await tap('[data-close]');
  await tap('[data-explore]');
  await tap('[data-config]');
  await visible('.dt-options');
  await tap('[data-option=role-0]');
  await tap('[data-apply]');
  await visible('.dt-yours');
  await tap('[data-play]');
  await visible('.dt-lit');
  await tap('academy-header .av-mute');
  assert.equal(await active(),false);
  assert.equal(await lit(),0);
  // The same part without sound. The other character's words light up in
  // turn, and hers wait for her.
  await tap('[data-play]');
  await visible('.dt-yours');
  await tap('[data-play]');
  await visible('.dt-lit');
  await tap('[data-play]');
  assert.equal(await lit(),0);
  await tap('[data-slot="1"] .dt-speaker');
  await visible('[data-slot="1"].dt-speaking');
  assert.equal(await active(),false);
  assert.equal(await muted(),true);
  await tap('[data-explore]');
  assert.equal(await lit(),0);
  await tap('[data-guess]');
  await visible('.dt-guess');
  assert.equal(await active(),false);
  assert.equal(await page.locator('[data-sample]').isDisabled(),true);
  await tap('[data-close]');
  await tap('academy-header .av-mute');
  await page.setViewportSize(portrait);
  await visible('.dt-reader');
  await page.goto(base+'#area/english');
  await tap('[data-map-lang=it]');
  await visible('[data-language=it]');
  assert.equal(await page.locator('.ja-pin').count(),2);
  await tap('[data-shelf=mixed]');
  await visible('.dt-shelf[data-count="2"]');
  await tap('.dt-volume[data-book=radio]');
  await page.waitForURL('**/#dialogue/it/radio/1');
  await visible('.dt-words[dir=rtl] bdi[lang=it]');
  await page.locator('[data-slot="0"].dt-speaking').waitFor();
  await tap('[data-pages]');
  await tap('[data-chapter="5"]');
  await visible('.dt-directory');
  await tap('[data-jump="48"]');
  await page.waitForURL('**/#dialogue/it/radio/48');
  await tap('[data-explore]');
  await tap('[data-guess]');
  await visible('.dt-mystery bdi[lang=it]');
  await tap('[data-close]');
  await tap('[data-explore]');
  await tap('[data-studio]');
  await visible('.dt-studio');
  await visible('[data-act="record"]:enabled');
  await tap('[data-act="quiet"]');
  await page.reload();
  await visible('.dt-quiet');
  await tap('[data-explore]');
  assert.equal(await page.locator('[data-studio]:visible').count(),0);
  await tap('[data-config]');
  await tap('[data-option=quiet]');
  await tap('[data-close]');
  await tap('[data-explore]');
  await visible('[data-studio]');
  await tap('[data-close]');
  await tap('[data-back]');
  await tap('.dt-link');
  await visible('[data-language=it]');
  assert.equal(await page.locator('[data-resume-book=radio]').getAttribute('href'),'#dialogue/it/radio/48');
  // A story that does not arrive says so, and the same button brings it.
  const story = /dialogue-balloon(-[A-Z0-9]{8})?\.js/;
  await page.route(story,route=>route.abort());
  await page.goto(base+'#dialogue/en/balloon/2');
  await visible('main [data-retry]');
  await page.unroute(story);
  await tap('main [data-retry]');
  await visible('.dt-reader[data-book=balloon]');
}
