import assert from 'node:assert/strict';
import test from 'node:test';
import {timesFacts, advanceTimes, timesPeaks} from '../times-engine.js';
import {timesKey, readTimes, newTimesAttempt, saveTimesDraft, recordTimesAnswer, finishTimes, mergeTimesProgress, timesSummary, setTimesCalibration, setTimesTiming} from '../times-progress.js';
import {academyStars} from '../academy-stars.js';
import {passportProgress} from '../passport.js';
import {importGuestProgress, mergeProgressKey} from '../progress-merge.js';
import {docLimit,validateDoc,encodeDoc,decodeDoc} from '../api/src/protocol.js';
const day=86400000;
const start=Date.UTC(2025,9,1);
const event=(id,at,attemptId,answer,elapsedMs=1400) => ({id,at,attemptId,answer,elapsedMs});
const known=id => timesFacts.find(f=>f.id===id).answer;
const ask=(id,at,promptId,answers=[])=>({mode:'daily',row:0,current:id,startedAt:at,promptId,phase:'question',helped:false,answers});
const feedback=q=>({...q,phase:'feedback',answers:[...q.answers,{id:q.current,correct:true,fast:true,assisted:false,answer:'12345'}]});
const receipt=(id,at,draft)=>({sessions:{[id]:{at,draft}}});
const run=i=>String(start+i).padStart(16,'0')+'-run-id-1234';
const msStars=doc=>academyStars(key=>key===timesKey?doc:{}).areas.find(a=>a.id==='times').stars;
function device(){
  const stores=new Map();let user='student-a';
  globalThis.window={AstroAccounts:{scope:()=>user,load:()=>structuredClone(stores.get(user)||{}),save:(_,v)=>stores.set(user,structuredClone(v))}};
  return {profile:id=>{user=id},raw:()=>stores.get(user) || {}};
}
test('checkpoints identify the original prompt and signed-in profile; no digits, calibration samples or open-only awards are saved',async()=>{
  const d=device(), id=newTimesAttempt(), q=ask('7x8',start,'stable-prompt');
  await saveTimesDraft(id,{...q,typed:'999',answer:'12345'});
  await setTimesCalibration(1200);await setTimesTiming(false);
  assert.equal(readTimes().extraMs,1200);assert.equal(readTimes().timed,false);
  assert.equal(d.raw().sessions[id].draft.typed,undefined);
  assert.equal(msStars(d.raw()),0);
  const rejected=await recordTimesAnswer(id,event('7x8',start+1,'stable-prompt',56),feedback(q));
  assert.equal(rejected.awarded,0);assert.equal(rejected.known,0);
  const note=event('7x8',start,'stable-prompt',56);
  const result=await recordTimesAnswer(id,note,feedback(q));
  assert.equal(result.awarded,1);assert.equal(result.peaks.known,1);
  assert.equal((await recordTimesAnswer(id,note,feedback(q))).awarded,0);
  assert.equal(readTimes().draft.phase,'feedback');
  assert.ok(!JSON.stringify(d.raw()).includes('12345'));
  const unsanitized=structuredClone(d.raw());unsanitized.sessions[id].draft.typed='765';
  assert.equal(importGuestProgress({[timesKey]:unsanitized},{})[timesKey].sessions[id].draft.typed,undefined);
  validateDoc('times',d.raw());
  d.profile('student-b');
  assert.equal(readTimes().known,0);assert.equal(readTimes().draft,null);
  await saveTimesDraft(id,q);assert.equal(readTimes().draft,null);
  d.profile('guest');
  await saveTimesDraft(newTimesAttempt(),q);assert.equal(readTimes().draft,null);
  d.profile('student-a');assert.equal(readTimes().known,1);
});
test('real spaced recall earns lasting stars and a passport proof; a later setback changes review but never erases either',()=>{
  const responses=[[0,1],[1,2],[4,3]];
  let left={};for(const [n,k] of responses) left=advanceTimes(left,event('7x8',start+n*day,'proof-'+k,56));
  assert.deepEqual(timesPeaks(left),{known:1,fast:1,retained:1});assert.equal(msStars(left),4);
  const read=doc=>key=>key===timesKey?doc:{};
  assert.equal(passportProgress('thinking',read(left)),1);
  const slow=advanceTimes(left,event('7x8',start+16*day,'miss',50,8000));
  assert.equal(timesSummary(slow).mastered,0);
  assert.equal(msStars(slow),4);assert.equal(passportProgress('thinking',read(slow)),1);
  const right=advanceTimes({},event('8x7',start+8*day,'other',56,null));
  const merged=mergeProgressKey(timesKey,{},slow,right);
  assert.equal(msStars(merged),5);
  assert.deepEqual(mergeProgressKey(timesKey,{},right,slow),merged);
  assert.deepEqual(importGuestProgress({[timesKey]:right},{[timesKey]:merged})[timesKey],merged);
});
test('concurrent rows and completions keep individual checkpoints, fixed-size tombstones suppress stale drafts',async()=>{
  const d=device(), id=newTimesAttempt();
  let answers=[], result, stale;
  for(let i=0;i<6;i++){
    const q=ask('2x'+(i+1),start+i*10000,'prompt-'+i,answers);
    await saveTimesDraft(id,q);
    if(i===0)stale=structuredClone(d.raw());
    const done=feedback(q);
    result=await recordTimesAnswer(id,event(q.current,q.startedAt,q.promptId,known(q.current)),done);
    answers=done.answers;
  }
  assert.equal(result.draft,null);assert.equal(result.recent[0].total,6);
  const final=await finishTimes(id,result.recent[0]);
  assert.deepEqual(final.recent,result.recent);
  assert.equal(final.awarded,0);
  const close=structuredClone(d.raw());const q=ask('5x2',start+day,'other');
  const other=receipt(run(3),q.startedAt,q);
  const merged=mergeTimesProgress(stale,other,close);
  assert.deepEqual(timesSummary(merged).drafts.map(d=>d.runId),[run(3)]);
  const many=Array.from({length:20},(_,i)=>receipt(run(i+10),start+i,ask('1x2',start+i,'more-'+i)));
  const bounded=mergeTimesProgress(...many);
  assert.equal(Object.keys(bounded.sessions).length,12);
  assert.deepEqual(mergeTimesProgress(bounded,many[0]),bounded);
  assert.deepEqual(mergeTimesProgress(...many.toReversed()),bounded);
});
test('full lifelong map and twelve paused rounds stay bounded; API rejects unrestricted fields and excessive payload elements',async()=>{
  const doc={facts:{}};
  for(const {id,answer} of timesFacts){
    let one={};
    for(let n=0;n<20;n++)one=advanceTimes(one,event(id,start+n*4*day,('prompt-'+id+'-'+n).padEnd(65,'x'),answer));
    doc.facts[id]=one.facts[id];
  }
  const all=mergeTimesProgress(doc,...Array.from({length:12},(_,i)=>receipt(run(i),start+i,ask('3x4',start+i,'uuid-'+i))));
  validateDoc('times',all);
  assert.ok(Buffer.byteLength(JSON.stringify(all))<docLimit('times'));
  assert.deepEqual(await decodeDoc(await encodeDoc(all,'times'),'times'),all);
  assert.equal(Object.keys(all.facts).length,100);
  assert.throws(()=>validateDoc('times',{...all,facts:{...all.facts,'99x1':all.facts['1x1']}}));
  assert.throws(()=>validateDoc('times',{...all,facts:{'7x8':{...all.facts['1x1'],input:'arbitrary'}}}));
  assert.throws(()=>validateDoc('times',{...all,facts:{'7x8':{...all.facts['1x1'],recent:Array(9).fill([start,'x',2])}}}));
  const id=Object.keys(all.sessions)[0];
  assert.throws(()=>validateDoc('times',{...all,sessions:{[id]:{...all.sessions[id],draft:{...all.sessions[id].draft,typed:'56'}}}}));
});
