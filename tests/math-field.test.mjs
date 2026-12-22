import test from 'node:test';
import assert from 'node:assert/strict';
import {mathField as field} from '../math-field.js';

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

test('the hint for working backwards on the control panel names the operations that the task holds', () => {
  const adding = 'התחילי מהתוצאה ועברי לאחור. בטלי כל כפל בחילוק וכל חיבור בחיסור.';
  const subtracting = 'התחילי מהתוצאה ועברי לאחור. בטלי כל כפל בחילוק וכל חיסור בחיבור.';
  for (const pick of [(min) => min, (_, max) => max, (min, max) => Math.round((min + max) / 2)])
    for (let level = 0; level < 3; level++)
      for (const index of [2, 4]) {
        const q = field.question(1, level, index, pick);
        assert.match(q.display, /^\? → /, 'the first reading is the one to find');
        const signs = [...q.display.matchAll(/\(([+−×])\d+\)/g)].map(([, sign]) => sign);
        assert.ok(signs.length);
        if (level === 2) {
          assert.ok(signs.includes('−') && !signs.includes('+'), q.display);
          assert.equal(q.hint, subtracting);
        } else {
          assert.ok(signs.includes('+') && !signs.includes('−'), q.display);
          assert.equal(q.hint, adding);
        }
        // Walking back with the inverse of every button gives the answer.
        const end = Number(q.display.split(' → ').at(-1));
        const start = signs.reduceRight((value, sign, at) => {
          const n = Number([...q.display.matchAll(/\([+−×](\d+)\)/g)][at][1]);
          return sign === '×' ? value / n : sign === '+' ? value - n : value + n;
        }, end);
        assert.equal(start, q.correct, q.display);
      }
});
