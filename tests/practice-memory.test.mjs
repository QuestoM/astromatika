import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceAction, practiceDue, practiceMastered, practiceOverview, startPractice } from '../practice-memory.js';
import { ids as workshop } from '../practice-content.js';
import { fiveKey, finishFive, mergeFive, newFiveAttempt, readFive, recoverFiveRuns, saveFiveDraft } from '../five-progress.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';
import { academyStars } from '../academy-stars.js';
import { validateDoc, encodeDoc, decodeDoc } from '../api/src/protocol.js';

const [first,second,third] = ['n-part','a-order','s-grid'];
const ids = [first,second,third,'d-mean'];
const current = run => run.items[run.index];
const code = item => item.context*12 + item.variant;
const answer = (run,correct=true) => practiceAction(run,'answer',
  current(run).mode === 'demo' ? null : {answer:correct ? -0.25 : 99,correct,extra:'ignored'});
const next = run => practiceAction(run,'next');
const play = async (run,correct) => next(await answer(run,correct));
async function finish(run) {
  while (current(run)) run = await play(run);
  return run;
}

function device(t) {
  const profiles = new Map();
  let actor = 'alice', allowed = true, now;
  function day(offset) { now = +new Date(2026,2,26+offset,12); }
  day(0);
  t.mock.method(Date,'now',() => now);
  const read = () => structuredClone(profiles.get(actor) || {});
  const write = doc => profiles.set(actor,structuredClone(doc));
  globalThis.window = {AstroAccounts:{
    scope:() => actor, canPlay:() => allowed,
    load:key => key === fiveKey ? read() : {},
    save:(key,doc) => {
      assert.equal(key,fiveKey);
      validateDoc('five',doc);
      write(doc);
    },
  }};
  return {read,write,day,login:id => { actor = id; }, allow:value => { allowed = value; },
    stars:() => academyStars(window.AstroAccounts.load).areas.find(a => a.id === 'five').stars};
}

test('demo, imitation, independent work and the result screen resume at the exact interaction',async t => {
  const d = device(t);
  const overview = () => practiceOverview(ids);
  const state = () => overview().byId[first];
  assert.deepEqual(state(),{wins:0,days:0,level:0,due:false,next:null});
  let run = await startPractice(ids);
  assert.equal(run.focus,null);
  assert.deepEqual(run.items.map(i => i.mode),['demo','guided','solo','solo']);
  assert.deepEqual(current(run),{skill:first,context:0,variant:0,mode:'demo'});
  assert.equal(new Set(run.items.map(i => i.context)).size,4);
  assert.equal(new Set(run.items.map(i => i.variant)).size,4);
  assert.deepEqual(await next(run),run,'continue alone never answers');
  run = await answer(run);
  assert.deepEqual(run.results,[{answer:null,correct:false,hint:false}]);
  assert.deepEqual(overview().draft,run);
  run = await next(run);
  assert.equal(run.hint,true);
  run = await answer(run);
  assert.deepEqual(run.results[1],{answer:-0.25,correct:true,hint:true});
  assert.equal(state().wins,0);
  run = await next(run);
  assert.equal(run.hint,false);
  const stale = structuredClone(run);
  run = await answer(run);
  const snapshot = d.read();
  assert.deepEqual(await answer(stale,false),run,'a delayed second submission cannot replace feedback');
  assert.deepEqual(d.read(),snapshot);
  assert.equal(state().level,1);
  run = await next(run);
  assert.deepEqual(overview().draft,run);
  run = await finish(run);
  assert.equal(run.index,4);
  assert.deepEqual(overview().draft,run);
  assert.equal(state().level,2);
  assert.equal(state().days,1);
  assert.equal(d.stars(),0);
  assert.equal(await next(run),null);
  assert.equal(overview().draft,null);
  assert.ok(!JSON.stringify(d.read()).includes('"answer"'),'the closed receipt drops input');
  assert.equal(await answer(stale),null);
  assert.equal(overview().draft,null);
});

test('calendar-day spacing advances only on due independent work and preserves earlier wins on a miss',async t => {
  const d = device(t);
  const state = () => practiceOverview(ids).byId[first];
  const train = async () => finish(await startPractice(ids,first));
  await train();
  assert.deepEqual(state(),{wins:2,days:1,level:2,due:false,next:'2026-03-27'});
  await train();
  assert.deepEqual(state(),{wins:6,days:1,level:2,due:false,next:'2026-03-27'});
  for (const [offset,due,nextDate] of [[1,true,'2026-03-30'],[2,false,'2026-03-30'],[4,true,'2026-04-06'],
    [11,true,'2026-04-20'],[25,true,'2026-05-20'],[55,true,'2026-06-19']]) {
    d.day(offset);
    assert.equal(state().due,due);
    assert.equal(practiceDue(),practiceOverview(ids).due,'the road and the workshop agree on what is waiting');
    await train();
    assert.equal(practiceDue(),0);
    assert.equal(state().level,3);
    assert.equal(state().next,nextDate);
    assert.equal(practiceMastered(d.read()),1);
    assert.equal(practiceOverview(ids).mastered,1);
    assert.equal(d.stars(),2);
  }
  const earned = state();
  let run = await startPractice(ids,first);
  run = await answer(run,false);
  assert.deepEqual(state(),{...earned,due:true,next:'2026-05-20'});
  assert.equal(d.stars(),2);
  run = await next(run);
  assert.equal(current(run).mode,'guided');
  assert.notEqual(run.items[0].context,current(run).context);
  assert.notEqual(run.items[0].variant,current(run).variant);
  run = await play(run);
  assert.equal(state().wins,earned.wins);
  await finish(run);
  assert.equal(state().next,'2026-05-21');
  assert.equal(d.stars(),2);
});

test('two offline copies of one question answered on different days are still one exercise',async t => {
  const d = device(t);
  await finish(await startPractice(ids,first));
  const shared = await startPractice(ids,first);
  const base = d.read();
  await answer(shared);
  const left = d.read();
  d.write(base);
  d.day(1);
  await answer(shared);
  d.write(mergeProgressKey(fiveKey,base,left,d.read()));
  assert.deepEqual(practiceOverview(ids).byId[first],{wins:3,days:1,level:2,due:true,next:'2026-03-27'});
  const fresh = await next(practiceOverview(ids).draft);
  assert.notEqual(code(current(fresh)),code(current(shared)));
  await answer(fresh);
  assert.deepEqual(practiceOverview(ids).byId[first],{wins:4,days:2,level:3,due:false,next:'2026-03-30'});
});

test('a miss gets fresh support, a successful hint gets a solo turn and never earns credit',async t => {
  device(t);
  let run = await startPractice(ids,first);
  run = await play(run);
  run = await play(run,false);
  assert.equal(current(run).mode,'guided');
  assert.notEqual(code(run.items[1]),code(current(run)));
  run = await play(run);
  assert.equal(current(run).mode,'solo');
  const before = structuredClone(run);
  run = await practiceAction(run,'hint');
  assert.equal(practiceOverview(ids).draft.hint,true);
  run = await answer(before);
  assert.equal(run.results[3].hint,true,'an old copy cannot cancel a hint');
  assert.deepEqual(practiceOverview(ids).byId[first],{wins:0,days:0,level:0,due:true,next:'2026-03-26'});
  const review = await startPractice(ids);
  assert.deepEqual(review.items.map(i => i.skill),[first,second,second,second]);
  assert.deepEqual(review.items.map(i => i.mode),['solo','demo','guided','solo']);
  assert.ok(!run.items.map(code).includes(code(current(review))));
  const completed = await finish(review);
  assert.equal(practiceOverview(ids).byId[first].wins,1);
  assert.equal(practiceOverview(ids).byId[second].wins,1);
  assert.equal(practiceOverview(ids).due,0);
  const check = await startPractice(ids);
  assert.equal(current(check).skill,third);
  assert.deepEqual(check.items.slice(0,3).map(i=>i.mode),['demo','guided','solo']);
  assert.deepEqual(await next(completed),check,'a stale summary cannot close a newer run');
});

test('new learners can build number sense before the mixed set introduces another subject',async t=>{
  device(t);
  for(const id of ['n-fill','n-place','n-compare','n-bridge','n-back']){
    const run=await startPractice(workshop);
    assert.equal(run.items.find(item=>item.mode==='demo')?.skill,id);
    if(id!=='n-fill')assert.ok(run.items.some(item=>item.skill!==id));
    await finish(run);
  }
  const chosen=await startPractice(workshop,'s-net');
  assert.equal(chosen.items[0].skill,'s-net');
});

test('each skill introduces the basic operation, varied practice and only then transfer',async t => {
  const d = device(t);
  assert.equal(workshop.length,72);
  for (const skill of workshop) {
    d.write({});
    for (let pass=0; pass<3; pass++) {
      const run = await finish(await startPractice(workshop,skill));
      assert.deepEqual(run.items.map(i => i.variant),[0,1,2,3].map(n => pass*4+n),skill);
      assert.equal(new Set(run.items.map(i => i.context)).size,4,skill);
      if (!pass) assert.equal(current({...run,index:0}).context,0);
    }
  }
});

test('mixed returns interleave due skills with discovery, while repeated practice exhausts all stories and parameters',async t => {
  const d = device(t);
  const shown = [];
  for (let round=0; round<20; round++) {
    let run = await startPractice([first],round%2 ? first : null);
    while (current(run)) {
      shown.push(current(run));
      if (round%3 === 1 && run.index === 1) run = await practiceAction(run,'hint');
      run = await play(run,round%4 !== 2 || run.index !== 2);
    }
  }
  assert.equal(shown.filter(i => i.mode === 'demo').length,1);
  assert.equal(new Set(shown.slice(0,72).map(code)).size,72);
  for (let i=1; i<shown.length; i++) {
    assert.notEqual(shown[i].context,shown[i-1].context);
    assert.notEqual(shown[i].variant,shown[i-1].variant);
    assert.ok(!shown.slice(Math.max(0,i-10),i).map(code).includes(code(shown[i])));
  }
  assert.equal(practiceOverview(ids).mastered,0);
  await finish(await startPractice(ids,first));
  d.day(1);
  const mixed = await startPractice(ids);
  assert.deepEqual(mixed.items.map(i => i.skill),[first,second,second,second]);
  assert.deepEqual(mixed.items.map(i => i.mode),['solo','demo','guided','solo']);
  const repair = await play(mixed,false);
  assert.equal(current(repair).skill,first);
  assert.equal(current(repair).mode,'guided');
  assert.notEqual(repair.items.at(-1).mode,'demo','leave room to try an introduction');
});

test('offline merges preserve both skills, one receipt per prompt, original five activities and the newest complete checkpoint',async t => {
  const d = device(t);
  assert.deepEqual(mergeFive({}),{completed:{},placement:{},slots:{},transfers:[]});
  await finish(await startPractice(ids,first));
  await finish(await startPractice(ids,second));
  d.day(1);
  const shared = await startPractice(ids,first);
  const base = d.read();
  await answer(shared);
  const submitted = d.read();
  const flight = newFiveAttempt();
  await saveFiveDraft('linear',0,'practice',flight,{index:1,answers:[true]});
  await finishFive('linear',0,'practice',flight,true);
  const left = d.read();
  d.write(base);
  await next(await finish(shared));
  const receipt = d.read();
  const closed = mergeProgressKey(fiveKey,base,left,receipt);
  assert.equal(closed.practice.run.closed,true);
  assert.equal(closed.practice.skills[first].wins.length,6);
  assert.deepEqual(mergeFive(closed,submitted),closed);
  const newer = await answer(await startPractice(ids,second));
  const right = d.read();
  const merged = mergeProgressKey(fiveKey,base,left,right);
  assert.deepEqual(merged,mergeProgressKey(fiveKey,base,right,left));
  assert.deepEqual(merged,mergeProgressKey(fiveKey,base,merged,left));
  assert.deepEqual(merged,importGuestProgress({[fiveKey]:left},{[fiveKey]:right})[fiveKey]);
  d.write(merged);
  assert.deepEqual(practiceOverview(ids).draft,newer);
  assert.equal(practiceMastered(merged),2);
  assert.deepEqual(readFive().completed,{linear:[0]});
  assert.equal(d.stars(),7);
  assert.deepEqual(await decodeDoc(await encodeDoc(merged,'five'),'five'),merged);
  assert.deepEqual(await answer(shared,false),newer);
});

test('the account API rejects text, unknown fields, bad numbers and excess history, and one-sided imports are sanitized',async t => {
  const d = device(t);
  validateDoc('five',{transfers:['graph/0/0']});
  const run = await answer(await play(await startPractice(ids,first)));
  const good = d.read();
  assert.deepEqual(good.practice.run,run);
  for (const change of [
    p => {p.run.results[1].answer='99';}, p => {p.run.items[1].variant=12;},
    p => {p.run.results[1].answer=Infinity;}, p => {p.run.index=4;},
    p => {p.skills[first].days=Array(367).fill(30000);}, p => {p.skills[first].wins=[72];},
    p => {p.run.items.push(p.run.items[0]);}, p => {p.run.personalNote='private';},
  ]) {
    const bad = structuredClone(good);
    change(bad.practice);
    assert.throws(() => validateDoc('five',bad),{code:'invalid_progress'});
  }
  const extra = structuredClone(good);
  extra.practice.run.results[1].comment = 'private';
  assert.deepEqual(importGuestProgress({[fiveKey]:extra},{})[fiveKey],good);
  const skill = {seen:Object.fromEntries(Array.from({length:72},(_,i)=>[i,Date.now()+i])),
    wins:Array.from({length:71},(_,i)=>i+1),days:Array.from({length:366},(_,i)=>19000+i),last:good.practice.skills[first].last};
  const full = {practice:{run:null,skills:Object.fromEntries(Array.from({length:workshop.length},(_,i)=>[workshop[i],skill]))}};
  validateDoc('five',full);
  const half=ids=>({practice:{run:null,skills:Object.fromEntries(ids.map(id=>[id,skill]))}});
  const merged=mergeFive(half(workshop.slice(0,36)),half(workshop.slice(36)));
  assert.deepEqual(Object.keys(merged.practice.skills).sort(),[...workshop].sort());
  assert.throws(()=>validateDoc('five',half([...workshop,'n-extra'])));
  assert.ok(Buffer.byteLength(JSON.stringify(full.practice)) < 320*1024);
  assert.deepEqual(await decodeDoc(await encodeDoc(full,'five'),'five'),full);
});

test('a pending workshop answer survives a reload, honours account switches and never crosses a sign-in boundary',async t => {
  const d = device(t);
  d.login('guest');
  assert.equal(await startPractice(ids),null);
  d.login('alice');
  d.allow(false);
  assert.equal(await startPractice(ids),null);
  d.allow(true);
  const run = await play(await play(await startPractice(ids)));
  const waiting = [], journal = new Map();
  window.sessionStorage = {getItem:key => journal.get(key) || null,
    setItem:(key,value) => journal.set(key,value),removeItem:key => journal.delete(key)};
  const previous = Object.getOwnPropertyDescriptor(navigator,'locks');
  Object.defineProperty(navigator,'locks',{configurable:true,value:{
    request:(_name,work) => new Promise(resolve => waiting.push(() => resolve(work()))),
  }});
  try {
    const queued = answer(run);
    assert.equal(journal.size,1);
    assert.equal(d.read().practice.run.results.length,2);
    const reloaded = await import('../five-progress.js?workshop=reload');
    assert.equal(reloaded.readFivePractice().run.results.length,3);
    d.login('bob');
    assert.equal(practiceOverview(ids).draft,null);
    waiting.shift()();
    assert.equal(await queued,null);
    assert.deepEqual(d.read(),{});
    d.login('alice');
    const replay = recoverFiveRuns();
    waiting.shift()();
    await replay;
    assert.equal(d.read().practice.run.results.length,3);
    assert.equal(practiceOverview(ids).byId[first].wins,1);
    assert.equal(journal.size,0);
  } finally {
    if (previous) Object.defineProperty(navigator,'locks',previous);
    else delete navigator.locks;
  }
});

test('a requested clue is not followed by another forced clue, even after reload',async t => {
  device(t);
  let run = await play(await play(await startPractice(ids,first)));
  const hinted = current(run);
  run = await practiceAction(run,'hint');
  assert.equal(practiceOverview(ids).draft.hint,true);
  run = await answer(run);
  assert.equal(run.results.at(-1).hint,true);
  assert.equal(practiceOverview(ids).byId[first].wins,0);
  run = await next(practiceOverview(ids).draft);
  assert.equal(current(run).mode,'solo');
  assert.equal(run.hint,false);
  assert.notEqual(current(run).context,hinted.context);
  assert.notEqual(current(run).variant,hinted.variant);
  run = await answer(run);
  assert.equal(practiceOverview(ids).byId[first].wins,1);
  const again = await startPractice(ids,first,run);
  assert.notEqual(again.id,run.id);
  assert.equal(current(again).mode,'solo');
  assert.deepEqual(await startPractice(ids,first,run),again,'stale continue cannot replace a new exercise');
});

test('continuing from a mixed final clue keeps the topic first without repeating its answer',async t => {
  device(t);
  let run=await startPractice(ids);
  while (run.index<3) run=await play(run);
  const last=current(run);
  run=await answer(await practiceAction(run,'hint'));
  const again=await startPractice(ids,null,run);
  assert.equal(again.focus,null);
  assert.equal(current(again).skill,last.skill);
  assert.equal(current(again).mode,'solo');
  assert.equal(again.hint,false);
  assert.notEqual(code(current(again)),code(last));
  assert.deepEqual(again.items.slice(1).map(i=>i.mode),['demo','guided','solo']);
  assert.equal(practiceOverview(ids).byId[first].wins,1);
});
