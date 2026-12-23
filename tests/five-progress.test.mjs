import assert from 'node:assert/strict';
import test from 'node:test';
import { fiveKey, fiveTaskKey, newFiveAttempt, readFive, fiveSummary, recordFiveTransfer, saveFiveDraft, finishFive } from '../five-progress.js';
import { knowledgeKey, completeFeeling, completedFeelings, recordKnowledge } from '../knowledge-progress.js';
import { academyStars } from '../academy-stars.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';

function device() {
  const profiles = new Map();
  let scope='guest';
  const store=()=>{ if(!profiles.has(scope)) profiles.set(scope,{});return profiles.get(scope); };
  globalThis.window = { AstroAccounts:{scope:()=>scope,load:key=>structuredClone(store()[key] || {}),
    save:(key,value)=>{store()[key]=structuredClone(value);}} };
  return {profile:id=>{scope=id;},store,score:()=>academyStars(key=>store()[key] || {}).stars};
}
const step = (index, selection) => ({version:1, index, items:['a','b','c'], answers:Array(index).fill(true), settings:{selection}});
test('math placement and free work are distinct from earned levels; repeats, failures and stale timers cannot farm stars', async () => {
  const d=device();
  const start = newFiveAttempt();
  await saveFiveDraft('graph',2,'practice',start,step(1,2));
  assert.deepEqual(readFive().drafts,{});
  assert.equal((await finishFive('graph',2,'practice',start,true)).awarded,0);

  for (const [level, mode, passed] of [[0,'free',true],[0,'practice',false],[1,'placement',true]]) {
    const id=newFiveAttempt();
    await saveFiveDraft('graph',level,mode,id,step(2,4));
    const result=await finishFive('graph',level,mode,id,passed);
    assert.equal(result.awarded,0);
  }
  assert.equal(readFive().placement.graph,2);
  assert.deepEqual(readFive().completed,{});
  assert.equal(d.score(),0);
  const id=newFiveAttempt();
  const key=fiveTaskKey('graph',2,'practice');
  await saveFiveDraft('graph',2,'practice',id,step(1,37));
  assert.equal(readFive().last,key);
  assert.deepEqual(readFive().drafts[key],{...step(1,37),attemptId:id});
  const result=await finishFive('graph',2,'practice',id,true);
  assert.equal(result.awarded,3);
  assert.equal(d.score(),3);
  assert.equal(result.last,null);
  assert.deepEqual(result.completed,{graph:[2]});
  assert.deepEqual(readFive().placement,{graph:2});
  await saveFiveDraft('graph',2,'practice',id,step(2,1));
  assert.deepEqual(readFive().drafts,{});
  assert.equal((await finishFive('graph',2,'practice',id,true)).awarded,0);
  const replay=newFiveAttempt();
  await saveFiveDraft('graph',2,'practice',replay,step(0,12));
  await saveFiveDraft('graph',2,'practice',id,step(2,4));
  assert.equal(readFive().drafts[key].attemptId,replay);
  assert.equal((await finishFive('graph',2,'practice',replay,true)).awarded,0);
  d.profile('another');
  await saveFiveDraft('graph',0,'free',replay,step(2,9));
  assert.deepEqual(readFive().drafts,{});
  assert.equal(d.score(),0);
});

test('offline math branches combine independent drafts, mastery and placement without restoring a completed draft', async () => {
  const d=device(), shared=newFiveAttempt(), key='linear/0/practice';
  await saveFiveDraft('linear',0,'practice',shared,step(1,4));
  const b=structuredClone(d.store()[fiveKey]);
  await finishFive('linear',0,'practice',shared,true);
  const a1=newFiveAttempt();
  await saveFiveDraft('scale',0,'free',a1,step(0,5));
  const left=structuredClone(d.store()[fiveKey]);

  d.store()[fiveKey]=b;
  await saveFiveDraft('linear',0,'practice',shared,step(2,8));
  const p=newFiveAttempt(), draft=newFiveAttempt();
  await saveFiveDraft('chance',1,'placement',p,step(2,11));
  await finishFive('chance',1,'placement',p,true);
  await saveFiveDraft('balance',0,'practice',draft,step(1,2));
  const right=d.store()[fiveKey];
  const merged=mergeProgressKey(fiveKey,b,left,right);
  assert.deepEqual(merged,mergeProgressKey(fiveKey,b,right,left));
  assert.deepEqual(merged,mergeProgressKey(fiveKey,b,merged,right));
  assert.deepEqual(importGuestProgress({[fiveKey]:b},{[fiveKey]:merged})[fiveKey],merged);
  const summary=fiveSummary(merged);
  assert.deepEqual(summary.completed,{linear:[0]});
  assert.deepEqual(summary.placement,{chance:2});
  assert.equal(summary.drafts[key],undefined);
  assert.equal(summary.drafts['scale/0/free'].settings.selection,5);
  assert.equal(summary.drafts['balance/0/practice'].settings.selection,2);
  assert.equal(summary.last,'balance/0/practice');
});

test('emotional practices retain neutral completion only, never choices, feelings, a resume position or double credit', async () => {
  const d=device();
  await recordKnowledge('nat-leaf-sugar',{explored:true,resume:{id:'nat-leaf-sugar'}});
  assert.equal((await completeFeeling('new-seat')).awarded,3);
  assert.equal((await completeFeeling('feel-new-seat')).awarded,0);
  assert.equal((await recordKnowledge('feel-new-seat',{proof:'reflection',solved:true,favorite:true,
    resume:{answer:'private response'},explored:true})).awarded,0);
  assert.deepEqual([...completedFeelings()],['new-seat']);
  assert.deepEqual(d.store()[knowledgeKey].explored,['nat-leaf-sugar']);
  assert.deepEqual(d.store()[knowledgeKey].checkpoint.value,{id:'nat-leaf-sugar'});
  assert.deepEqual(d.store()[knowledgeKey].marks,{});
  assert.deepEqual(d.store()[knowledgeKey].solved,[]);
  assert.equal(JSON.stringify(d.store()[knowledgeKey]).includes('private response'),false);
  const score=academyStars(key=>d.store()[key] || {});
  assert.equal(score.areas.find(a=>a.id==='feelings').stars,3);
  assert.equal(score.areas.find(a=>a.id==='knowledge').stars,1);
  assert.equal(score.stars,4);
});

test('a paper transfer is worth two stars once, merges across devices and cannot unlock the training road', async () => {
  const d=device();
  assert.equal(await recordFiveTransfer('balance',0,1),true);
  assert.equal(await recordFiveTransfer('balance',0,1),false);
  const left=structuredClone(d.store()[fiveKey]);
  d.store()[fiveKey]={};
  await recordFiveTransfer('balance',0,1);
  await recordFiveTransfer('chance',2,0);
  const merged=mergeProgressKey(fiveKey,{},left,d.store()[fiveKey]);
  d.store()[fiveKey]=merged;
  assert.deepEqual(readFive().transfers,['balance/0/1','chance/2/0']);
  assert.deepEqual(readFive().completed,{});
  assert.deepEqual(readFive().placement,{});
  assert.equal(d.score(),4);
  await assert.rejects(recordFiveTransfer('chance',2,2),TypeError);
  const attempt=newFiveAttempt();
  await saveFiveDraft('graph',1,'transfer',attempt,{index:1,step:'answer',typed:'never stored'});
  const key='graph/1/transfer';
  assert.deepEqual(readFive().drafts[key],{index:1,step:'answer',attemptId:attempt});
  assert.equal(await recordFiveTransfer('graph',1,1,attempt),true);
  assert.equal(readFive().drafts[key],undefined);
  await saveFiveDraft('graph',1,'transfer',attempt,{index:1,step:'equation'});
  assert.equal(readFive().drafts[key],undefined);
  assert.equal(readFive().placement.graph,undefined);
});

test('an unacknowledged instrument edit survives reload and respects owner, attempt and independent proof', async () => {
  const d = device(), memory = new Map(), waiting = [];
  d.profile('alice');
  window.sessionStorage = {
    getItem:key => memory.get(key) ?? null,
    setItem:(key,value) => memory.set(key,value),
    removeItem:key => memory.delete(key),
  };
  const previous = Object.getOwnPropertyDescriptor(navigator,'locks');
  Object.defineProperty(navigator,'locks',{configurable:true,value:{
    request:(_name,work) => new Promise(resolve => waiting.push(() => resolve(work()))),
  }});
  try {
    const source = await import('../five-progress.js?journal=original');
    const task = 'linear/0/free', id = source.newFiveAttempt();
    const stage = source.fiveDraftWriter('linear',0,'free',id);
    const a = stage({...step(0,3),variant:'default'});
    const b = stage({...step(0,4),variant:'race'});
    assert.equal(d.store()[fiveKey],undefined,'another tab still holds the shared lock');
    const reloaded = await import('../five-progress.js?journal=reload');
    assert.equal(reloaded.readFive().drafts[task].variant,'race');

    d.profile('bob');
    assert.equal(reloaded.readFive().drafts[task],undefined);
    waiting.shift()();
    await Promise.all([a,b]);
    assert.equal(d.store()[fiveKey],undefined,'an old queued write cannot enter the newly signed-in notebook');
    d.profile('alice');
    d.store()[fiveKey] = {completed:{graph:[0]},transfers:['scale/0/1']};
    const recovered = reloaded.recoverFiveRuns();
    waiting.shift()();
    await recovered;
    assert.equal(d.store()[fiveKey].slots[task].draft.settings.selection,4);
    assert.deepEqual(d.store()[fiveKey].completed,{graph:[0]});
    assert.deepEqual(d.store()[fiveKey].transfers,['scale/0/1']);
    assert.equal(memory.size,0,'only an acknowledged or superseded intent leaves the local journal');

    const edit = reloaded.fiveDraftWriter('linear',0,'free',id);
    const pending = edit({...step(0,5),variant:'race'});
    const remote = {...d.store()[fiveKey].slots[task],rev:50,draft:step(2,17)};
    d.store()[fiveKey].slots[task] = remote;
    assert.equal(reloaded.readFive().drafts[task].settings.selection,17);
    waiting.shift()();
    await pending;
    assert.deepEqual(d.store()[fiveKey].slots[task],remote,'an old pending revision cannot replace newer device evidence');

    const newer = reloaded.fiveDraftWriter('linear',0,'free',id);
    const closing = newer(step(2,21));
    d.store()[fiveKey].slots[task] = {id,closed:true,at:Date.now()};
    assert.equal(reloaded.readFive().drafts[task],undefined);
    waiting.shift()();
    await closing;
    await newer(step(2,22));
    assert.equal(d.store()[fiveKey].slots[task].closed,true);
    const replay = reloaded.newFiveAttempt();
    const next = reloaded.fiveDraftWriter('linear',0,'free',replay)(step(0,30));
    waiting.shift()();
    await next;
    await newer(step(2,23));
    assert.equal(d.store()[fiveKey].slots[task].id,replay,'an old page cannot replace a fresh run');
    assert.equal(memory.size,0);

    const fastEdits = reloaded.fiveDraftWriter('linear',0,'free',replay);
    const firstEdit = fastEdits(step(0,31));
    waiting.shift()(); // The callback committed; its Web Lock promise still has to settle.
    const lastEdit = fastEdits(step(0,32));
    await new Promise(resolve => setTimeout(resolve,0));
    assert.equal(waiting.length,1,'the edit arriving during release schedules a new flush');
    waiting.shift()();
    await Promise.all([firstEdit,lastEdit]);
    assert.equal(d.store()[fiveKey].slots[task].draft.settings.selection,32);
    assert.equal(memory.size,0);
  } finally {
    if (previous) Object.defineProperty(navigator,'locks',previous);
    else delete navigator.locks;
  }
});

test('a typed answer comes back after a refresh in every form the field accepts, and nothing else does', async () => {
  device();
  const attempt = newFiveAttempt();
  const saved = async answerText => {
    await saveFiveDraft('scale',1,'transfer',attempt,{index:0,step:'equation'});
    await saveFiveDraft('scale',1,'transfer',attempt,{index:0,step:'answer',answerText});
    return readFive().drafts['scale/1/transfer'].answerText;
  };
  for (const typed of ['7','-12','−12','–12','+3','1,200','1٬200','1 200','25%','25 %','٣٤','۳۴']) assert.equal(await saved(typed),typed);
  for (const typed of ['','x','12a','<b>','123456789012345']) assert.equal(await saved(typed),undefined);
});
