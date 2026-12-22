import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fiveGames} from '../five-curriculum.js';
import {makeFiveProblem, mapMove} from '../five-model.js';
import {fiveAlgebra, fiveSubstitution} from '../five-algebra.js';
import {stepGuide, stepCues} from '../five-step-guide.js';

const phases = ['equation','operation','value'];
const required = ['title','meaning','example','term','definition','voiceId'];

test('every lab gets one distinct main idea and three short, specific help cards', () => {
  const used = new Set();
  assert.equal(stepCues.length, 18);
  for (const {id,levels} of fiveGames) {
    for (const level of levels.keys()) {
      const p = makeFiveProblem(id, level, 8);
      const cards = phases.map(phase => stepGuide(p, phase));
      const cue = stepCues.find(line => line.id === cards[0].voiceId);
      assert.equal(cue.speaker, 'kepler');
      assert.match(cue.text, /[א-ת]/);
      assert.ok(!used.has(cue.id));
      used.add(cue.id);
      assert.equal(new Set(cards.map(card=>card.meaning)).size, 3);
      for (const card of cards) {
        assert.equal(card.voiceId, cue.id);
        for (const key of required) {
          assert.ok(card[key].trim());
          assert.ok(card[key].length <= 115, card[key]);
          assert.doesNotMatch(card[key], /undefined|NaN|[<>[\]]/);
        }
      }
      assert.equal(stepGuide(p,'intro'), null);
    }
  }
  assert.equal(used.size, stepCues.length);
});

test('every worked equality holds for the mini-example, never using the real solution as its unknown', () => {
  let equations = 0;
  for (const {id,levels} of fiveGames) {
    for (const level of levels.keys()) {
      for(let seed=0;seed<75;seed++) {
        const p = makeFiveProblem(id,level,seed);
        const {target} = fiveAlgebra(p);
        const mini = target === 2 ? 3 : 2;
        for (const phase of phases) {
          const card = stepGuide(p,phase);
          const {example} = card;
          assert.doesNotMatch(example,/undefined|NaN|[<>[\]]/);
          assert.equal(example.split('\u2066').length, example.split('\u2069').length);
          for(const [,formula] of example.matchAll(/\u2066([^\u2069]*=[^\u2069]*)\u2069/g)){
            const [left,...rest] = fiveSubstitution(formula,mini);
            assert.ok(rest.length > 0);
            for(const right of rest)
              assert.ok(Math.abs(left-right)<1e-9, id+'/'+level+'/'+phase+' '+formula);
            if(formula.includes('x')) {
              const [a,b] = fiveSubstitution(formula,target);
              // Some steps teach an identity (e.g. combining x + x).
              if (a === b) {
                const [u,v] = fiveSubstitution(formula,mini+7);
                assert.equal(u,v,formula);
              }
            }
            equations++;
          }
        }
      }
    }
  }
  assert.ok(equations > 2500);
});

test('balance keeps the same number of boxes as the first lab and defines each side', () => {
  for (const leftBoxes of [1,2,3]) {
    const p = makeFiveProblem('balance',0,5);
    p.g = {mass:8,leftBoxes,leftUnits:2,rightBoxes:0,rightUnits:8*leftBoxes+2};
    const [equation,operation,value] = phases.map(phase=>stepGuide(p,phase));
    const boxes = ['','קופסה אחת','שתי קופסאות','שלוש קופסאות'][leftBoxes];
    assert.ok(equation.example.includes(boxes));
    assert.ok(value.example.includes(boxes));
    assert.equal(operation.term, 'אגף');
    assert.match(operation.definition, /כל אגף מתאר כף אחת/);
    if (leftBoxes === 1) {
      assert.match(equation.example,/קופסה אחת ועוד משקולת/);
      assert.match(operation.example,/x = 2/);
      assert.doesNotMatch(value.example,/÷/);
    }
  }
});

test('cancelling boxes down to one does not suggest a further division', () => {
  for (const level of [1,2]) {
    const p = makeFiveProblem('balance',level,11);
    p.g = {mass:4,leftBoxes:3,leftUnits:2,rightBoxes:2,rightUnits:6};
    const {meaning,example} = stepGuide(p,'value');
    assert.match(meaning,/נשארה קופסה אחת/);
    assert.match(example,/קופסה אחת מאזנת/);
    assert.doesNotMatch(example,/÷/);
  }
});

test('graph guide names the actual axis and reverses the direction, including negative steps', () => {
  const cases = new Set();
  for(const level of [0,1]) for(let seed=0;seed<60;seed++) {
    const p = makeFiveProblem('graph',level,seed), i = seed%2;
    const negative = mapMove(p).step<0;
    cases.add(level+'/'+i+'/'+negative);
    const {example,term} = stepGuide(p,'equation');
    assert.equal(term,i?'רכיב Y':'רכיב X');
    assert.ok(example.includes(negative?'x − 1':'x + 1'));
    assert.match(stepGuide(p,'operation').example, negative?/x = \d+ \+ 1/:/x = \d+ − 1/);
  }
  assert.equal(cases.size,8);
});

test('the map equation describes a move that can be drawn on the map', () => {
  for(const level of [0,1]) for(let seed=0;seed<600;seed++) {
    const p = makeFiveProblem('graph',level,seed), {axis,step} = mapMove(p), algebra = fiveAlgebra(p);
    const from = p.g.end[axis], to = from+step;
    assert.ok(step && Math.abs(to)<=5,'The arrow stays inside the map');
    if(level===1) assert.equal(to,p.g.start[axis],'The second level walks back to the first station');
    assert.equal(algebra.target,from);
    const [left,right] = fiveSubstitution(algebra.equations[0],from);
    assert.deepEqual([left,right],[to,to]);
    assert.ok(algebra.variable.includes(axis?'המספר השני':'המספר הראשון'));
    assert.ok(algebra.variable.includes(axis?(step>0?'למעלה':'למטה'):(step>0?'ימינה':'שמאלה')));
  }
});
