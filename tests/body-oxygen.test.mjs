import test from 'node:test';
import assert from 'node:assert/strict';
import { boardFor, circuits, guide, legFor, near, nextPracticeVariant, obstruction, oxygenTurn, practiceCount, stretch, validTrail } from '../body-oxygen.js';
import { bodyKey, mergeBody, resumeHref, storeOxygen } from '../body-progress.js';
import { validateDoc } from '../api/src/protocol.js';
import { mergeProgressKey } from '../progress-merge.js';
import { filmShots } from '../body-films.js';
import { tours } from '../body-tours.js';
import { motion } from '../body-motion.js';
import { senses } from '../body-senses.js';
import { care } from '../body-care.js';
import { daily } from '../body-daily.js';

test('all ten deliveries and fresh maps can be completed in blood-flow order',()=>{
  assert.equal(circuits.length,10);
  for(const {index,start} of circuits){
    const layouts = new Set();
    for(let variant=0;variant<4;variant++){
      const board = boardFor(index,variant);
      layouts.add(board.tiles.join(','));
      let path = [board.stops[0]];
      const next = guide(board,path);
      assert.ok(next.length>5);
      for(const tile of next){
        assert.ok(near(tile,path.at(-1)));
        assert.ok(validTrail(board,path));
        assert.equal(guide(board,path)[0],tile);
        const step = oxygenTurn(board,path,tile);
        assert.match(step.event,/^(stop[0-3]|finish)?$/);
        path = step.trail;
      }
      assert.equal(legFor(board,path),4);
      assert.equal(path[0],path.at(-1));
      assert.deepEqual(path.map(n=>board.tiles[n]).filter(x=>x>=0),[0,1,2,3,4].map(n=>(start+n)%4));
      assert.equal(new Set(path).size,path.length-1);
      assert.equal(validTrail(board,path),false);
    }
    assert.equal(layouts.size,4);
  }
});

test('optional practice keeps each skill and cycles through distinct solvable routes',()=>{
  for(const {index} of circuits){
    let board=boardFor(index);
    const {organ,start,title}=board;
    const layouts=new Set();
    for(let turn=0;turn<practiceCount;turn++){
      layouts.add(board.tiles.join(','));
      assert.deepEqual([board.organ,board.start,board.title],[organ,start,title]);
      assert.ok(guide(board,[board.stops[0]]).length>5);
      board=boardFor(index,nextPracticeVariant(board));
    }
    assert.equal(layouts.size,practiceCount);
    assert.deepEqual(board,boardFor(index));
  }
});

test('missed stations, collisions and dead ends have distinct recoverable outcomes',()=>{
  const b = boardFor(0);
  assert.equal(oxygenTurn(b,[0],7).event,'gap');
  assert.equal(oxygenTurn(b,[0],5).event,'trapped');
  assert.equal(guide(b,[0,5]),undefined);
  assert.deepEqual(oxygenTurn(b,[0,5],0),{trail:[0],event:'undo'});
  const maze = boardFor(3);
  assert.equal(oxygenTurn(maze,[8,7,6],11).event,'wrong');
  assert.equal(oxygenTurn(maze,[8,7,6,1,0,5],6).event,'crossed');
  assert.equal(validTrail(maze,[8,7,6,11]),false);
  assert.equal(validTrail(b,[0,4]),false);
});

test('one tap runs a straight line of free dots and never passes a station unasked',()=>{
  const first=boardFor(0);
  assert.deepEqual(first.tiles.slice(0,5),[0,-1,-1,-1,1]);
  assert.deepEqual(stretch(first,[0],4),[1,2,3,4]);
  assert.deepEqual(stretch(first,[0],1),[1]);
  assert.deepEqual(stretch(first,[0,1,2],0),[],'cannot pass over the line itself');
  for(const target of [0,6,19])assert.deepEqual(stretch(first,[0],target),[],String(target));
  let runs=0;
  for(const {index} of circuits)for(let variant=0;variant<practiceCount;variant++){
    const board=boardFor(index,variant);
    let trail=[board.stops[0]];
    // Every place along a whole solved circuit, with every target from there.
    for(const next of [...guide(board,trail)]){
      for(let target=0;target<board.tiles.length;target++){
        const way=stretch(board,trail,target);
        if(!way.length)continue;
        runs++;
        assert.equal(way.at(-1),target);
        way.forEach((n,i)=>{
          assert.ok(near(n,i?way[i-1]:trail.at(-1)));
          if(n===target)return;
          assert.equal(board.tiles[n],-1);
          assert.equal(obstruction(board,[...trail,...way.slice(0,i)],n),'');
        });
      }
      trail=oxygenTurn(board,trail,next).trail;
    }
  }
  assert.ok(runs>1000);
});

const draft = {cleared:2,variant:0,trail:[12,11,10],help:true,at:22};
test('account merge keeps mastery, draft and help flag while preserving old tours',()=>{
  const old = {tours:{itch:2},last:{id:'itch',at:20}};
  const a = {tours:{},oxygen:draft};
  const b = {tours:{pupil:4},oxygen:{...draft,cleared:1,at:30,trail:[15]}};
  const doc = mergeProgressKey(bodyKey,a,b,old);
  assert.deepEqual(doc,mergeBody(old,b,a));
  assert.deepEqual(doc.oxygen,draft);
  assert.equal(doc.tours.pupil,4);
  assert.equal(resumeHref(doc),'#body/oxygen');
  assert.equal(resumeHref(mergeBody(doc,{...old,last:{id:'itch',at:23}})),'#body/itch');
  validateDoc('body',doc);
  const tie={tours:{},oxygen:{...draft,trail:[12,11]}};
  assert.deepEqual(mergeBody(tie,a),mergeBody(a,tie));
  for(const bad of [{cleared:11},{cleared:-1},{variant:4},{help:'no'},{at:0},{trail:[1,1]},{trail:[20]},{trail:['name']},{name:'Ada'}]){
    assert.throws(()=>validateDoc('body',{tours:{},oxygen:{...draft,...bad}}));
  }
  assert.equal(mergeBody({tours:{},oxygen:{...draft,trail:[12,4]}}).oxygen,undefined);
});

test('guest, cross-level or stale writes cannot replace an independent run',t=>{
  const previous=globalThis.window;
  t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  let doc={tours:{itch:4},oxygen:draft},owner='learner';
  globalThis.window={AstroAccounts:{scope:()=>owner,load:()=>doc,confirmedProgress:()=>({})}};
  let writes=0;
  const write=value=>{validateDoc('body',value);doc=value;writes++;};
  storeOxygen({...draft,cleared:1,trail:[]},write);
  storeOxygen({...draft,cleared:4,trail:[]},write);
  assert.equal(writes,0);
  storeOxygen({...draft,trail:[],variant:1,help:false},write);
  assert.equal(doc.oxygen.cleared,2);
  assert.equal(doc.oxygen.variant,1);
  assert.equal(doc.tours.itch,4);
  owner='guest';
  storeOxygen({...draft,cleared:3,trail:[]},write);
  assert.equal(writes,1);
});

test('each of 42 tours offers three distinct, labelled film frames',()=>{
  const scenes={...motion,...senses,...care,...daily};
  assert.equal(tours.length,42);
  for(const tour of tours){
    const frames=filmShots(tour,scenes[tour.id]);
    assert.equal(new Set(frames.map(x=>x.label)).size,3,tour.id);
    assert.equal(new Set(frames.map(x=>x.url)).size,3,tour.id);
    assert.ok(frames.every(x=>x.alt&&x.label&&x.url.startsWith('data:image/svg+xml,')),tour.id);
    // A girl who hears the descriptions must be able to order the pictures too.
    assert.equal(new Set(frames.map(x=>x.alt)).size,3,tour.id);
  }
});
