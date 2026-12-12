import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceTimes, mergeTimes, pickTimesFact, timesCalibration, timesFacts, timesOutcome,
  timesPeaks, timesSummary, timesThreshold } from '../times-engine.js';

const D = 86400000, start = Date.UTC(2026,5,4,23,55);
const key = '7x8', reverse = '8x7';
const byId = new Map(timesFacts.map(f => [f.id,f]));
const pair = f => [f.a,f.b].sort((a,b) => a-b).join('x');
function submit(doc,id,at,overrides={}) {
  return advanceTimes(doc,{id,at,attemptId:id+'-'+at,answer:String(byId.get(id).answer),elapsedMs:1400,...overrides});
}
const cell = (doc,id=key,at=start) => timesSummary(doc,at).cells[id];
function seedRandom(seed) {
  let state = seed;
  return () => ((state = (Math.imul(1664525,state)+1013904223) >>> 0) / 4294967296);
}

test('the 100 oriented self-produced items are immutable and typed arithmetic is checked exactly', () => {
  assert.equal(timesFacts.length,100);
  assert.equal(new Set(timesFacts.map(f => f.id)).size,100);
  for (const f of timesFacts) {
    assert.equal(f.id,f.a+'x'+f.b);
    assert.equal(f.answer,f.a*f.b);
    assert.ok(Object.isFrozen(f));
    for (const answer of [f.answer,String(f.answer),' '+f.answer+' '])
      assert.deepEqual(timesOutcome({id:f.id,answer,elapsedMs:1000}),{correct:true,fast:true,assisted:false});
  }
  for (const bad of ['', '5.6', '0x38','56!', '7x8', null, '5 6','5e1'])
    assert.equal(timesOutcome({id:key,answer:bad,elapsedMs:800}).correct,false);
  for (const localized of ['٥٦','۵۶','５６']) assert.equal(timesOutcome({id:key,answer:localized}).correct,true);
  assert.throws(() => submit({},'0x5',start));
  assert.throws(() => advanceTimes({},{id:key,attemptId:'?',at:start}));
  assert.throws(() => advanceTimes({},{id:key,attemptId:'valid',at:NaN}));
});

test('elapsed threshold adjusts for product length and motor calibration; untimed, aided, or implausibly instant answers never prove speed', () => {
  assert.deepEqual([6,56,100].map(a => timesThreshold(a)),[4000,4600,5200]);
  assert.equal(timesCalibration([3000,1100,2500]),1500);
  assert.equal(timesCalibration([{ms:1600,digits:2},{ms:800,digits:1},{ms:2200,digits:3}]),0);
  assert.equal(timesCalibration([12000,8000,6000]),3000);
  for (const samples of [[],[1],[600,900,NaN],[600,1,900],null]) assert.equal(timesCalibration(samples),0);
  for (const ms of [null,NaN,-5,0,199,4601,Infinity,600000])
    assert.equal(timesOutcome({id:key,answer:56,elapsedMs:ms}).fast,false);
  assert.equal(timesOutcome({id:key,answer:56,elapsedMs:4600}).fast,true);
  assert.equal(timesOutcome({id:key,answer:56,elapsedMs:7000,extraMs:2400}).fast,true);
  assert.equal(timesOutcome({id:key,answer:56,elapsedMs:7601,extraMs:60000}).fast,false);
  assert.equal(timesOutcome({id:key,answer:56,elapsedMs:500,assisted:true}).fast,false);
  let d = submit({},key,start,{assisted:true});
  assert.equal(cell(d).stage,0);
  d = submit(d,key,start+20000);
  assert.equal(cell(d).stage,1);
  d = submit(d,key,start+D,{elapsedMs:null});
  assert.equal(cell(d).stage,1);
  assert.equal(cell(d).lastOutcome,'untimed');
});

test('an immediate reversal is rehearsal; a fresh reciprocal earns its own proof', () => {
  const first = submit({},key,start);
  assert.equal(cell(first).stage,2);
  assert.equal(cell(first,reverse).stage,0);
  const reversed = submit(first,reverse,start+10000);
  assert.equal(cell(reversed,reverse).stage,1);
  assert.equal(cell(reversed,reverse).lastOutcome,'rehearsal');
  const cold = submit(reversed,reverse,start+190000);
  assert.equal(cell(cold,reverse).stage,2);
  assert.equal(cell(cold,key).attempts,1);
});

test('24h and 72h are actual elapsed time, even just across midnight; earlier visits or repeats cannot certify retention', () => {
  let d = submit({},key,start);
  assert.equal(cell(d,key,start+D-1).due,false);
  assert.equal(cell(d,key,start+D).due,true);
  // A new calendar date, only ten minutes later.
  const midnight = submit(d,key,start+10*60000);
  assert.equal(cell(midnight).stage,2);
  const early = submit(d,key,start+D-1);
  assert.equal(cell(early).stage,2);
  d = submit(d,key,start+D);
  assert.equal(cell(d).stage,3);
  assert.equal(cell(submit(d,key,start+4*D-1)).stage,3);
  d = submit(d,key,start+4*D);
  assert.equal(cell(d).stage,4);
  assert.equal(cell(d,key,start+18*D-1).due,false);
  assert.equal(cell(d,key,start+18*D).due,true);
  assert.deepEqual(timesPeaks(d),{known:1,fast:1,retained:1});
});

test('weak recall returns for practice, honors remain earned, and 2 later clean days restore current confidence', () => {
  let d = {};
  for (const offset of [0,D,4*D]) d = submit(d,key,start+offset);
  for (const overrides of [{assisted:true},{elapsedMs:null}]) {
    assert.equal(cell(submit(d,key,start+5*D,overrides)).stage,4);
  }
  for (const bad of [{answer:'54'},{elapsedMs:15000}]) {
    let weak = submit(d,key,start+5*D,bad);
    assert.equal(cell(weak).stage,3);
    assert.equal(cell(weak).earned,4);
    assert.equal(cell(weak).reinforce,true);
    weak = submit(weak,key,start+5*D+6000);
    assert.equal(cell(weak).stage,3);
    weak = submit(weak,key,start+6*D);
    assert.equal(cell(weak).stage,3);
    weak = submit(weak,key,start+7*D);
    assert.equal(cell(weak).stage,4);
  }
});

test('a single fast day can build confidence across the board, but even 99 fully retained facts cannot produce 100%', () => {
  const squares = timesFacts.filter(f => f.a === f.b), forward = timesFacts.filter(f => f.a < f.b);
  const order = [...squares,...forward,...forward.map(f => byId.get(f.b+'x'+f.a))];
  let d = {};
  for (const [pass,day] of [0,1,4].entries()) {
    for (const [n, f] of order.entries()) {
      if (pass === 2 && n === 99) {
        const partial = timesSummary(d);
        assert.equal(partial.mastered,99);
        assert.equal(partial.percent,99);
      }
      const group = Math.floor(n/6);
      d = submit(d,f.id,start+day*D + group*20*60000 + n*8000);
    }
    const s=timesSummary(d);
    assert.equal(s.known,100);
    assert.equal(s.fast,100);
    assert.equal(s.percent,[60,82,100][pass]);
    assert.equal(s.mastered,pass === 2 ? 100 : 0);
  }
  // Full mastery is also conditioned on present evidence, even one last slip.
  const slip = submit(d,key,start+7*D,{answer:'55'});
  assert.equal(timesSummary(slip).percent,99);
  assert.equal(timesPeaks(slip).retained,100);
});

test('offline evidence unites in either order; retry and shared prompt UUID earn once, conflicting parallel answers queue a review', () => {
  const a = submit({},key,start), b = submit({},key,start+D), c = submit({},key,start+4*D);
  const joined = mergeTimes(a,b,c);
  assert.deepEqual(mergeTimes(c,mergeTimes(b,a)),joined);
  assert.deepEqual(mergeTimes(joined,b,c,joined),joined);
  assert.deepEqual(mergeTimes(mergeTimes(a,b),c),mergeTimes(a,mergeTimes(b,c)));
  assert.equal(cell(joined).stage,4);
  assert.equal(cell(joined).attempts,3);
  assert.deepEqual(submit(joined,key,start+D,{answer:'0'}),joined);
  const miss = submit({},key,start+4*D,{answer:'54'});
  const conflict = mergeTimes(joined,miss);
  assert.deepEqual(conflict,mergeTimes(miss,joined));
  assert.equal(cell(conflict).attempts,3);
  assert.equal(cell(conflict).lastOutcome,'miss');
  assert.equal(cell(conflict).stage,3);
  const lucky = submit(submit(submit({},key,start),key,start+D),key,start+3*D,{answer:'0'});
  assert.equal(cell(submit(lucky,key,start+4*D)).stage,3);
});

test('a historical medal built entirely across offline branches survives a later setback, compaction and redundant sync', () => {
  const witnesses = [0,1,4].map(days => submit({},key,start+days*D));
  assert.ok(witnesses.every(doc => doc.facts[key].cert.length === 1));
  const joined = mergeTimes(...witnesses);
  const missed = submit({},key,start+5*D,{answer:'54'});
  let more = {};
  for (let day=6;day<30;day++) more=submit(more,key,start+day*D,{elapsedMs:null});
  const offline = mergeTimes(missed,more);
  const right = mergeTimes(...witnesses,offline);
  const left = mergeTimes(mergeTimes(joined,missed),more);
  assert.deepEqual(left,right);
  assert.equal(cell(right).stage,3);
  assert.equal(timesPeaks(right).retained,1);
  assert.deepEqual(timesPeaks(mergeTimes(left,joined,missed)),timesPeaks(right));
});

test('a fresh daily round rotates unseen, overdue and weak facts, avoids reverse recency even on reload, and respects every row', () => {
  let d = submit({},'7x8',start,{answer:'0'});
  d = submit(d,'6x9',start);
  for (const [n,id] of ['1x3','4x5','2x7'].entries()) d = submit(d,id,start+D+n*6000);
  const rng = seedRandom(42), options = {now:start+2*D,random:rng};
  assert.equal(pickTimesFact(d,{...options,turn:0}).id,'6x9');
  assert.equal(pickTimesFact(d,{...options,turn:2}).id,'7x8');
  assert.ok(!cell(d,pickTimesFact(d,{...options,turn:1}).id).attempts);
  for (let row=1;row<=10;row++) {
    const recent = [];
    for (let turn=0;turn<15;turn++) {
      const f = pickTimesFact({}, {...options,row,recent,turn});
      assert.equal(f.a,row);
      assert.ok(!recent.slice(-3).map(id=>pair(byId.get(id))).includes(pair(f)));
      recent.push(f.id);
    }
  }
  const chosen = new Set(Array.from({length:100},(_,n)=>pickTimesFact({},{random:()=>n/100}).id));
  assert.ok(chosen.size>60);
  assert.throws(()=>pickTimesFact({},{row:11}),RangeError);
});

test('the evidence is bounded after years of practice and merging old snapshots cannot revive an evicted turn', () => {
  let first = submit({},key,start), d = first;
  for (let day=1;day<=240;day++) d=submit(d,key,start+day*D);
  assert.ok(d.facts[key].stamps.length<=16);
  assert.equal(d.facts[key].recent.length,8);
  assert.equal(d.facts[key].cert.length,3);
  assert.deepEqual(mergeTimes(d,first),d);
  assert.deepEqual(submit(d,key,start,{answer:'0'}),d);
  const full = {version:1,facts:Object.fromEntries(timesFacts.map(f => {
    const record = structuredClone(d.facts[key]);
    record.recent = record.recent.map(([at,,kind],index) => [at,'a'.repeat(70)+index,kind]);
    return [f.id,record];
  }))};
  assert.ok(Buffer.byteLength(JSON.stringify(full))<115000);
  assert.ok(!JSON.stringify(d).includes('"answer"'));
  const clean = mergeTimes({facts:{constructor:{known:true},'11x0':{known:true},[key]:{cert:[start,start+1,start+2],stamps:['bad'],recent:[['x']],known:'yes'}}});
  assert.equal(cell(clean).earned,0);
  assert.deepEqual(Object.keys(clean.facts),[key]);
});

test('six-question adaptive daily sessions can reach genuine 100% through normal selection', () => {
  const random = seedRandom(8291);
  let d = {}, finishedDay;
  for (let day=0; day<160 && finishedDay === undefined; day++) {
    for (let session=0;session<2;session++) {
      const recent=[];
      for (let turn=0;turn<6;turn++) {
        const at=start+day*D+session*3*3600000+turn*12000;
        const f=pickTimesFact(d,{recent,turn,now:at,random});
        assert.ok(!recent.slice(-3).map(id=>pair(byId.get(id))).includes(pair(f)));
        d=submit(d,f.id,at);
        recent.push(f.id);
      }
    }
    if (timesSummary(d).percent === 100) finishedDay=day;
  }
  assert.ok(finishedDay >= 4 && finishedDay < 90, 'Expected mixed practice to produce full retention within one term; day '+finishedDay);
});

test('a missed packet returns after three intervening products and a successful repair is not forced again', () => {
  const responses = ['7x8','7x2','7x5','7x3'].map((id,i)=>({id,correct:i!==0}));
  const next = list => pickTimesFact({}, {row:7,recent:list.map(a=>a.id),responses:list,random:()=>0}).id;
  assert.notEqual(next(responses.slice(0,3)),'7x8');
  assert.equal(next(responses),'7x8');
  assert.notEqual(next([...responses,{id:'7x8',correct:true}]),'7x8');
});

test('a recommended row rehearses its previously missed item behind other transmissions', () => {
  const responses=['7x3','7x4','7x5'].map(id=>({id,correct:true}));
  const choose = list => pickTimesFact({}, {row:7, responses:list, recent:list.map(a=>a.id),
    reinforceId:'7x8',random:()=>0}).id;
  assert.notEqual(choose(responses.slice(0,2)),'7x8');
  assert.equal(choose(responses),'7x8');
  assert.notEqual(choose([...responses,{id:'7x8',correct:true}]),'7x8');
});

test('an early mixed broadcast samples the upper factors and uses different products after success', () => {
  for (let seed=0;seed<25;seed++) {
    const random=seedRandom(seed), recent=[], responses=[], pairs=new Set();
    let doc={}, upper=0;
    for(let turn=0;turn<6;turn++){
      const now=start+turn*10000;
      const f=pickTimesFact(doc,{now,turn,recent,responses,random});
      assert.ok(!pairs.has(pair(f)), 'a recalled product is already represented in this transmission');
      if ([6,7,8,9].includes(f.a) && [6,7,8,9].includes(f.b)) upper++;
      pairs.add(pair(f)); recent.push(f.id); responses.push({id:f.id,correct:true});
      doc=submit(doc,f.id,now);
    }
    assert.ok(upper>=1, 'a beginner mixed round samples beyond easy fives and tens');
  }
});
