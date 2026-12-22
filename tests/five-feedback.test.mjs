import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSettings, makeFiveProblem, readFive } from '../five-model.js';
import { fiveAlgebra, fiveSubstitution } from '../five-algebra.js';
import { fiveLabCue } from '../five-walkthrough.js';
import { choiceFeedback, modelFeedback, modelGoal, valueFeedback } from '../five-feedback.js';

const labs = ['linear','balance','graph','scale','chance','growth'];
const seeds = Array.from({length:150}, (_, i) => i * 7919 + i);
const isolated = /\u2066[^\u2069]*\u2069/g;
const plain = text => text.replace(/[\u2066-\u2069]/g,'');

function eachTask(check) {
  for (const id of labs) for (const level of [0,1,2]) for (const seed of seeds) {
    const problem = makeFiveProblem(id,level,seed);
    check(problem, fiveAlgebra(problem), id+' level '+(level+1)+' seed '+seed);
  }
}

// A sentence a girl can read: real words, no leftovers from a missing value,
// and no minus sign that the surrounding Hebrew could move to the wrong side.
function readable(text, where) {
  assert.match(text,/[א-ת]{2,}.*[א-ת]{2,}/,where);
  assert.doesNotMatch(text,/undefined|NaN|null|Infinity|\[object|\s{2,}|\s[.,?]/,where+': '+text);
  assert.doesNotMatch(text.replace(isolated,''),/[-−]\d/,where+' isolates negative numbers: '+text);
  assert.doesNotMatch(text,/(?:^|\s)1 (?:מטרים|קופסאות|יחידות|משבצות|שניות|כוכבים|עיגולים|אריחים)/,where+' counts one in the singular: '+text);
  assert.doesNotMatch(text,/טעית|נכשלת|שגוי|לא נכון/,where);
}

test('a model that does not fit is compared with its own target, and the solution is not given away', () => {
  eachTask((problem, algebra, where) => {
    const goal = modelGoal(problem);
    readable(goal+' ביעד הזה',where);
    const tries = problem.controls.flatMap(({key,min,max}) => [min,Math.round((min+max)/2),max].map(value => ({...problem.solution,[key]:value})));
    tries.push(Object.fromEntries(problem.controls.map(item => [item.key,item.value])));
    for (const settings of tries) {
      const state = readFive(problem,cleanSettings(problem,settings));
      if (state.correct) continue;
      const text = modelFeedback(problem,state);
      readable(text,where);
      assert.ok(!plain(text).includes(algebra.equations[0]),where+' keeps the next step a question');
      assert.doesNotMatch(text,/התשובה (?:היא|הנכונה)|הפתרון הוא/,where);
    }
  });
});

test('the target beside the reading says what the question asks for', () => {
  const says = (id,level,seed) => plain(modelGoal(makeFiveProblem(id,level,seed)));
  const target = p => readFive(p,p.solution).result;
  for (const seed of seeds.slice(0,40)) {
    const price = makeFiveProblem('linear',0,seed);
    assert.equal(says('linear',0,seed),target(price).value+' ₪');
    assert.ok(price.prompt.includes(String(target(price).value)));
    const place = makeFiveProblem('graph',0,seed);
    assert.equal(says('graph',0,seed),'('+place.solution.x+', '+place.solution.y+')');
    const floor = makeFiveProblem('growth',2,seed);
    assert.equal(says('growth',2,seed),target(floor).total+' אריחים');
  }
  assert.equal(modelGoal(makeFiveProblem('linear',0,3,true)),'','free play has no target');
});

test('every wrong equation and step gets its own reason, without naming the right one', () => {
  eachTask((problem, algebra, where) => {
    for (const phase of ['equation','operation']) {
      const options = phase === 'equation' ? algebra.equations : algebra.actions;
      const reasons = [1,2].map(index => choiceFeedback(problem,algebra,phase,index));
      assert.notEqual(reasons[0],reasons[1],where+' '+phase);
      for (const [i,text] of reasons.entries()) {
        readable(text,where+' '+phase+' '+(i+1));
        assert.ok(text.length>=25 && text.length<=170,where+' stays short enough to read on a phone: '+text);
        assert.ok(!plain(text).includes(options[0]),where+' '+phase+' does not point at the right answer');
        assert.notEqual(plain(text),fiveLabCue(problem,phase),where+' answers this choice and not every choice');
      }
    }
  });
});

test('a reason describes the equation she really chose', () => {
  eachTask((problem, algebra, where) => {
    for (const index of [1,2]) {
      const chosen = algebra.equations[index], text = plain(choiceFeedback(problem,algebra,'equation',index));
      if (/מחסיר/.test(text)) assert.match(chosen,/−/,where+': '+chosen+' | '+text);
      if (/מחבר/.test(text)) assert.match(chosen,/\+/,where+': '+chosen+' | '+text);
    }
    if (problem.id==='graph' && problem.level===2) {
      // Subtracting a negative address looks like adding, so the slip is named by its sign.
      const address = problem.g.far[problem.seed%2], text = plain(choiceFeedback(problem,algebra,'equation',2));
      if (address) assert.match(text,new RegExp('הסימן של המספר מתחנה ב׳ התהפך.* '+String(address).replace('-','−')+'\\.$'),where+': '+text);
    }
  });
});

test('a number that does not fit is shown inside the equation from the question', () => {
  eachTask((problem, algebra, where) => {
    const {target} = algebra;
    for (const number of [target+1,target-1,-target,0,target*2+3]) {
      if (number===target) continue;
      const text = valueFeedback(problem,algebra,number);
      readable(text,where);
      const [left,right] = fiveSubstitution(algebra.equations[0],number);
      if (left===right) {
        assert.match(text,/חיובי/,where+' explains why the second root is not an answer');
        continue;
      }
      const shown = plain(text).match(/^בהצבה התקבל (\S+) באגף השמאלי ו־(\S+) בימני\. /);
      assert.ok(shown,where+': '+text);
      const read = value => { const [a,b=1] = value.replace('−','-').split('/').map(Number); return a/b; };
      assert.ok(Math.abs(read(shown[1])-left)<1e-9 && Math.abs(read(shown[2])-right)<1e-9,where+' shows the two real sides: '+text);
      assert.doesNotMatch(plain(text),/x = |איקס הוא|התשובה/,where);
    }
  });
});

test('familiar slips are recognised by name', () => {
  const value = (id,level,seed,number) => {
    const problem = makeFiveProblem(id,level,seed), algebra = fiveAlgebra(problem);
    return plain(valueFeedback(problem,algebra,number(problem,algebra)));
  };
  for (const seed of seeds.slice(0,60)) {
    const bag = makeFiveProblem('chance',0,seed);
    if (bag.g.n!==2*bag.g.target)
      assert.match(value('chance',0,seed,(p,a)=>p.g.n-a.target),/זה מספר העיגולים/);
    const tiles = makeFiveProblem('growth',0,seed);
    if (tiles.g.n>1) assert.match(value('growth',0,seed,(p,a)=>a.target-1),/זה מספר המעברים/);
  }
});

test('tasks add to both sides, subtract from both sides, and count one thing in the singular', () => {
  eachTask((problem, algebra, where) => {
    for (const action of algebra.actions) {
      assert.doesNotMatch(action,/להוסיף .*משני האגפים/,where);
      assert.doesNotMatch(action,/להחסיר .*לשני האגפים/,where);
    }
    const solved = readFive(problem,problem.solution).explanation;
    for (const text of [algebra.variable,problem.prompt,solved]) {
      assert.doesNotMatch(text,/(?:^|\s)1 (?:אריחים|מעברים|כוכבים|עיגולים)/,where+': '+text);
      assert.doesNotMatch(text,/נועות/,where);
    }
    if (problem.id==='growth'&&problem.level===0&&problem.g.start===1) assert.match(algebra.variable,/היה אריח אחד\./);
  });
});
