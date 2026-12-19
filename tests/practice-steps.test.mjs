import assert from 'node:assert/strict';
import test from 'node:test';
import {skills,spokenMath} from '../practice-content.js';
import {smallExample} from '../practice-steps.js';

test('every workshop puzzle has a visual worked example with a different result',()=>{
  assert.equal(skills.length,36);
  for(const s of skills){
    const a=smallExample(s.id);
    const b=smallExample(s.id,a.answer);
    assert.notEqual(a.answer,b.answer,s.id);
    for(const demo of [a,b]){
      assert.equal(demo.steps.length,3);
      assert.equal(new Set(demo.steps.map(step=>step.art)).size,3,s.id);
      for(const [i,step] of demo.steps.entries()){
        assert.ok(step.body && step.equation && spokenMath(step.body+' '+step.equation),s.id);
        assert.doesNotMatch(step.art+step.body+step.equation,/undefined|NaN|Infinity/);
        assert.equal(Boolean(step.action),i<2,s.id);
      }
    }
    for(let context=0;context<6;context++)for(let variant=0;variant<12;variant++){
      const q=s.make(context,variant);
      const demo=smallExample(s.id,q.answer);
      assert.notEqual(demo.answer,q.answer,s.id);
      assert.ok(demo.steps.every(step=>step.equation!==q.equation),s.id);
    }
  }
});

test('a hidden quantity is introduced, both sides change together and only then the box opens',()=>{
  const {steps}=smallExample('a-balance',2);
  assert.equal(steps[0].equation,'? + 1 = 4');
  assert.match(steps[1].body,/איקס/);
  assert.equal(steps[1].equation,'x + 1 − 1 = 4 − 1');
  assert.match(steps[1].body,/מכל צד/);
  assert.equal(steps[2].equation,'x = 3');
});
