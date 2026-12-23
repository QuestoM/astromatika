import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fiveGames } from '../five-curriculum.js';
import { makeFiveProblem, cleanSettings, initialSettings, readFive, sampleBag, seedsForFlight, problemSignature, firstBalanceSeeds } from '../five-model.js';

test('first-time balances progress from one to three boxes with distinct answers even after a repeated random seed',()=>{
  for(const seed of [0,1,2,476,4294967295,...Array.from({length:180},(_,i)=>i*613)]){
    const tasks=firstBalanceSeeds(()=>seed).map(value=>makeFiveProblem('balance',0,value));
    assert.deepEqual(tasks.map(p=>p.g.leftBoxes),[1,2,3]);
    assert.equal(new Set(tasks.map(problemSignature)).size,3);
    assert.ok(tasks[0].g.rightUnits<=8);
  }
});
import { fiveAlgebra, fiveSubstitution, orderedFiveChoices } from '../five-algebra.js';

function evaluateExpression(expr,x) {
  // Only trusted expressions produced by our numerical model are accepted.
  let s=expr.trim().replaceAll('−','-').replaceAll('·','*').replaceAll('×','*').replaceAll('÷','/').replaceAll('x²','(x*x)').replace(/(\d)x/g,'$1*x');
  s=s.replaceAll(')²',')**2');
  if (!/^[0-9 x+*/().-]+$/.test(s)) throw Error('Unexpected mathematical expression: '+expr);
  return Function('x','return ('+s+')')(x);
}
function satisfies(expr,x) {
  const [left,right]=expr.split('=');
  return Math.abs(evaluateExpression(left,x)-evaluateExpression(right,x))<1e-9;
}
for(const game of fiveGames){
  for(let level=0;level<3;level++)test(game.id+' level '+(level+1)+' produces solvable, varied scenes and true algebraic transformations',()=>{
    const goals=new Set(), briefs=new Set();
    for(let seed=0;seed<400;seed++){
      const p=makeFiveProblem(game.id,level,seed), a=fiveAlgebra(p), solved=readFive(p,p.solution);
      assert.ok(solved.correct);assert.ok(!readFive(p,initialSettings(p)).correct, 'start should need interaction: '+seed);
      for(const c of p.controls){
        assert.ok(c.min<=p.solution[c.key]&&p.solution[c.key]<=c.max);
        assert.equal(cleanSettings(p,{[c.key]:c.max+100})[c.key],c.max);
        assert.equal(cleanSettings(p,{[c.key]:NaN})[c.key],c.value);
      }
      assert.equal(new Set(a.equations).size,3);assert.equal(new Set(a.actions).size,3);
      assert.ok(satisfies(a.equations[0],a.target),JSON.stringify(a));
      for(const trial of [a.target,0,-9]) {
        const sides=a.equations[0].split('=').map(side=>evaluateExpression(side,trial));
        assert.deepEqual(fiveSubstitution(a.equations[0],trial),sides);
      }
      for(const distractor of a.equations.slice(1)) assert.ok(!satisfies(distractor,a.target),JSON.stringify({seed,equation:distractor,target:a.target}));
      for(const eq of a.reduced.split('⇒'))assert.ok(satisfies(eq,a.target),eq+' for '+a.target);
      assert.ok(orderedFiveChoices(a.equations,seed).filter(c=>c.correct).length===1);
      goals.add(problemSignature(p));briefs.add(p.prompt+'/'+a.variable+'/'+a.equations[0]);
    }
    assert.ok(goals.size>=3,'enough distinct goals');
    assert.ok(briefs.size>=10,'varied contexts or equations for repeated flights');
    const seeds=seedsForFlight(game.id,level,()=>7);
    assert.equal(new Set(seeds.map(s=>problemSignature(makeFiveProblem(game.id,level,s)))).size,3);
  });
}
test('a flight opens with its lightest task, whatever order the numbers were drawn in',()=>{
  // A negative address counts for more than a positive one of the same size.
  const size=p=>Object.values(p.solution).reduce((sum,n)=>sum+Math.abs(n)+(n<0?3:0),0);
  let lighter=0;
  for(const game of fiveGames)for(let level=0;level<3;level++)for(let start=0;start<60;start++){
    const drawn=[],source=[start*7919+3,start*104729+11,start*1299709+29,start*15485863+31,start*32452843+37,start*49979687+41];
    const seeds=seedsForFlight(game.id,level,()=>{const n=source[drawn.length%source.length];drawn.push(n);return n;});
    const tasks=seeds.map(seed=>makeFiveProblem(game.id,level,seed));
    const order=tasks.map(size);
    assert.deepEqual(order,[...order].sort((a,b)=>a-b),game.id+' '+level+': '+order);
    if(order[0]<order[2])lighter++;
    // The same three numbers in another order make the same flight.
    const again=[...seeds].reverse();let i=0;
    assert.deepEqual(seedsForFlight(game.id,level,()=>again[i]-i++).map(seed=>size(makeFiveProblem(game.id,level,seed))),order);
  }
  assert.ok(lighter>900,'most flights really climb: '+lighter);
});
test('the three equations of a flight ask for three different numbers and never repeat a check',()=>{
  let state=20261;const draw=()=>{state=Math.imul(state^state>>>15,2246822519)+1013904223>>>0;return state;};
  for(const game of fiveGames)for(let level=0;level<3;level++)for(let flight=0;flight<200;flight++){
    const tasks=seedsForFlight(game.id,level,draw).map(seed=>fiveAlgebra(makeFiveProblem(game.id,level,seed)));
    assert.equal(new Set(tasks.map(task=>task.target)).size,3,game.id+' '+level);
    assert.equal(new Set(tasks.map(task=>task.verify)).size,3,game.id+' '+level);
  }
});
test('a side of length x is written without brackets, and a longer one keeps them',()=>{
  const forms={};
  for(let seed=0;seed<400;seed++){
    const p=makeFiveProblem('growth',1,seed),{equations}=fiveAlgebra(p);
    forms[p.g.offset]=equations.map(equation=>equation.replace(/= \d+$/,'='));
  }
  assert.deepEqual(forms[0],['x + (x − 1) =','2·x =','x² =']);
  assert.deepEqual(forms[2],['(x + 2) + (x + 2 − 1) =','2·(x + 2) =','(x + 2)² =']);
});
test('head-start pursuit includes the canonical equation and equal positions',()=>{
  const p=Array.from({length:2400},(_,s)=>makeFiveProblem('linear',1,s)).find(item=>
    item.g.rate===4&&item.g.otherRate===2&&item.g.otherBase===6);
  assert.ok(p);assert.equal(p.solution.dist,3);
  assert.equal(readFive(p,{dist:3}).result.value,12);
  assert.equal(readFive(p,{dist:3}).result.other,12);
  assert.ok(readFive(p,{dist:2}).result.value<readFive(p,{dist:2}).result.other);
  assert.ok(readFive(p,{dist:4}).result.value>readFive(p,{dist:4}).result.other);
});
test('experimental sample distinguishes theoretical probability and empty bags',()=>{
  const p=makeFiveProblem('chance',1,5);
  assert.equal(sampleBag(p,{star:0,dot:0},4,()=>0),null);
  assert.deepEqual(sampleBag(p,{star:2,dot:2},4,()=>0),{wins:4,draws:4});
  assert.deepEqual(sampleBag(p,{star:2,dot:2},4,()=>.99),{wins:0,draws:4});
  const d=makeFiveProblem('chance',2,15);
  let i=0;
  assert.equal(sampleBag(d,d.solution,3,()=>i++%2?0:.99).wins,0);
  assert.equal(i,6,'each draw is a pair of independent trials');
});
test('free instruments explore real controls without awarding assessed success',()=>{
  for(const game of fiveGames) {
    const p=makeFiveProblem(game.id,0,103,true), init=initialSettings(p);
    assert.equal(readFive(p,p.solution).correct,false);
    const c=p.controls[0], changed={...init,[c.key]:init[c.key]===c.max?c.min:c.max};
    assert.notEqual(readFive(p,init).reading,readFive(p,changed).reading);
  }
});
