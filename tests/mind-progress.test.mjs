import assert from 'node:assert/strict';
import test from 'node:test';
import { academyStars } from '../academy-stars.js';
import { passportProgress } from '../passport.js';
import { mindKey, mindLevels, mindTotal, mindIds, levelState, updateLevel, summary, resumeHref } from '../mind-progress.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';
import { validateDoc } from '../api/src/protocol.js';
import { spatial } from '../mind-spatial.js';
import { rules } from '../mind-rules.js';

const merge = (...docs) => mergeProgressKey(mindKey,...docs);
const stats = doc => {
  const read = key => key === mindKey ? doc : key === 'astromatika.station.v1' ? {track:'mind'} : {};
  const stars = academyStars(read);
  return {summary:summary(doc), stars:stars.stars, next:stars.goal.href, stamps:passportProgress('thinking',read)};
};

function fixture(t) {
  let owner = 'learner', writes = 0;
  const records = new Map();
  const account = {
    scope:() => owner,
    confirmedProgress:key => owner !== 'guest' && key === mindKey && {},
    load:key => {
      assert.equal(key,mindKey);
      return structuredClone(records.get(owner)) || {};
    },
    save:(key,value) => {
      assert.equal(key,mindKey);
      validateDoc('mind',value);
      writes++;
      records.set(owner,structuredClone(value));
    }
  };
  const before = globalThis.window;
  globalThis.window = {AstroAccounts:account};
  t.after(() => {
    if (before === undefined) delete globalThis.window;
    else globalThis.window = before;
  });
  return {
    act:(action,art,seed) => updateLevel('safe',2,action,seed,art),
    read:() => account.load(mindKey),
    writes:() => writes,
    change:name => { owner = name; }
  };
}

test('examples, guided practice, hints, mistakes and repeated artwork cannot satisfy the independent checks', async t => {
  const {act,read,writes} = fixture(t);
  assert.equal(resumeHref(read()),'#mind');
  assert.deepEqual(levelState('safe',2),{seed:0,hits:0,assisted:false,demo:true,solved:false});
  await act('enter');
  await act('enter');
  assert.equal(writes(),1);
  assert.equal(resumeHref(read()),'#mind/safe/2');
  assert.equal((await act('correct','demo')).solved,false);
  assert.equal((await act('demo')).assisted,true);
  assert.equal((await act('correct','guided')).hits,0);
  assert.equal(levelState('safe',2).solved,true);
  for (const action of ['hint','wrong']) {
    const {seed} = await act('next');
    await act(action);
    assert.equal(levelState('safe',2,structuredClone(read())).assisted,true);
    assert.equal((await act('correct','hinted-' + seed)).hits,0);
  }
  const first = await act('next');
  assert.equal((await act('correct','circle')).hits,1);
  assert.equal(stats(read()).stars,0);
  assert.equal((await act('next')).assisted,false);
  assert.equal((await act('wrong',null,first.seed)).assisted,false,'stale tab must not taint a new puzzle');
  assert.equal((await act('correct','circle')).hits,1,'shuffling the choices is not a new problem');
  await act('next');
  const won = await Promise.all([act('correct','square'),act('correct','square')]);
  assert.deepEqual(won.map(s=>s.awarded).sort(),[0,1]);
  const result = stats(read());
  assert.equal(result.summary.done,1);
  assert.equal(result.stars,1);
  assert.equal(result.stamps,1);
  assert.equal(result.summary.resume,false);
  assert.equal(result.next,'#mind');
  await act('next');
  await act('hint');
  assert.equal((await act('correct','triangle')).awarded,0);
  assert.equal(stats(read()).stars,1);
  assert.doesNotMatch(JSON.stringify(read()),/triangle|square|circle/);
});

test('account changes fence pending writes and every stage has its own bookmark',async t=>{
  const {act,read,writes,change} = fixture(t);
  change('guest');
  await act('enter');
  assert.equal(writes(),0);
  change('learner');
  await act('demo');
  await act('correct');
  await act('next');
  const pending = act('correct','lost upon changing profiles');
  change('sibling');
  assert.equal((await pending).awarded,0);
  assert.deepEqual(read(),{});
  change('learner');
  assert.equal(levelState('safe',2).solved,false);
  await updateLevel('tower',12,'enter');
  assert.equal(resumeHref(read()),'#mind/tower/12');
  assert.equal(stats(read()).next,'#mind/tower/12');
  await act('enter');
  assert.equal(resumeHref(read()),'#mind/safe/2');
  assert.equal(levelState('safe',2).seed,2);
  await assert.rejects(updateLevel('other',1,'enter'));
  assert.throws(()=>levelState('fold',13));
  assert.throws(()=>levelState('fold','1'));
});

const first = [2,'1'.repeat(64)], second = [3,'2'.repeat(64)];
const record = (seed,at,assisted,solved,proofs) => ({slots:{'safe/2':{at,seed,assisted,solved,proofs}}});
test('a later offline clock cannot undo learning, double-count or resurrect a finished puzzle',()=>{
  const base = record(2,1,false,false,[]);
  const hinted = record(2,15,true,false,[]);
  const solved = record(2,14,false,true,[first]);
  const next = record(3,3,false,true,[second]);
  assert.equal(levelState('safe',2,merge(base,base,hinted)).assisted,true);
  const same = merge(base,hinted,solved);
  assert.deepEqual(same,record(2,15,false,true,[first]));
  const combined = merge(base,same,next);
  assert.deepEqual(combined,record(3,15,false,true,[first,second]));
  assert.deepEqual(merge(base,next,same),combined);
  assert.deepEqual(merge(same,combined,next),combined);
  assert.deepEqual(merge(combined,hinted,solved),combined);
  assert.equal(stats(combined).stars,1);
  assert.deepEqual(importGuestProgress({[mindKey]:same},{[mindKey]:next})[mindKey],combined);
  const samePicture = record(3,3,false,true,[[3,first[1]]]);
  assert.equal(stats(merge(base,same,samePicture)).stars,0);
  const olderArtwork = record(3,2,false,true,[[2,'3'.repeat(64)],[3,first[1]]]);
  assert.equal(stats(merge(base,olderArtwork,same)).stars,1,'a conflicting first receipt cannot erase a complete pair');
  for (const bad of [null,[],[null],[[1,'x']],[[1,first[1]],second],[first,first]]) {
    const malformed = record(3,4,false,true,bad);
    assert.equal(stats(malformed).stars,0);
    assert.deepEqual(merge({},malformed,combined),combined);
  }
});

test('playing every stage awards exactly one star per stage in the journal and passport',async t=>{
  const {read} = fixture(t);
  let saves = 0;
  const save = doc => {
    saves++;
    window.AstroAccounts.save(mindKey,doc);
  };
  const games = [...spatial,...rules];
  const ids = games.map(game=>game.id);
  assert.deepEqual(ids,mindIds);
  assert.equal(new Set(ids).size,ids.length);
  for(const {id,make} of games) for(let n=1;n<=mindLevels;n++) {
    await updateLevel(id,n,'demo',0);
    for(let seed=1;seed<=3;seed++) {
      if(seed>1) await updateLevel(id,n,'next',seed-1);
      const {ask,art} = make(n,seed);
      const result = await updateLevel(id,n,'correct',seed,ask+' '+art,save);
      assert.equal(result.hits,seed-1,id+'/'+n);
      assert.equal(result.awarded,Number(seed===3));
    }
  }
  assert.equal(saves,3*mindTotal,'each correct response uses the room save callback');
  const doc = read();
  validateDoc('mind',doc);
  const result = stats(doc);
  assert.equal(result.stars,mindTotal);
  assert.equal(result.stamps,mindTotal);
  assert.equal(result.summary.done,mindTotal);
  assert.equal(result.summary.resume,false);
  assert.deepEqual(merge(doc,doc,doc),doc);
});
