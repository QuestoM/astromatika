import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {academyStars} from '../academy-stars.js';
import {tracks} from '../catalog.js';
import {mergeProgressKey} from '../progress-merge.js';

const file = async name => readFile(new URL('../'+name,import.meta.url),'utf8');
const html = await file('math.html');
const ctx = {window:{}};
runInNewContext(html.slice(html.indexOf('  var math ='),html.indexOf('  // work/offline-src/play.js')),ctx);
runInNewContext(await file('math-deep.js'),ctx);
const deep = ctx.window.AstroDeepMath;

// Check proposed answers against the visible statement, independently of
// the generator's saved answer. A distractor must never pass the same test.
const numbers = expr => expr.match(/\d+/g).map(Number);
const differences = list => list.slice(1).map((value,i) => value-list[i]);
const constant = list => new Set(list).size === 1;
function signals(q,field,level,value) {
  const list = numbers(q.display.replace('?',value));
  if (!field && level===3) return constant(differences(differences(list)));
  if (!field && level===4) {
    const place = list.pop();
    return constant(differences(list)) && list[0]+(place-1)*(list[1]-list[0])===value;
  }
  if (!field) return list.slice(2).every((v,i)=>v===list[i]+list[i+1]);
  if (level===3) return list.every(n=>n>=1 && n<=12) && constant(differences(list).map(n=>(n+12)%12));
  if (level===4) return constant([list[0]+list[1],list[2]+list[3],list[4]+list[5]]);
  const jumps = differences(list);
  return jumps.slice(3).every((n,i)=>n===jumps[i]);
}

function operation(x,symbol,y) {
  if (symbol==='×') return x*y;
  if (symbol==='÷') return x/y;
  if (symbol==='−' || symbol==='◆') return x-y;
  assert.ok(symbol==='+' || symbol==='★');
  return x+y;
}
function buttons(q,field,level,value) {
  let equation = q.display.replace('?',value);
  const n = numbers(equation);
  if (!field && level===3) return n[0]*n[1]+n[2]===n[3];
  if (!field && level===4) {
    for (let j=0;j<3;j++) equation = equation.replace(/\((\d+) ([◆★]) (\d+)\)/,(_,a,op,b)=>String(operation(+a,op,+b)));
    const [,a,op,b,c] = equation.match(/^(\d+) ([◆★]) (\d+) = (\d+)$/);
    return operation(+a,op,+b)===+c;
  }
  if (!field) {
    const sides = equation.split(' = ').map(side=>{
      const [,factor,offset]=side.match(/^(\d*)x(?: \+ (\d+))?$/);
      return +(factor||1)*value + +(offset||0);
    });
    return constant(sides);
  }
  if (level===5) return n[0]+Number(String(n[0]).split('').reverse().join(''))===value;
  const [first,...commands] = equation.split(' → ');
  let current=Number(first);
  for (const command of commands) {
    if (/^\d+$/.test(command)) {
      if (current!==Number(command)) return false;
    } else {
      for (const [,symbol,b] of command.matchAll(/([×÷+−])\s*(\d+)/g)) current=operation(current,symbol,+b);
    }
  }
  return true;
}

function machines(q,field,level,value) {
  if (field) {
    const [total,size,group] = numbers(q.display);
    if (level===3) return Math.ceil(total/size)===value;
    if (level===4) return total%size===value;
    return total*size+Math.floor(total/group)===value;
  }
  const pairs = q.pairs.map(row=>row.map(n=>n==='?'?value:n));
  if (level===4) return constant(pairs.map(([x,y])=>y-x*x));
  const [[x,y],[a,b]] = pairs;
  if (x===a) return false;
  const rate = (b-y)/(a-x);
  if (level===3 && rate>=0) return false;
  if (level===5 && (rate<=0 || pairs[2][1]!==pairs[3][0])) return false;
  return constant(pairs.map(([u,v])=>v-rate*u));
}

function paths(q,field,level,value) {
  const fill = entry=>entry==='?'?value:Number(String(entry).replace('−','-'));
  const stops=q.diagram.bottom.map(fill), arrows=q.diagram.top.map(fill);
  const legs=differences(stops);
  if (field && level===3) return stops.every(n=>n>=0 && n<10) && legs.every((n,i)=>(n-arrows[i])%10===0);
  if (field) return legs.reduce((sum,n)=>sum+Math.abs(n),0)*(level===4?1:2)===value;
  if (level===3) return legs.every((n,i)=>n===arrows[i]*(i%2?-1:1));
  if (level===4) return arrows.every((n,i)=>stops[i]*2+n===stops[i+1]);
  return arrows.every((n,i)=>stops[i]+n===2*stops[i+1]);
}

for (const [world,verify] of [signals,buttons,machines,paths].entries()) {
  test(verify.name+' has seeded, unambiguous puzzles on both advanced routes',()=>{
    for (const field of [false,true]) for (let level=3;level<6;level++) {
      const lesson=deep.lesson(world,field,level);
      assert.ok(lesson.example && lesson.solution && lesson.hint && lesson.retry);
      for (let i=0;i<5;i++) {
        const samples = new Set();
        for (let seed=0;seed<64;seed++) {
          const q = ctx.getQuestion(world,level,i,seed,field);
          const label = [world,field,level,i,seed].join('/');
          assert.equal(new Set(q.options).size,4,label);
          assert.ok(q.options.every(n=>/^\d+$/.test(n)),label);
          const matches = q.options.filter(n=>verify(q,field,level,Number(n)));
          assert.deepEqual([...matches],[q.options[q.answer]],label);
          assert.equal(q.prompt,lesson.prompt);
          assert.equal(q.hint,lesson.hint);
          assert.ok(q.explanation && !/NaN|undefined/.test(q.explanation));
          samples.add(JSON.stringify(q.display ?? q.pairs ?? q.diagram));
        }
        assert.ok(samples.size>=4,'seeds should vary a replay');
      }
    }
  });
}
test('the journal, stars and synced receipts credit each stage once across devices',()=>{
  const receipts=Array.from({length:48},(_,i)=>({
    score:50,mode:'practice',levelKey:Math.floor(i/12)+'-'+(i%6)+(i%12>=6?'-field':'')
  }));
  const pack=(start,end)=>({awards:Object.fromEntries(receipts.slice(start,end).map((r,i)=>['receipt-'+(start+i),r]))});
  const merged=mergeProgressKey(tracks.math.storage,{},pack(0,28),pack(20,48));
  assert.equal(merged.missions,48);
  assert.equal(merged.xp,2400);
  assert.equal(tracks.math.summary(merged).done,48);
  assert.equal(tracks.math.total,48);
  const math=academyStars(key=>key===tracks.math.storage ? merged : null).areas.find(a=>a.id==='progress');
  assert.equal(math.stars,1+48*3);
  assert.equal(math.goal,false);
  assert.throws(()=>ctx.getQuestion(0,6,0,10,false),/Invalid puzzle location/);
});

test('extra practice changes the visible puzzles in all 48 routes even with a repeated random seed', async () => {
  runInNewContext(await file('math-field.js'),ctx);
  for (const field of [true, false]) for (let world = 0; world < 4; world++) for (let level = 0; level < 6; level++) {
    let seed = 2147483646;
    for (let n = 0; n < 8; n++) {
      const next = ctx.replaySeed(world, level, field, seed, seed);
      assert.ok(Number.isInteger(next) && next >= 0 && next < 2147483647);
      for (let i = 0; i < 5; i++) {
        const visible = s => {
          const q = ctx.getQuestion(world, level, i, s, field);
          return [q.prompt, q.display, q.diagram, q.pairs];
        };
        assert.notDeepEqual(visible(next), visible(seed), [field, world, level, i, n].join('/'));
      }
      seed = next;
    }
  }
});
