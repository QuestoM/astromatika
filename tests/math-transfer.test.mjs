import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { algebraHint } from '../five-story-hints.js';
import { storyInstrument, substituteSides } from '../five-story-models.js';
import { fiveGames } from '../five-curriculum.js';
import { transferProblems, readEquation, mathTransferLines } from '../math-transfer-lines.js';

function balanced(equation, value) {
  // This test evaluates only our fixed numeric expressions after checking the entire alphabet.
  const numeric = equation.replaceAll('x', '(' + value + ')').replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/');
  assert.match(numeric, /^[\d\s()+*/-]+=[\d\s()+*/-]+$/);
  const [left,right] = numeric.split('=').map(side => runInNewContext(side, Object.create(null)));
  return Math.abs(left - right) < 1e-9;
}

test('every math workshop tier has two distinct stories with exactly one equation satisfied by the real answer', () => {
  assert.equal(new Set(transferProblems.map(p => p.title)).size, transferProblems.length);
  assert.equal(new Set(transferProblems.map(p => p.id)).size, transferProblems.length);
  for (const game of fiveGames) for (const level of game.levels.keys()) {
    const items=transferProblems.filter(p=>p.game===game.id && p.level===level);
    assert.deepEqual(items.map(p=>p.index),[0,1]);
    for (const item of items) {
      assert.deepEqual(item.options.filter(eq=>balanced(eq,item.answer)), [item.model], item.title);
      assert.equal(item.options[item.correct], item.model);
      const story = mathTransferLines.find(line=>line.id===item.id+'-story');
      assert.ok(story.text.endsWith(item.question));
      assert.doesNotMatch(story.text,/[x=]|איקס/);
      assert.ok(item.unknown.length > 6);
      for (const option of item.options) assert.match(readEquation(option),/איקס/);
    }
  }
});

test('every transfer lab can represent the story and every numeric hint evaluates its exact equation', () => {
  for (const story of transferProblems) {
    const lab = storyInstrument(story);
    const [explanation, step]=algebraHint(story);
    assert.ok(explanation.split(' ').length>=8);
    if(step.includes('=')) assert.ok(balanced(step,story.answer),story.title);
    assert.ok(lab, story.title);
    for (const n of [lab.initial, lab.target]) {
      assert.ok(n >= lab.min && n <= lab.max && (n-lab.min) % lab.step === 0, story.title);
    }
    for (let n=lab.min; n<=lab.max; n+=lab.step) {
      const scene=lab.scene(n);
      for (const r of scene.readings) assert.ok(r.label && (typeof r.value==='string' || Number.isFinite(r.value)), story.title);
      if(scene.kind==='axis') assert.ok(scene.pins.every(v=>v>=scene.extent[0] && v<=scene.extent[1]), story.title);
      if(scene.kind==='chance') assert.ok(scene.percent>=0 && scene.percent<=100, story.title);
    }
    const scene=lab.scene(lab.target);
    if(['balance','linear'].includes(story.game)) assert.equal(scene.readings[0].value,scene.readings[1].value,story.title);
    if(scene.kind==='chance') assert.ok(Math.abs(scene.percent/100-scene.favourable/(scene.rows*scene.cols))<1e-9);
    if(story.game==='graph' || story.game==='scale' || story.game==='growth') {
      const values=scene.readings.map(r=>r.value);
      assert.ok([lab.target, ...values, values[0]+values[1]].includes(story.answer),story.title);
    }
    for(const n of [story.answer,story.answer-1,-7,0]) {
      const [left,right]=substituteSides(story.model,n);
      assert.equal(Math.abs(left-right)<1e-9,balanced(story.model,n),story.title);
    }
  }
});
