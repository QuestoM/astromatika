import assert from 'node:assert/strict';
import test from 'node:test';
import { validateDoc } from '../api/src/protocol.js';
import { catalogRoute, tracks } from '../catalog.js';
import { PROGRESS_KEYS, mergeProgressKey } from '../progress-merge.js';
import { academyStars } from '../academy-stars.js';
import { passportProgress, passportRoute } from '../passport.js';
import { missionAt } from '../rover-model.js';
import { orderFor, countOrders } from '../market-model.js';
import { pizzaOrder } from '../pizza-orders.js';
import { report, stageCount, stageState, updateStage } from '../workshop-progress.js';

const fixtures = {
  market: {draft:[1,0,0,2,0,0,1,1,1,2], path:'area/classroom/lessons/shopping'},
  rover: {draft:[3,0,1,0,2,0,0], path:'area/skills/communication/programming'},
};
function learner(id, initial = {}) {
  const track = tracks[id];
  let raw = initial, writes = 0;
  const api = {workshop:id, load:()=>structuredClone(raw), save:doc=>{
    validateDoc(id,doc);
    raw = structuredClone(doc);
    writes++;
  }};
  const read = key => key === track.storage ? api.load() : key === 'astromatika.station.v1' ? {track:id} : {};
  return {
    read, doc:api.load, writes:()=>writes,
    state:(n=1)=>stageState(raw,n),
    play:(action,data,n=1,seed=stageState(raw,n).seed)=>updateStage(api,n,action,seed,data),
    resume:()=>track.resumeHref(raw),
    earned:()=>[track.summary(raw).done,academyStars(read).stars,passportProgress(track.area,read)]
  };
}

for (const [id,{draft,path}] of Object.entries(fixtures)) {
  const track = tracks[id];
  const merge = (...docs) => mergeProgressKey(track.storage,...docs);
  test(id+' uses one catalogue destination, persists the live draft and gives one star for two distinct unassisted wins',()=>{
    assert.equal(catalogRoute(path.split('/')).destination,'#'+id);
    assert.ok(PROGRESS_KEYS.includes(track.storage));
    const {read,play,writes,state,resume,earned,doc} = learner(id);
    assert.equal(resume(),'#'+id);
    play('enter');
    play('enter');
    assert.equal(writes(),1);
    play('edit',draft);
    const restored = learner(id,doc());
    assert.deepEqual(restored.state().draft,draft);
    assert.equal(passportRoute(track.area,read,id).href,'#'+id+'/1');
    assert.equal(academyStars(read).goal.href,'#'+id+'/1');
    assert.equal(play('correct',1).hits,0);
    assert.deepEqual(earned(),[0,0,0]);
    assert.deepEqual(play('next').draft,[]);
    for (const action of ['wrong','hint']) {
      play('edit',draft);
      play(action);
      assert.deepEqual(state().draft,draft);
      play('edit',[]);
      assert.ok(learner(id,doc()).state().assisted);
      assert.equal(play('correct',2).hits,0);
      play('next');
    }
    const old = state().seed;
    assert.equal(play('correct',2).hits,1);
    play('next');
    assert.equal(play('hint',undefined,1,old).assisted,false);
    assert.equal(play('correct',2).hits,1,'a repeated puzzle is not a second success');
    play('next');
    assert.equal(play('correct',3).awarded,1);
    assert.equal(play('correct',3).awarded,0);
    assert.deepEqual(earned(),[1,1,1]);
    assert.equal(resume(),'#'+id);
    assert.deepEqual(report(doc()).stars,[1]);
    play('next');
    assert.equal(play('correct',4).awarded,0);
    play('enter',undefined,12);
    play('enter',undefined,2);
    assert.equal(resume(),'#'+id+'/2');
    assert.deepEqual(earned(),[1,1,1]);
  });

  test(id+' retains offline wins and a single draft without duplicating a benefit on sync',()=>{
    const base = learner(id);
    base.play('correct',0);
    base.play('next');
    const a = learner(id,base.doc()), b = learner(id,base.doc());
    a.play('correct',1);
    b.play('hint');
    b.play('correct',1);
    b.play('next');
    b.play('correct',2);
    a.play('edit',draft,3);
    b.play('edit',draft,4);
    const result = merge(base.doc(),a.doc(),b.doc());
    validateDoc(id,result);
    assert.deepEqual(result,merge(base.doc(),b.doc(),a.doc()));
    assert.deepEqual(result,merge(a.doc(),result,b.doc()));
    assert.deepEqual(learner(id,result).earned(),[1,1,1]);
    assert.deepEqual(stageState(result,3).draft,draft);
    assert.deepEqual(stageState(result,4).draft,draft);
    assert.ok(stageState(result,1).solved);
    for (const other of [[],draft.slice(0,2)]) {
      const x=learner(id), y=learner(id);
      x.play('edit',draft);
      y.play('edit',other);
      y.play('enter');
      const xdoc=x.doc(), ydoc=y.doc();
      xdoc.slots[1].at=ydoc.slots[1].at=1;
      const resolved=merge({},xdoc,ydoc);
      assert.deepEqual(resolved,merge({},ydoc,xdoc));
      assert.ok([other.join(),draft.join()].includes(resolved.slots[1].draft.join()));
    }
  });

  test(id+' document accepts all stages and rejects unknown fields, malformed drafts, repeated or assisted proof',()=>{
    const player=learner(id);
    for (let n=1;n<=stageCount;n++) {
      player.play('correct',0,n);
      player.play('next',undefined,n);
      player.play('correct',1,n);
      player.play('next',undefined,n);
      player.play('edit',draft,n);
      player.play('correct',2,n);
    }
    assert.deepEqual(player.earned(),[stageCount,stageCount,stageCount]);
    assert.equal(player.resume(),'#'+id);
    assert.throws(()=>player.play('enter',undefined,stageCount+1));
    const slot=player.doc().slots[1];
    for (const invalid of [
      {notes:'text'},{slots:[]},{slots:{'01':slot}},{slots:{25:slot}},
      ...[{draft:['0']},{draft:[0,4]},{draft:[...draft,0]}, {draft:id==='rover'?[0]:[3]},
          {proofs:[[2,5],[2,6]]},{proofs:[[2,5],[3,5]]},{proofs:[[1,1]]},{proofs:[[4,1]]},
          {solved:false},{assisted:true},{at:0},{proofs:[[3,-1]]},{notes:'text'}]
        .map(bad=>({slots:{1:{...slot,...bad}}})),
    ]) assert.throws(()=>validateDoc(id,invalid),e=>e.status===400);
  });
}

test('both workshops resume the later stages offline with all six commands or shelf IDs',()=>{
  for (const id of ['rover','market']) {
    const {play,doc,resume}=learner(id);
    const draft=id==='rover'?[3,0,1,2,3,4,5,0,1]:[0,1,2,3,0,2,0,1,2,3];
    assert.throws(()=>play('edit',draft.slice(0,6),12));
    play('edit',draft,13);
    const a=learner(id,doc()), b=learner(id,doc());
    a.play('edit',draft,23);
    b.play('edit',draft,24);
    const merged=mergeProgressKey(tracks[id].storage,doc(),a.doc(),b.doc());
    validateDoc(id,merged);
    const restored=learner(id,merged);
    for (const n of [13,23,24]) assert.deepEqual(restored.state(n).draft,draft);
    assert.equal(resume(),'#'+id+'/13');
    for(const invalid of [[...draft,1],[1,6]]) {
      assert.throws(()=>play('edit',invalid,24));
      assert.throws(()=>validateDoc(id,{slots:{24:{...merged.slots[24],draft:invalid}}}),e=>e.status===400);
    }
  }
});

test('a repaired attempt never sends a learner back to the only version already credited',()=>{
  for (const [id,n,variant,period] of [
    ['rover',1,seed=>missionAt(1,seed).variant,missionAt(1,1).paths.length],
    ['rover',24,seed=>missionAt(24,seed).variant,missionAt(24,1).paths.length],
    ['market',1,seed=>orderFor(1,seed).proof,countOrders(1)-1],
    ['market',13,seed=>pizzaOrder(13,seed).proof,4],
  ]){
    const {play,state}=learner(id);
    const next=()=>play('next',variant(state(n).seed+1),n);
    play('correct',variant(1),n);
    next();
    play('correct',variant(2),n);
    next();
    for(let i=3;i<period+2;i++){
      assert.equal(state(n).seed,i);
      play('wrong',undefined,n);
      play('correct',variant(i),n);
      next();
    }
    assert.equal(state(n).seed,period+3);
    assert.equal(state(n).hits,1);
    assert.equal(play('correct',variant(state(n).seed),n).awarded,1);
  }
});
