import test from 'node:test';
import assert from 'node:assert/strict';
import { execute, missionAt, missions } from '../rover-model.js';
import { stageCount } from '../workshop-progress.js';
import { field } from '../rover-art.js';

test('every board works in rotation, has distinct consecutive tasks and a path within memory',()=>{
  assert.equal(missions.length, stageCount);
  for (let level=1; level<=missions.length; level++) {
    const programs = new Map();
    for (let seed=1; seed<=40; seed++) {
      const b=missionAt(level,seed);
      const {code,times,broken,rocks,gems,start,goal,variant} = b;
      assert.notEqual(variant,missionAt(level,seed+1).variant);
      const name = code+times;
      if (programs.has(name)) assert.equal(programs.get(name),variant);
      programs.set(name,variant);
      assert.ok(code.length<=6 && code.length<=b.limit);
      assert.ok(start.x!==goal.x || start.y!==goal.y);
      assert.equal(new Set([...rocks,...gems]).size,rocks.length+gems.length);
      if (level>=5 && level!==8) assert.ok(gems.length);
      assert.equal(execute(b,code,times).result,'ok');
      if (level>=8) assert.notEqual(execute(b,code,1).result,'ok');
      if (broken) {
        assert.ok(broken.length<=b.limit);
        assert.notEqual(execute(b,broken,times).result,'ok');
        assert.ok([...broken].some((_,i)=>broken.slice(0,i)+broken.slice(i+1)===code));
      }
      const image=field(b);
      assert.equal(image.match(/href="#rv-cell"/g).length,b.width*b.height);
      assert.equal((image.match(/data-cell="/g)||[]).length,gems.length+rocks.length);
    }
    assert.ok(programs.size>=3);
  }
});

test('turns pivot in place and command highlighting restarts with the next loop',()=>{
  const b=missionAt(9,1);
  const {frames}=execute(b,b.code,b.times);
  assert.deepEqual(frames.map(f=>f.i),[0,1,2,3,0,1,2,3]);
  assert.deepEqual(frames.map(f=>f.lap),[1,1,1,1,2,2,2,2]);
  assert.equal(frames[1].d,(b.start.d+1)%4);
  assert.equal(frames[0].x,frames[1].x);
  assert.equal(frames[0].y,frames[1].y);
  assert.equal(frames.at(-1).d,b.start.d);
  assert.deepEqual(frames.at(-1).picked,b.gems);
  assert.throws(()=>execute(b,'FFFFFF',1));
  assert.throws(()=>execute(b,'F',4));
});

test('success depends on destination, cargo and obstacles, accepting valid alternative programs',()=>{
  const b={...missionAt(6,2),width:3,height:3,start:{x:0,y:2,d:0},goal:{x:2,y:0},rocks:[],gems:['2,2']};
  assert.equal(execute(b,'FFRFF',1).result,'missing');
  assert.equal(execute(b,'RFFLFF',1).result,'ok');
  assert.equal(execute(b,'RFF',1).result,'short');
  const obstruction=execute({...b,rocks:['1,2']},'RFFLFF',1);
  assert.equal(obstruction.result,'blocked');
  assert.equal(obstruction.frames.length,2);
  assert.equal(obstruction.frames.at(-1).x,0);
  assert.equal(obstruction.frames.at(-1).i,1);
});

test('in every loop mission the memory limit requires repeating instructions',()=>{
  const programs=[''];
  for (const prefix of programs) if (prefix.length<6) {
    for (const cmd of 'FLR') programs.push(prefix+cmd);
  }
  for (let level=8; level<=12; level++) {
    for (let seed=1; seed<=missions[level-1].paths.length; seed++) {
      const board=missionAt(level,seed);
      const plain=programs.filter(code=>code && code.length<=board.limit);
      assert.equal(plain.some(code=>execute(board,code,1).result==='ok'),false);
    }
  }
});
