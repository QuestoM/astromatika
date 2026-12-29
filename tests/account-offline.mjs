// Exercise the browser's durable queue and the live merge path with two independent cookie jars.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';
import { checkPhysicsUnlock } from './physics-progression-play.mjs';

const fixture = await localAccountSite();
const key = 'astromatika.progress.v1';
let browser;
async function device() {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.__astroLocalAccounts = true;
  });
  const page = await context.newPage();
  await page.goto(fixture.base);
  return page;
}
function completeFlight(page, id, score, level) {
  return page.evaluate(
    ([key, id, score, level]) => {
      const prev = AstroAccounts.load(key);
      AstroAccounts.save(key, {
        ...prev,
        xp: (prev.xp || 0) + score,
        missions: (prev.missions || 0) + 1,
        completed: { ...prev.completed, [level]: true },
        awards: { ...prev.awards, [id]: { score, mode: 'practice', levelKey: level } },
      });
    },
    [key, id, score, level],
  );
}
const remember = (page, id) => page.evaluate(async id =>
  (await import('./secret-progress.js')).rememberSecret(id), id);
const discoveries = page => page.evaluate(async () =>
  [...(await import('./secret-progress.js')).loadFound()].sort());
const bodyTours = (page, id, actions = []) => page.evaluate(async ([id,actions]) => {
  const {advance,bodyKey} = await import('./body-progress.js');
  const {academyStars} = await import('./academy-stars.js');
  for (const action of actions) await advance(id,action);
  return {tours:AstroAccounts.load(bodyKey).tours,
    stars:academyStars(AstroAccounts.load).areas.find(a=>a.id==='body').stars};
}, [id,actions]);
const workshop = (page, id, actions=[], n=1) => page.evaluate(async ([id,actions,n]) => {
  const {workshops,stageState,updateStage} = await import('./workshop-progress.js');
  const {storage,resumeHref,summary} = workshops[id];
  const api = {workshop:id, load:()=>AstroAccounts.load(storage), save:doc=>AstroAccounts.save(storage,doc)};
  for (const [action,value] of actions) updateStage(api,n,action,stageState(api.load(),n).seed,value);
  const raw=api.load();
  return {stars:summary(raw).done,href:resumeHref(raw),draft:stageState(raw,n).draft};
}, [id,actions,n]);
const club = (page, actions = []) => page.evaluate(async actions => {
  const {levelState,updateLevel} = await import('./mind-progress.js');
  const {academyStars} = await import('./academy-stars.js');
  for (const action of actions) {
    const {seed} = levelState('fold',1);
    await updateLevel('fold',1,action,seed,'fold-' + seed);
  }
  return {fold:levelState('fold',1), turn:levelState('turn',12),
    stars:academyStars(AstroAccounts.load).areas.find(a=>a.id==='mind').stars};
}, actions);
const dialogue = (page, lang, id, panel) => page.evaluate(async ([lang, id, panel]) => {
  const {getBookmark, markPage, togglePhrase} = await import('./dialogue-progress.js');
  if (panel) {
    markPage(lang, id, panel);
    togglePhrase(lang, id, panel);
  }
  return getBookmark(lang, id);
}, [lang, id, panel]);

const learn = (page, id, change) => page.evaluate(async ([id, change]) =>
  (await import('./knowledge-progress.js')).recordKnowledge(id, change), [id, change]);
const learning = page => page.evaluate(async () => {
  const {readKnowledge} = await import('./knowledge-progress.js');
  const {academyStars} = await import('./academy-stars.js');
  return { card:readKnowledge(), stars:academyStars(AstroAccounts.load).areas.find(area=>area.id==='knowledge').stars };
});

function five(page, op, game, level, mode, attempt, value) {
  return page.evaluate(async ([op,game,level,mode,attempt,value]) => {
    const m = await import('./five-progress.js');
    if (op==='read') return m.readFive();
    const id=attempt || m.newFiveAttempt();
    if (op==='save') await m.saveFiveDraft(game,level,mode,id,{index:1,settings:{position:value}});
    else await m.finishFive(game,level,mode,id,value);
    return id;
  }, [op,game,level,mode,attempt,value]);
}
function tableTurn(page, fact, at, promptId) {
  return page.evaluate(async ([id,at,promptId]) => {
    const mod = await import('./times-progress.js');
    const run = mod.newTimesAttempt(), [a,b] = id.split('x').map(Number);
    const q = {mode:'row',row:a,current:id,promptId,phase:'question',answers:[],helped:false,startedAt:at};
    await mod.saveTimesDraft(run,q);
    await mod.recordTimesAnswer(run,{id,at,attemptId:promptId,answer:a*b,elapsedMs:1200},
      {...q,phase:'feedback',answers:[{id,correct:true,fast:true,assisted:false}]});
    return run;
  }, [fact,at,promptId]);
}
const reflect = page => page.evaluate(async () => (await import('./knowledge-progress.js')).completeFeeling('new-seat'));
try {
  browser = await chromium.launch();
  const a = await device(),
    b = await device();
  const credentials = ['offline-' + randomBytes(5).toString('hex'), randomBytes(8).toString('hex')];
  const sharedFive='0001800000000000-legacy-five';
  await a.evaluate(id=>{
    const seed=(key,doc)=>localStorage.setItem('astromatika.'+key+'.v1',JSON.stringify(doc));
    seed('secrets',{found:['first-discovery']});
    seed('mind',{slots:{'turn/12':{seed:2,at:1,assisted:true,solved:false,proofs:[]}}});
    seed('body',{tours:{itch:2},last:{id:'itch',at:1}});
    seed('knowledge',{explored:['first-fact'],marks:{'first-fact':{at:1,on:true}}});
    seed('dialogue', {books: {
      'it-midnight': {page: 5, at: 1, seen: [5], marks: {}},
      'en-radio': {page: 48, at: 2, seen: [48], marks: {48: {on: true, at: 3}}},
    }});
    seed('five',{slots:{'linear/0/practice':{id,at:1,rev:1,draft:{index:1,settings:{position:5}}}}});
  }, sharedFive);
  assert.equal(await a.evaluate(() => AstroAccounts.hasGuest()), true);
  assert.equal((await club(a,['enter','demo'])).fold.demo,true,'a guest cannot play');
  assert.equal((await bodyTours(a,'itch',['check','correct'])).stars,0,'a guest cannot credit a tour');
  assert.deepEqual(await dialogue(a, 'it', 'midnight', 12), {page: 1, seen: [], saved: []});
  assert.deepEqual(await dialogue(a, 'en', 'radio', 47), {page: 1, seen: [], saved: []});
  await a.evaluate(([n, p]) => AstroAccounts.authenticate('register', n, p, true), credentials);
  await b.evaluate(([n, p]) => AstroAccounts.authenticate('login', n, p, false), credentials);
  for(const p of [a,b]) { await p.reload(); await p.waitForFunction(()=>AstroAccounts.readyToPlay()); }
  assert.deepEqual(await discoveries(b), ['first-discovery']);
  assert.equal((await club(b)).turn.assisted,true,'the optional guest import kept the hint');
  assert.deepEqual((await bodyTours(b)).tours,{itch:2},'the optional guest import kept the last tour step');
  const guided = await club(a,['enter','demo','correct','next']);
  assert.equal(guided.fold.hits,0,'copied examples earn no star');
  assert.equal(guided.fold.seed,2);
  for (const id of ['market','rover'])
    assert.equal((await workshop(a,id,[['correct',0],['next']])).stars,0);
  assert.deepEqual(await dialogue(b, 'it', 'midnight'), {page: 5, seen: [5], saved: []});
  assert.deepEqual(await dialogue(b, 'en', 'radio'), {page: 48, seen: [48], saved: [48]});
  await b.goto(fixture.base + '/math.html');
  assert.deepEqual(await discoveries(b), ['first-discovery']);
  assert.deepEqual((await learning(b)).card.favorites, ['first-fact']);
  assert.equal((await five(b,'read')).drafts['linear/0/practice'].attemptId, sharedFive);
  const t0=Date.UTC(2025,10,1), day=86400000;
  await a.evaluate(()=>AstroAccounts.sync());
  await tableTurn(a,'7x8',t0,'times-origin');
  // Leave while the progress read is waiting. The old page must cancel its
  // request, keep the answer locally, and sync again after a history restore.
  const navigation = await a.evaluate(async () => {
    const timesKey = 'astromatika.times.v1';
    const before = JSON.stringify(AstroAccounts.load(timesKey));
    const original = window.fetch;
    let onStart;
    const started = new Promise(resolve => { onStart = resolve; });
    window.fetch = (url, options) => {
      if (url !== '/api/academy/progress' || options?.method !== 'GET') return original(url, options);
      return new Promise((resolve, reject) => {
        const cancel = () => reject(new DOMException('Page exit', 'AbortError'));
        options.signal.addEventListener('abort', cancel, { once: true });
        onStart({ signal: options.signal, cancel });
      });
    };
    const work = AstroAccounts.sync();
    const { signal, cancel } = await started;
    window.fetch = original;
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    const aborted = signal.aborted;
    if (!aborted) cancel();
    const settled = await work.then(() => true, () => false);
    const preserved = before === JSON.stringify(AstroAccounts.load(timesKey));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    return { aborted, settled, preserved };
  });
  assert.deepEqual(navigation, { aborted: true, settled: true, preserved: true });
  await a.waitForFunction(()=>AstroAccounts.readyToPlay());
  await a.evaluate(()=>AstroAccounts.sync());
  await b.evaluate(()=>AstroAccounts.sync());
  await b.waitForFunction(() => AstroAccounts.canPlay());
  await dialogue(a, 'it', 'midnight');
  await a.context().setOffline(true);
  assert.equal((await club(a,['correct'])).fold.hits,1);
  for (const id of ['market','rover']) await workshop(a,id,[['correct',10]]);
  await workshop(a,'rover',[['edit',[3,0,1,0]]],12);
  assert.equal((await bodyTours(a,'itch',['check','retry','correct'])).stars,1);
  await bodyTours(a,'blink',['enter','step1']);
  await bodyTours(a,'dry',['enter','step1','step2','check','correct']);
  await dialogue(a, 'it', 'midnight', 18);
  await dialogue(a, 'en', 'radio', 24);
  await dialogue(a, 'it', 'balloon', 48);
  const timesA=await tableTurn(a,'7x8',t0+day,'times-offline');
  assert.equal((await learn(a, 'first-fact', {solved:true, favorite:false})).awarded, 2);
  assert.equal((await learn(a, 'case-a', {proof:'case'})).awarded, 3);
  await five(a,'finish','linear',0,'practice',sharedFive,true);
  assert.equal((await reflect(a)).awarded,3);
  assert.equal(await remember(a, 'offline-discovery'), true);
  await completeFlight(a, 'first', 50, '0-0');
  await a.evaluate(() => AstroAccounts.sync().catch(() => {}));
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'offline');
  await dialogue(b, 'it', 'midnight', 2);
  // Both devices worked on seed 2. Device A solved it independently.
  // B requested help but solved seed 3 independently after that.
  assert.equal((await club(b,['hint','correct','next','correct'])).fold.hits,1);
  for (const id of ['market','rover'])
    assert.equal((await workshop(b,id,[['hint'],['correct',10],['next'],['correct',11]])).stars,0);
  await workshop(b,'market',[['edit',[0,1,2,1]]],4);
  assert.equal((await bodyTours(b,'itch',['check','correct'])).stars,1);
  await bodyTours(b,'cut',['enter','step1','step2','check','correct']);
  await bodyTours(b,'freeze',['enter','step1','step2']);
  await dialogue(b, 'en', 'radio', 48); // Remove the imported favorite while A still has it.
  await dialogue(b, 'it', 'radio', 47);
  await dialogue(b, 'en', 'balloon', 19);
  assert.equal(await remember(b, 'math-discovery'), true);
  await five(b,'save','linear',0,'practice',sharedFive,8);
  const placement=await five(b,'save','chance',1,'placement',null,12);
  await five(b,'finish','chance',1,'placement',placement,true);
  await five(b,'save','scale',0,'free',null,21);
  assert.equal((await reflect(b)).awarded,3);
  assert.equal((await learn(b, 'case-a', {proof:'case'})).awarded, 3);
  assert.equal((await learn(b, 'second-fact', {explored:true,favorite:true,resume:{id:'second-fact'}})).awarded, 1);
  const timesB=await tableTurn(b,'8x9',t0+2*day,'times-online');
  await b.goto(fixture.base + '/#typing');
  await b.waitForFunction(() => AstroAccounts.load('astromatika.station.v1').track === 'typing');
  await completeFlight(b, 'second', 70, '0-1');
  await b.evaluate(() => AstroAccounts.sync());
  await a.context().setOffline(false);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  await tableTurn(b,'7x8',t0+4*day,'times-retained');
  await b.evaluate(()=>AstroAccounts.sync()); await a.evaluate(()=>AstroAccounts.sync());
  for (const page of [a, b]) {
    await page.reload();
    await page.waitForFunction(() => AstroAccounts.status().sync === 'saved');
    const doc = await page.evaluate((key) => AstroAccounts.load(key), key);
    assert.deepEqual(await discoveries(page), ['first-discovery', 'math-discovery', 'offline-discovery']);
    const joined = await club(page);
    assert.equal(joined.stars,1,'independent proofs on two devices give a single level star');
    assert.equal(joined.fold.hits,2);
    assert.equal(joined.fold.seed,3);
    assert.equal(joined.fold.solved,true);
    assert.deepEqual(await workshop(page,'market',[],4),{stars:1,href:'#market/4',draft:[0,1,2,1]});
    assert.deepEqual(await workshop(page,'rover',[],12),{stars:1,href:'#rover/12',draft:[3,0,1,0]});
    assert.deepEqual(await bodyTours(page),{stars:3,tours:{itch:4,blink:1,cut:4,dry:4,freeze:2}},
      'old and new tours keep their progress across devices and a shared discovery counts once');
    assert.deepEqual(await dialogue(page, 'it', 'midnight'), {page: 2, seen: [2, 5, 18], saved: [2, 18]});
    assert.deepEqual(await dialogue(page, 'en', 'radio'), {page: 48, seen: [24, 48], saved: [24]});
    assert.deepEqual(await dialogue(page, 'it', 'radio'), {page: 47, seen: [47], saved: [47]});
    assert.deepEqual(await dialogue(page, 'it', 'balloon'), {page: 48, seen: [48], saved: [48]});
    assert.deepEqual(await dialogue(page, 'en', 'balloon'), {page: 19, seen: [19], saved: [19]});
    const {card,stars} = await learning(page);
    assert.deepEqual(card.explored, ['first-fact','second-fact']);
    assert.deepEqual(card.solved, ['first-fact']);
    assert.deepEqual(card.favorites, ['second-fact']);
    assert.deepEqual(card.resume, {id:'second-fact'});
    assert.deepEqual(card.proofs['feel-new-seat'], ['reflection']);
    const road = await five(page,'read');
    assert.deepEqual(road.completed,{linear:[0]});
    assert.deepEqual(road.placement,{chance:2});
    assert.equal(road.last,'scale/0/free');
    assert.equal(road.drafts[road.last].settings.position,21);
    assert.equal(road.drafts['linear/0/practice'], undefined, 'a stale offline checkpoint cannot resurrect completed work');
    assert.equal(stars, 7, 'one shared bonus proof counted once after two-device offline sync');
    const times=await page.evaluate(async()=>{
      const {readTimes,timesKey}=await import('./times-progress.js');
      const {academyStars}=await import('./academy-stars.js');
      const s=readTimes();
      return {peaks:s.peaks, sessions:s.drafts.map(d=>d.runId), witnessed:s.facts['7x8'].cert,
        stars:academyStars(AstroAccounts.load).areas.find(a=>a.id==='times').stars,
        raw:AstroAccounts.load(timesKey)};
    });
    assert.equal(times.stars,6);
    assert.deepEqual(times.peaks,{known:2,fast:2,retained:1});
    assert.deepEqual(times.witnessed,[t0,t0+day,t0+4*day]);
    assert.ok(times.sessions.includes(timesA) && times.sessions.includes(timesB));
    assert.ok(!JSON.stringify(times.raw).includes('"answer":'));
    assert.equal(doc.xp, 120);
    assert.equal(doc.missions, 2);
    assert.deepEqual(Object.keys(doc.completed).sort(), ['0-0', '0-1']);
  }
  // A server-side rejection in an earlier game must not starve later games.
  // Hold one upload, sync an unrelated exercise, then recover the held write.
  const blocked = '**/api/academy/progress/morse';
  await a.route(blocked, (route) => route.fulfill({
    status: 413, contentType: 'application/json', body: '{"error":"progress_too_large"}',
  }));
  await a.evaluate(async () => {
    AstroAccounts.save('astromatika.morse.v1', { completed: [0] });
    AstroAccounts.save('astromatika.typing.v1', { practiced: [2] });
    await AstroAccounts.sync();
  });
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'partial');
  await b.evaluate(() => AstroAccounts.sync());
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.typing.v1').practiced), [2]);
  assert.equal(await b.evaluate(() => AstroAccounts.load('astromatika.morse.v1').completed), undefined);
  await a.unroute(blocked);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.morse.v1').completed), [0]);
  assert.equal(await a.evaluate(() => AstroAccounts.status().sync), 'saved');

  // A second instrument shares one physics document. Its writes and their
  // acknowledgements must not remount the experiment already open in tab one.
  await a.goto(fixture.base + '/#physics/inertia/mission');
  await a.locator('[data-sc=lesson-skip]:visible').first().click();
  await a.locator('.sc-instrument').waitFor();
  const canvas = await a.locator('canvas.sc-instrument').first().elementHandle();
  const secondTab = await a.context().newPage();
  await secondTab.goto(fixture.base + '/#physics/lever-balance/mission');
  await secondTab.locator('[data-sc=lesson-skip]:visible').first().click();
  await secondTab.locator('.sc-instrument').waitFor();
  await secondTab.evaluate(() => AstroAccounts.sync());
  await a.waitForFunction(() => AstroAccounts.load('astromatika.physics.v1').last === 'lever-balance');
  assert.ok(await canvas.evaluate(el => el.isConnected), 'Another scene interrupted the open experiment');
  await secondTab.close();
  await b.evaluate(() => AstroAccounts.sync());
  const science = await b.evaluate(() => AstroAccounts.load('astromatika.physics.v1'));
  assert.deepEqual(Object.keys(science.scenes).sort(), ['inertia', 'lever-balance']);
  assert.equal(science.last, 'lever-balance');

  await checkPhysicsUnlock(a, b, fixture.base);

  // Logout can join an upload which already passed the math domain. Delay its
  // typing PUT until another math checkpoint is queued, then confirm both writes.
  await a.goto(fixture.base);
  await a.evaluate(() => AstroAccounts.sync());
  let releaseTyping, reachedTyping;
  const entered = new Promise(resolve => { reachedTyping = resolve; });
  const resume = new Promise(resolve => { releaseTyping = resolve; });
  await a.route('**/api/academy/progress/typing', async route => {
    reachedTyping();
    await resume;
    await route.continue();
  });
  await a.evaluate(() => {
    AstroAccounts.save('astromatika.typing.v1', { practiced: [1, 2] });
    AstroAccounts.sync().catch(() => {});
  });
  await entered;
  await a.evaluate(key => {
    AstroAccounts.save(key, { ...AstroAccounts.load(key), sound: false });
    window.signingOut = AstroAccounts.leave();
  }, key);
  releaseTyping();
  await a.evaluate(() => window.signingOut);
  assert.equal(await a.evaluate(() => AstroAccounts.scope()), 'guest');
  assert.deepEqual(await discoveries(a), ['first-discovery']);
  assert.equal((await learning(a)).stars, 1, 'logout restores only the guest’s earned star');
  await b.evaluate(() => AstroAccounts.sync());
  assert.equal(await b.evaluate(key => AstroAccounts.load(key).sound, key), false);
  assert.deepEqual(await b.evaluate(() => AstroAccounts.load('astromatika.typing.v1').practiced), [1, 2]);
  // Two signed-in tabs can find the same clue at the same moment, before the
  // browser has handed the stored record from one to the other. One of them
  // greets it, a replay earns zero, and what both add at once stays.
  const mathTab = await b.context().newPage();
  await mathTab.goto(fixture.base + '/math.html');
  await mathTab.waitForFunction(()=>AstroAccounts.readyToPlay());
  const simultaneous = await Promise.all([remember(b,'shared'), remember(mathTab,'shared')]);
  assert.deepEqual(simultaneous.sort(), [false,true]);
  assert.deepEqual(await Promise.all([remember(b,'shared'), remember(mathTab,'shared')]), [false,false]);
  const expected = ['first-discovery','math-discovery','offline-discovery','shared'];
  for (let round = 0; round < 20; round++) {
    const pair = ['map-clue-' + round, 'math-clue-' + round];
    assert.deepEqual(await Promise.all([remember(b,pair[0]), remember(mathTab,pair[1])]), [true,true]);
    expected.push(...pair);
  }
  expected.sort();
  for (const page of [b,mathTab]) {
    await page.waitForFunction(ids => ids.every(id => AstroAccounts.load('astromatika.secrets.v1').found.includes(id)), expected);
    assert.deepEqual(await discoveries(page),expected);
  }
  // She asks the account window to attach what this device holds while the
  // merge rules cannot be loaded. The window says that it still waits here,
  // and her next request attaches it.
  await a.evaluate(() => localStorage.setItem('astromatika.secrets.v1', JSON.stringify({found:['first-discovery','found-as-guest']})));
  await a.evaluate(([n, p]) => AstroAccounts.authenticate('login', n, p, false), credentials);
  await a.route('**/progress-merge.js*', route => route.abort());
  await a.reload();
  await a.waitForFunction(() => AstroAccounts.readyToPlay());
  await a.evaluate(() => AstroAccounts.open());
  const panel = a.locator('dialog.aa-dialog[open]');
  const told = text => panel.locator('.aa-message').filter({ hasText: text }).waitFor();
  await panel.locator('[data-aa=import]').click();
  await told('ההתקדמות המקומית עדיין לא צורפה. היא שמורה במכשיר הזה, ואפשר לנסות שוב.');
  await b.evaluate(() => AstroAccounts.sync());
  assert.ok(!(await discoveries(b)).includes('found-as-guest'));
  await a.unroute('**/progress-merge.js*');
  await panel.locator('[data-aa=import]').click();
  await told('ההתקדמות המקומית צורפה.');
  await b.evaluate(() => AstroAccounts.sync());
  assert.ok((await discoveries(b)).includes('found-as-guest'), 'the second request attached it');
  await b.evaluate((password) => AstroAccounts.leave(password, true), credentials[1]);
  console.log(
    'PASS: two-device offline merge, independent upload retries, concurrent science tabs, guest/account discoveries, and an attach request that could not finish.',
  );
} finally {
  await browser?.close();
  await fixture.close();
}

// Exercise cross-device reading and offline bookmarks with independent cookie jars.
await import('./comic-accounts.mjs');
