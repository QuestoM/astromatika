import assert from 'node:assert/strict';
import test from 'node:test';
import { quantBank, quantGuides } from '../bank-quant.js';

// The oracle sees only what a learner is given. It imports no generation helpers,
// seeds or intermediate answers. For inverse problems, put the proposed answer
// back into the original story and see if all the givens still hold.
function visibleNumbers(text) {
  return [...text.matchAll(/\d+(?::\d{2})?/g)].map(([token]) => {
    if (!token.includes(':')) return Number(token);
    const [h, m] = token.split(':').map(Number);
    assert.ok(h < 24 && m < 60, token);
    return h * 60 + m;
  });
}

function smallestLoadCount(count, capacity, proposed) {
  return (proposed - 1) * capacity < count && proposed * capacity >= count;
}

const consistent = {
  survey: [
    ([a, b, c], x) => b + x === c,
    ([a, b, c], x) => c + x === a + b,
    ([a, b, c], x) => c - x === b + x,
  ],
  inventory: [
    ([packs, size, given], x) => x + given === packs * size,
    ([initial, packs, size, given, returned], x) => x + given - returned === initial + packs * size,
    ([initial, size, given, left], x) => initial + x * size - given === left,
  ],
  mixture: [
    ([vol, num, den], x) => (vol - x) * den === vol * num,
    ([n, vol, num, den], x) => x * den === n * vol * num,
    ([vol, a, b, c, d], x) => vol * a * d === (vol + x) * c * b,
  ],
  shares: [
    ([total, a, b], x) => x * (a + b) === total * a,
    ([total, reserve, a, b], x) => x * (a + b) === (total - reserve) * (b - a),
    ([a, b, c, gap], x) => x * (b - a) === gap * c,
  ],
  remainder: [
    ([initial, used, a, b], x) => x * b === (initial - used) * a,
    ([initial, a, b, c, d], x) => x * b * d === initial * (b - a) * (d - c),
    ([a, b, c, d, left], x) => x * (b - a) * (d - c) === left * b * d,
  ],
  packing: [
    ([n, capacity], x) => smallestLoadCount(n, capacity, x),
    ([a, b, capacity], x) => {
      // Try every way to allocate the boxes between the two sorts.
      const fits = (n) =>
        Array.from({ length: n + 1 }, (_, k) => k).some(
          (k) => k * capacity >= a && (n - k) * capacity >= b,
        );
      return fits(x) && !fits(x - 1);
    },
    ([total, big, largeCapacity, smallCapacity], x) =>
      smallestLoadCount(total - big * largeCapacity, smallCapacity, x),
  ],
  timeline: [
    ([start, end, pause], x) => start + x + pause === end,
    ([start, first, pause, last], x) => x - start === first + pause + last,
    ([end, first, pause, last], x) => x + first + pause + last === end,
  ],
  rectangle: [
    ([l, w, gate], x) => x + gate === l + w + l + w,
    ([l, w, a, b], x) => x + a * b === l * w,
    ([perimeter, extra], x) =>
      Array.from({ length: perimeter }, (_, w) => w + 1).some((w) => {
        const l = w + extra;
        return 2 * w + 2 * l === perimeter && w * l === x;
      }),
  ],
  rates: [
    ([completed, interval, time], x) => x * interval === completed * time,
    ([interval, a, b, time], x) => x * interval === a * time + b * time,
    ([order, first, head, second], x) => first * (head + x) + second * x === order,
  ],
  shopping: [
    ([n, price, ship, budget], x) => x + n * price + ship === budget,
    ([n, unit, perPack, price, ship], x) => x + (n / perPack) * price + ship === n * unit,
    ([price, pct, coupon, ship], x) => (x + coupon - ship) * 100 === price * (100 - pct),
  ],
  average: [
    ([high, low], x) => high - x === low + x,
    ([count, mean, a, b, c], x) => (x + a + b + c) / count === mean,
    ([count, before, added, after], x) => (count * before - x + added) / count === after,
  ],
  motion: [
    ([a, b, t], x) => x - a * t === b * t,
    ([distance, a, b], x) => a * x + b * x === distance,
    ([distance, a, lead, b], x) => x / a - lead >= 0 && x / a - lead === (distance - x) / b,
  ],
  combinations: [
    ([a, b], x) => x === a * b,
    ([a, b, blocked], x) => x === (a - 1) * b + (b - blocked),
    ([colors, marks], x) => {
      let valid = 0;
      for (let i = 0; i < colors; i++) for (let j = i + 1; j < colors; j++) valid += marks;
      return valid === x;
    },
  ],
};

test('every numerical answer uniquely satisfies the quantities visible in the Hebrew problem', () => {
  for (const item of quantBank) {
    const givens = visibleNumbers(item.context + ' ' + item.prompt);
    const matches = item.choices
      .map((choice, i) => {
        const values = visibleNumbers(choice);
        assert.equal(values.length, 1, item.id + ' ' + choice);
        assert.ok(values[0] >= 0, item.id);
        return consistent[item.family][item.level - 1](givens, values[0]) ? i : null;
      })
      .filter((i) => i !== null);
    assert.deepEqual(matches, [item.answer], item.id + ' ' + item.context + ' ' + item.prompt);
    if (item.family === 'timeline' && item.level > 1)
      assert.ok(
        item.choices.every((c) => /^\d\d:\d\d$/.test(c)),
        item.id,
      );
    else
      assert.ok(
        item.choices.every((c) => /^\d+ [\u0590-\u05ff]/.test(c)),
        item.id,
      );
  }
});

test('story settings, levels and numerical revisions have separate identifiers', () => {
  const redacted = (item) => (item.context + ' ' + item.prompt).replace(/\d+/g, '#');
  assert.equal(quantBank.length, 468);
  assert.equal(new Set(quantBank.map((item) => item.id)).size, 468);
  assert.equal(new Set(quantBank.map((item) => item.context + ' ' + item.prompt)).size, 468);
  assert.equal(new Set(quantBank.map(redacted)).size, 117);
  assert.equal(new Set(quantBank.map((item) => item.scene)).size, 117);
  const familyNames = Object.keys(consistent).sort();
  assert.deepEqual([...new Set(quantBank.map((item) => item.family))].sort(), familyNames);
  assert.deepEqual(Object.keys(quantGuides).sort(), familyNames);
  for (const family of familyNames)
    for (const level of [1, 2, 3]) {
      const items = quantBank.filter((item) => item.family === family && item.level === level);
      assert.equal(items.length, 12, family);
      assert.deepEqual(
        [0, 1, 2, 3].map((i) => items.filter((item) => item.answer === i).length),
        [3, 3, 3, 3],
      );
      for (const scene of new Set(items.map((i) => i.scene))) {
        const relatives = items.filter((i) => i.scene === scene);
        assert.equal(relatives.length, 4, scene);
        assert.equal(new Set(relatives.map(redacted)).size, 1, scene);
        assert.ok(new Set(relatives.map((i) => i.choices[i.answer])).size >= 3, scene);
      }
    }
});

test('all items and original worked examples have complete plain-text player-facing material', () => {
  for (const item of quantBank) {
    assert.match(item.id, /^quant-[a-z]+-[1-3]-\d\d$/);
    assert.ok(item.prompt.endsWith('?'), item.id);
    assert.equal(item.choices.length, 4, item.id);
    assert.equal(new Set(item.choices).size, 4, item.id);
    for (const key of ['prompt', 'context', 'hint', 'explanation']) {
      const text = item[key];
      assert.match(text, /[א-ת]/, item.id + ' ' + key);
      assert.doesNotMatch(text, /<[^>]+>|NaN|undefined|Infinity|\$\{/, item.id + ' ' + key);
      assert.equal(
        (text.match(/\u2066/g) || []).length,
        (text.match(/\u2069/g) || []).length,
        item.id + ' ' + key,
      );
    }
    assert.ok(item.context.length <= 200 && item.prompt.length <= 72, item.id);
    assert.ok(
      item.choices.every((c) => c.length <= 20),
      item.id,
    );
  }
  for (const [family, guide] of Object.entries(quantGuides)) {
    for (const field of ['title', 'example', 'explanation']) assert.match(guide[field], /[א-ת]/, family);
    assert.ok(!quantBank.some((i) => i.context + ' ' + i.prompt === guide.example), family);
  }
});

test('visual scaffolds depict the givens, with the correct whole and unaltered time bounds', () => {
  let strips = 0,
    timelines = 0;
  for (const item of quantBank) {
    const v = item.visual;
    if (!v) continue;
    assert.match(v.label || v.intro, /[א-ת]/, item.id);
    const numbers = visibleNumbers(item.context);
    if (v.type === 'bars') {
      assert.equal(item.family, 'survey');
      assert.deepEqual(v.entries.map(([, count]) => count), numbers);
      assert.equal(new Set(v.entries.map(([name]) => name)).size, 3);
      continue;
    }
    if (v.type === 'timeline') {
      timelines++;
      assert.equal(item.family, 'timeline');
      assert.equal(item.level, 1);
      assert.deepEqual([v.start, v.end], item.context.match(/\d\d:\d\d/g));
      assert.ok(visibleNumbers(v.start)[0] < visibleNumbers(v.end)[0]);
      continue;
    }
    assert.equal(v.type, 'fraction', item.id);
    strips++;
    assert.ok(
      Number.isInteger(v.part) &&
        Number.isInteger(v.total) &&
        v.part > 0 &&
        v.part < v.total &&
        v.total <= 12,
      item.id,
    );
    if (item.family === 'shares') {
      assert.ok(item.level === 1 || item.level === 2, item.id);
      const [first, second] = numbers.slice(-2);
      assert.deepEqual([v.part, v.total], [first, first + second], item.id);
    } else {
      assert.ok(['mixture', 'remainder'].includes(item.family), item.id);
      const fractions = [...item.context.matchAll(/(\d+)\/(\d+)/g)];
      assert.deepEqual([v.part, v.total], fractions[0].slice(1).map(Number), item.id);
    }
  }
  assert.equal(strips, 96);
  assert.equal(timelines, 12);
});
