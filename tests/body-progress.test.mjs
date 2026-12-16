import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyKey, bodyIds, bodyCount, advance, stateFor, summary, resumeHref } from '../body-progress.js';
import { tours } from '../body-tours.js';
import { academyStars } from '../academy-stars.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';
import { validateDoc } from '../api/src/protocol.js';

const merge = (...docs) => mergeProgressKey(bodyKey,...docs);
const chart = doc => academyStars(key =>
  key === bodyKey ? doc : key === 'astromatika.station.v1' ? {track:'body'} : {});

function fixture(t,initial = {}) {
  const previous = globalThis.window;
  const records = new Map([['learner',initial]]);
  let owner = 'learner', writes = 0;
  const read = () => structuredClone(records.get(owner) || {});
  const write = doc => {
    validateDoc('body',doc);
    records.set(owner,structuredClone(doc));
    writes++;
  };
  globalThis.window = {AstroAccounts:{
    scope:() => owner,
    confirmedProgress:key => key === bodyKey && owner !== 'guest' && {},
    load:key => { assert.equal(key,bodyKey); return read(); },
  }};
  t.after(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
  return {
    read, writes:() => writes, change:id => { owner = id; },
    act:(action,id='itch') => advance(id,action,write),
  };
}

test('opening a tour, reviewing previous steps and retrying cannot inflate discovery badges',async t=>{
  const {act,read,writes,change} = fixture(t);
  assert.equal(resumeHref(read()),'#body');
  change('guest');
  await act('enter');
  assert.equal(writes(),0);
  change('learner');
  await act('enter');
  await act('enter');
  await act('correct');
  await act('check');
  assert.equal(writes(),1);
  assert.equal(chart(read()).goal.href,'#body/itch');
  await act('step1');
  await act('step2');
  await act('step1');
  assert.deepEqual(stateFor('itch'),{step:2,solved:false});
  await act('check');
  const before = read();
  await act('retry');
  assert.deepEqual(read(),before,'wrong choices are never stored');
  assert.equal(chart(read()).stars,0);
  const receipts = await Promise.all([act('correct'),act('correct')]);
  assert.deepEqual(receipts.map(s=>s.awarded).sort(),[0,1]);
  assert.deepEqual(stateFor('itch'),{step:3,solved:true});
  assert.equal(summary(read()).done,1);
  assert.equal(summary(read()).resume,false);
  assert.equal(chart(read()).goal.href,'#body');
  assert.equal(chart(read()).stars,1);
  const earned = read();
  for (const action of ['enter','step1','step2','check','retry','correct']) await act(action);
  assert.deepEqual(read(),earned);
  change('sibling');
  assert.deepEqual(stateFor('itch'),{step:0,solved:false});
  await assert.rejects(act('enter','unknown'));
  await assert.rejects(act('unknown'));
  assert.equal(chart(read()).stars,0);
});

test('device conflicts, duplicate guest imports, and stale clocks preserve the furthest step in each tour',()=>{
  const base = {tours:{itch:2},last:{id:'itch',at:1}};
  const a = {tours:{itch:4,blink:1},last:{id:'blink',at:9}};
  const b = {tours:{itch:3,cut:4,blink:2},last:{id:'cut',at:12}};
  const combined = {tours:{itch:4,cut:4,blink:2},last:{id:'cut',at:12}};
  assert.deepEqual(merge(base,a,b),combined);
  assert.deepEqual(merge(base,b,a),combined);
  assert.deepEqual(merge(a,b,combined),combined);
  assert.deepEqual(importGuestProgress({[bodyKey]:a},{[bodyKey]:b})[bodyKey],combined);
  assert.equal(chart(combined).stars,2);
  assert.equal(resumeHref(combined),'#body/blink');
  const tie = {tours:{sleep:2},last:{id:'sleep',at:9}};
  assert.deepEqual(merge({},a,tie),merge({},tie,a));
  const invalid = {tours:{a:4,pulse:75,sleep:'4',blink:[],itch:1.5},last:{id:'unknown',at:1}};
  assert.equal(chart(invalid).stars,0);
  assert.deepEqual(merge({},invalid,combined),combined);
});

test('a finished 24-tour atlas keeps every discovery when a learner starts the expanded atlas',async t=>{
  // This is the v1 roster as it shipped, independent of the current content list.
  const original = [
    'itch','sweat','sleep','memory','volume','balance','sugar','brush',
    'pupil','blink','smell','sneeze','breath','hiccup','pulse','blood',
    'digestion','hunger','elbow','effort','joint','reflex','touch','cut',
  ];
  const legacy = {tours:Object.fromEntries(original.map(id=>[id,4])),last:{id:'cut',at:1}};
  assert.equal(bodyKey,'astromatika.body.v1');
  assert.deepEqual(bodyIds.slice(0,original.length),original);
  validateDoc('body',legacy);
  const {read,act} = fixture(t,legacy);
  assert.equal(summary(read()).done,24);
  assert.equal(chart(read()).stars,24);
  assert.equal(chart(read()).goal.href,'#body');
  assert.equal(stateFor('dry').solved,false);
  await act('enter','dry');
  await act('step1','dry');
  assert.equal(resumeHref(read()),'#body/dry');
  for (const action of ['step2','check','correct']) await act(action,'dry');
  assert.deepEqual(read().tours,{...legacy.tours,dry:4});
  assert.equal(chart(read()).stars,25);
  const remote = {tours:{itch:2,freeze:3},last:{id:'freeze',at:read().last.at+1}};
  const joined = merge(legacy,read(),remote);
  assert.deepEqual(joined.tours,{...legacy.tours,dry:4,freeze:3});
  assert.equal(resumeHref(joined),'#body/freeze');
  assert.deepEqual(merge(legacy,joined,legacy),joined);
  assert.deepEqual(importGuestProgress({[bodyKey]:legacy},{[bodyKey]:joined})[bodyKey],joined);
  validateDoc('body',joined);
});

test('the browser and account server agree on all tour IDs, completion steps and the star limit',async t=>{
  const {act,read} = fixture(t);
  assert.deepEqual(tours.map(tour=>tour.id),bodyIds);
  assert.equal(new Set(bodyIds).size,bodyCount);
  for (const id of bodyIds) {
    for (const action of ['enter','step1','step2','check']) await act(action,id);
    assert.equal(resumeHref(read()),'#body/'+id);
    assert.equal((await act('correct',id)).awarded,1);
  }
  const final = read();
  assert.equal(chart(final).stars,bodyCount);
  assert.equal(summary(final).done,bodyCount);
  assert.equal(summary(final).resume,false);
  assert.deepEqual(merge(final,final,final),final);
  assert.deepEqual(Object.keys(final).sort(),['last','tours']);
});
