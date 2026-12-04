import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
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
