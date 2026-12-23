import test from 'node:test';
import assert from 'node:assert/strict';
import { execute, missionAt, missions } from '../rover-model.js';
import { stageCount } from '../workshop-progress.js';
import { field, previewMotion } from '../rover-art.js';
import { hint, outcome } from '../rover-coach.js';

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
      if (b.repeat) assert.notEqual(execute(b,code,1).result,'ok');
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

test('jumps land two tiles away without collecting the skipped crystal',()=>{
  const b={...missionAt(13,1),width:4,height:3,start:{x:0,y:1,d:1},goal:{x:2,y:1},gems:['1,1'],rocks:[]};
  const jump=execute(b,'J',1);
  assert.equal(jump.result,'skipped');
  assert.equal(jump.frames[0].over,'1,1');
  assert.equal(jump.frames[0].x,2);
  assert.equal(execute(b,'FF',1).result,'ok');
  assert.equal(execute({...b,rocks:['1,1'],gems:[]},'J',1).result,'ok');
  const landing=execute({...b,rocks:['2,1']},'J',1);
  assert.equal(landing.result,'landing');
  assert.equal(landing.frames[0].x,b.start.x);
  assert.throws(()=>execute(b,'G',1));
  assert.throws(()=>execute(b,'J',2));
});

test('the same sensor command reads each new tile, including in a loop',()=>{
  const b=missionAt(18,1);
  const {frames}=execute(b,'FSF',3);
  const reads=frames.filter(f=>f.cmd==='S');
  assert.deepEqual(reads.map(f=>f.arrow),[true,false,true]);
  assert.deepEqual(reads.map(f=>f.i),[1,1,1]);
  assert.equal(reads[0].d,reads[1].d);
  assert.equal(reads[2].d,b.start.d);
  assert.equal(execute(b,'S',1).result,'ignore');
});

test('gliding collects crystals on every open tile, stops short of rocks and never wraps',()=>{
  const b=missionAt(21,1);
  const {frames,result}=execute(b,'GRF',1);
  assert.equal(result,'ok');
  assert.deepEqual(frames.map(f=>f.i),[0,0,0,1,2]);
  assert.deepEqual(frames.slice(0,3).map(f=>f.distance),[1,2,3]);
  assert.equal(frames[2].picked.length,b.gems.length);
  assert.equal(execute(b,'GG',1).result,'stalled');
  const edge={...b,rocks:[],start:{x:0,y:1,d:1}};
  assert.equal(execute(edge,'G',1).frames.at(-1).distance,b.width-1);
});

test('later stages require the new skill and repeating stages cannot be brute-forced in a single pass',()=>{
  for(let level=13;level<=missions.length;level++){
    const skill=level<=16?'J':level<=20?'S':'G';
    for(let seed=1;seed<=missions[level-1].paths.length;seed++){
      const b=missionAt(level,seed);
      const programs=[''];
      for(const prefix of programs) if(prefix.length<b.limit) {
        for(const cmd of b.moves) programs.push(prefix+cmd);
      }
      for(const code of programs.slice(1)){
        if(b.repeat)assert.notEqual(execute(b,code,1).result,'ok');
        if(!code.includes(skill))for(const count of b.repeat?[2,3]:[1]) {
          assert.notEqual(execute(b,code,count).result,'ok','stage '+level+', seed '+seed+', shortcut '+code+count);
        }
      }
    }
  }
});

test('blue rover turns in place via the short arc and reverses the changed suffix on deletion',()=>{
  const board=missionAt(3,1);
  const step=execute(board,'F',1).frames;
  const turn=execute(board,'FL',1).frames;
  const keys=previewMotion(board.start,step,turn);
  assert.equal(keys.length,2);
  assert.equal(keys[0].transform.split(' rotate')[0],keys[1].transform.split(' rotate')[0]);
  assert.match(keys[0].transform,/rotate\(0deg\)/);
  assert.match(keys[1].transform,/rotate\(-90deg\)/);
  const undo=previewMotion(board.start,turn,step);
  assert.match(undo[0].transform,/rotate\(270deg\)/);
  assert.match(undo[1].transform,/rotate\(360deg\)/);
  assert.equal(previewMotion(board.start,step,step).length,1);
});

test('extending a loop previews only the added lap, including sign reads and glides',()=>{
  for (const level of [9,16,18,20,23,24]) {
    const board=missionAt(level,1);
    const one=execute(board,board.code,1).frames;
    const all=execute(board,board.code,board.times).frames;
    const extra=all.slice(one.length);
    const movement=previewMotion(board.start,one,all);
    assert.equal(movement.length,1+extra.length+extra.filter(f=>f.over).length);
    const position=frame=>'translate('+(80*frame.x+40)+'px,'+(74*frame.y+37)+'px)';
    assert.ok(movement[0].transform.startsWith(position(one.at(-1))));
    assert.ok(movement.at(-1).transform.startsWith(position(board.goal)));
  }
});

test('every rendered preview stops at the actual last reachable cell, including bad landings',()=>{
  for(let level=1;level<=24;level++) {
    const board=missionAt(level,2);
    for(const cmd of board.moves) {
      const frames=execute(board,cmd.repeat(board.limit),board.repeat?3:1).frames;
      const end=frames.at(-1);
      const keys=previewMotion(board.start,[],frames);
      const last=keys.at(-1).transform;
      assert.ok(last.startsWith('translate('+(80*end.x+40)+'px,'+(74*end.y+37)+'px)'));
      const angle=Number(last.match(/rotate\((-?\d+)deg\)/)[1]);
      assert.equal((angle%360+360)%360,end.d*90);
      if (end.blocked) assert.deepEqual(keys.at(-1),keys.at(-2));
    }
  }
});

// Every program of up to three commands on the first boards of each stage,
// plus longer ones that fill the memory.
function* attempts() {
  for(let level=1;level<=missions.length;level++) for(let seed=1;seed<=4;seed++) {
    const board=missionAt(level,seed), moves=[...board.moves], times=board.repeat?[1,3]:[1];
    let programs=[''];
    for(let size=1;size<=Math.min(3,board.limit);size++) {
      programs=programs.flatMap(code=>moves.map(cmd=>code+cmd));
      for(const code of programs) for(const count of times) yield {board,code,times:count};
    }
    for(const cmd of moves) for(const count of times) yield {board,code:(cmd+board.code+cmd.repeat(6)).slice(0,board.limit),times:count};
  }
}

test('the explanation of a missed run matches what is on the board',()=>{
  const seen=new Set();
  for(const {board,code,times} of attempts()) {
    const verdict=execute(board,code,times), text=outcome(board,verdict), last=verdict.frames.at(-1);
    assert.doesNotMatch(text,/undefined|NaN|null/,code);
    if(verdict.result==='ok') continue;
    const target=last.target && last.target.x+','+last.target.y;
    if(verdict.result==='blocked') {
      assert.match(text,new RegExp('בפקודה '+(last.i+1)+' '));
      assert.equal(/סלע/.test(text),board.rocks.includes(target));
      assert.equal(/קצה הלוח/.test(text),!board.rocks.includes(target));
      if(board.repeat) assert.match(text,new RegExp('בחזרה '+last.lap+' '));
      if(/לעקוף/.test(text)) assert.ok(!board.moves.includes('J'));
    }
    if(verdict.result==='landing') {
      assert.match(text,/לנחיתה/);
      assert.equal(/סלע/.test(text),board.rocks.includes(target));
    }
    if(verdict.result==='missing') {
      const left=board.gems.length-last.picked.length;
      assert.ok(left>0);
      assert.match(text,left===1?/נשאר גביש/:new RegExp('נשארו '+left+' גבישים'));
    }
    if(verdict.result==='short') {
      const passed=verdict.frames.some(f=>f.x===board.goal.x && f.y===board.goal.y);
      assert.match(text,passed?/עבר בתחנה/:/מחוץ לתחנה/);
      seen.add(passed);
    }
    seen.add(verdict.result);
  }
  for(const kind of ['blocked','landing','missing','short','skipped','ignore','stalled',true,false]) assert.ok(seen.has(kind),String(kind));
});

test('requested hints lead from any program to a working one, a legal step at a time',()=>{
  for(const {board,code:first,times:count} of attempts()) {
    let code=first, times=count, steps=0;
    for(;;) {
      const [key,text,at]=hint(board,code,times,true);
      if(key==='run') break;
      assert.ok(++steps<=2*board.limit+2,first+' never reaches the station');
      if(key.startsWith('slot')) {
        const i=Number(key.slice(4));
        assert.ok(i<code.length);
        assert.match(text,new RegExp('פקודה '+(i+1)+' '));
        code=code.slice(0,i)+code.slice(i+1);
      } else if(key==='loop') times=times%3+1;
      else {
        assert.ok(board.moves.includes(key) && code.length<board.limit && at<=code.length);
        assert.equal(/לפני פקודה/.test(text),at<code.length);
        code=code.slice(0,at)+key+code.slice(at);
      }
    }
    assert.equal(execute(board,code,times).result,'ok',first);
  }
});

test('a hint repairs the wrong command in place and keeps the rest of the program',()=>{
  const board=missionAt(6,2); // FLFFLF
  assert.deepEqual(hint(board,'FLRFLF',1,true).slice(0,1),['slot2']);
  assert.deepEqual(hint(board,'FLFLF',1,true).filter((_,i)=>i!==1),['F',3]);
  // Watching an unchanged faulty program comes before any repair.
  const faulty=missionAt(4,1);
  assert.equal(hint(faulty,faulty.broken,1,false)[0],'run');
  assert.match(hint(faulty,faulty.broken,1,true)[0],/^slot/);
});
