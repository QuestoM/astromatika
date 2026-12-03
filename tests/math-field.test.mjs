import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const context = {window: {}};
runInNewContext(await readFile(new URL('../math-field.js', import.meta.url), 'utf8'), context);
const field = context.window.AstroMathField;

test('twelve math field missions have five reproducible, solvable challenges at both parameter limits', () => {
  for (const pick of [(min) => min, (_, max) => max]) {
    for (let level = 0; level < 3; level++) {
      for (let index = 0; index < 5; index++) {
        for (let world = 0; world < 4; world++) {
          const q = field.question(world, level, index, pick);
          assert.deepEqual(q, field.question(world, level, index, pick));
          assert.ok(Number.isSafeInteger(q.correct) && q.correct >= 0);
          assert.ok(q.prompt && q.hint && q.explanation);
          assert.ok(q.display || q.diagram || q.pairs);
        }
        const rover = field.question(3, level, index, pick);
        const {top, bottom} = rover.diagram;
        const scale = level === 2 ? pick(2, 4) : 1;
        for (let i = 0; i < top.length; i++) {
          const move = Number(top[i].replace('−','-').replace('?', rover.correct));
          assert.equal(bottom[i + 1] === '?' ? rover.correct : bottom[i + 1],
            (bottom[i] === '?' ? rover.correct : bottom[i]) + move * scale);
        }
        const q = field.question(2, level, index, pick);
        const trays = pick(5,9);
        const [first, second] = q.pairs;
        const rate = index === 3 ? (q.pairs[2][1] - first[1]) / (q.pairs[2][0] - first[0]) : second[1] - first[1];
        const expected = [first[1] + rate * (trays - 1), trays, rate * pick(2,4),
          first[0] + (second[1] - first[1]) / rate, rate];
        assert.equal(q.correct, expected[index]);
      }
    }
  }
});
