import test from 'node:test';
import assert from 'node:assert/strict';
import { algebra } from '../practice-algebra.js';

const units = {
  shift: ['', 'מטרים', 'מעלות', 'נקודות', 'שניות', ''],
  gap: ['קומות', 'מעלות', 'מטרים', 'שניות', 'נקודות', 'משבצות'],
  order: ['מדבקות', 'חרוזים', 'כרטיסים', 'קלפים', 'פרחים', 'תותים'],
  pattern: ['כיסאות', 'מעטפות', 'חרוזים', 'נרות', 'צעדים', 'ליטרים'],
  balance: ['גלויות', 'שקלים', 'קלפים', 'גירים', 'גרם', 'ס״מ'],
  line: ['שקלים', 'ליטרים', 'שקלים', 'מטבעות', 'ס״מ', 'מדבקות'],
  inverse: ['סיבובים', 'שקיות', 'שבועות', 'כיתות', 'סבבים', 'פעמים'],
  slope: ['מטרים לקומה', 'ליטרים בדקה', 'קופסאות בדקה', 'מטרים בשנייה', 'שקלים לעותק', 'דפים בשבוע'],
  meet: ['שניות', 'סיבובים', 'דקות', 'שבועות', 'דקות', 'סבבים'],
};

const fmt = n => String(n).replace('-', '−');
const numbers = s => [...s.matchAll(/−?\d+/g)].map(m => Number(m[0].replace('−', '-')));
// Keep the story independent of the optional symbolic restatement.
const givens = p => numbers(p.question.split(/ מצאי את | הציבי |\. \u2066/)[0]);
const labels = svg => [...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m => m[1].replace(/<[^>]+>/g, ''));

function examples(name, check) {
  const skill = algebra.find(s => s.id === 'a-' + name);
  for (let c = 0; c < 6; c++) for (let v = 0; v < 12; v++) {
    const p = skill.make(c, v);
    check(p, c, v, givens(p));
  }
}

function verify(p, answer, mistake, expression) {
  assert.equal(p.answer, answer, p.question);
  assert.equal(p.trap.value, mistake, p.question);
  assert.equal(p.equation, expression + ' = ' + fmt(answer), p.question);
}

test('algebra offers six stories and twelve independent sets of givens in each of nine skills', () => {
  assert.deepEqual(algebra.map(s => s.id), Object.keys(units).map(name => 'a-' + name));
  const questions = new Set();
  for (const skill of algebra) {
    const name = skill.id.slice(2);
    assert.ok(skill.title.length <= 20 && skill.intro.length <= 100);
    assert.match(skill.intro, /^[א-ת ,.!?]+$/);
    const scenes = new Set();
    const variants = Array.from({length: 6}, () => new Set());
    examples(name, (p, c, v, values) => {
      questions.add(p.question);
      if (!v) scenes.add(p.question.replace(/[−\d]+/g, '#'));
      variants[c].add(values.join(','));
      assert.equal(p.unit, units[name][c]);
      assert.ok(p.unit.length <= 12 && p.equation.length <= 27);
      for (const [value, limit] of [[p.question, 130], [p.hint, 85], [p.work, 100], [p.trap.why, 85]]) {
        assert.match(value, /[א-ת]/);
        assert.ok(value.length <= limit, value);
        assert.doesNotMatch(value, /undefined|null|NaN|[<>{}]/);
        assert.doesNotMatch(value.replace(/\u2066[^\u2066-\u2069]+\u2069/g, ''), /[\u2066-\u2069]/);
      }
      assert.match(p.question, /\?/);
      assert.notEqual(p.answer, p.trap.value, p.question);
      for (const n of [p.answer, p.trap.value]) assert.ok(Number.isInteger(n) && Math.abs(n) <= 99999);
    });
    assert.equal(scenes.size, 6);
    for (const set of variants) assert.equal(set.size, 12, name);
  }
  assert.equal(questions.size, 648);
});

test('algebra drawings resume deterministically and keep solutions separate from clues', () => {
  for (const skill of algebra) examples(skill.id.slice(2), (p, c, v) => {
    const resumed = skill.make(c, v);
    assert.equal(JSON.stringify(p), JSON.stringify(resumed));
    const frames = [0, 1, 2].map(p.art);
    assert.equal(new Set(frames).size, 3, p.question);
    for (const [step, svg] of frames.entries()) {
      assert.equal(resumed.art(step), svg);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|null|<svg|<script|href=|on\w+=|url\(|(?:width|height|r)="-/);
      assert.ok(labels(svg).length > 0);
      for (const [tag] of svg.matchAll(/<text [^>]+>/g)) {
        assert.match(tag, /text-anchor="middle"/);
        assert.match(tag, /font-size="1[3-7]"/);
      }
      if (step) assert.match(svg, /class="pr-ink"/);
      if (step < 2) assert.doesNotMatch(svg, />x = −?\d+<\/text>/);
      else assert.ok(!labels(svg).includes('?'), p.question);
    }
  });
});

test('signed shifts follow the verb and mark the resulting floor, time or position', () => {
  examples('shift', (p, c, v, values) => {
    const [start, distance] = values.slice(-2);
    const right = /ועלית|התחמם|של צילום/.test(p.question);
    const move = right ? distance : -distance;
    verify(p, start + move, start - move, fmt(start) + (right ? ' + ' : ' − ') + distance);
    assert.equal(labels(p.art(1)).at(-1), right ? 'ימינה' : 'שמאלה');
    assert.equal(labels(p.art(2)).at(-1), fmt(start + move));
    const [from, to] = [...p.art(2).matchAll(/<circle cx="([\d.]+)"/g)].map(m => Number(m[1]));
    assert.equal(Math.sign(to - from), Math.sign(move));
    assert.equal(Math.sign(to - 160), Math.sign(start + move));
  });
});

test('distances add lengths only across zero, even when the endpoints are reversed', () => {
  examples('gap', (p, c, v, values) => {
    const [a, b] = values.slice(-2);
    const [lo, hi] = [a, b].sort((x, y) => x - y);
    const crossing = lo < 0 && hi > 0;
    const [near, far] = [Math.abs(a), Math.abs(b)].sort((x, y) => x - y);
    verify(p, hi - lo, Math.abs(a + b), crossing ? -lo + ' + ' + hi : far + ' − ' + near);
    assert.deepEqual(labels(p.art(0)), ['0', fmt(lo), fmt(hi), '?']);
    assert.equal(labels(p.art(1)).at(-1), crossing ? '? + ?' : '? − ?');
    assert.equal(labels(p.art(2)).at(-1), String(hi - lo));
  });
});

test('order of operations matches each story and the hint performs only the first operation', () => {
  examples('order', (p, c, v, [a, b, d]) => {
    const [answer, mistake, expression, folded] = [
      [a + b*d, (a+b)*d, a+' + '+b+' × '+d, a+' + '+b*d],
      [(a+b)*d, a + b*d, '('+a+' + '+b+') × '+d, (a+b)+' × '+d],
      [a - b*d, (a-b)*d, a+' − '+b+' × '+d, a+' − '+b*d],
      [a + b/d, (a+b)/d, a+' + '+b+' ÷ '+d, a+' + '+b/d],
      [(a-b)/d, a - b/d, '('+a+' − '+b+') ÷ '+d, (a-b)+' ÷ '+d],
      [(b-d)*a, a*b - d, a+' × ('+b+' − '+d+')', a+' × '+(b-d)],
    ][c];
    verify(p, answer, mistake, expression);
    assert.equal(p.question.includes(expression), v >= 6);
    assert.deepEqual(labels(p.art(0)), [expression, '?']);
    assert.deepEqual(labels(p.art(1)), [expression, folded, '=', '?']);
    assert.equal(labels(p.art(2)).at(-1), String(answer));
  });
});

test('patterns use the first term as position one, including descending quantities', () => {
  examples('pattern', (p, c, v, [first, second, third, target]) => {
    const step = second - first;
    assert.equal(third - second, step);
    assert.ok(target > 3 && step !== 0);
    let term = third;
    for (let i = 4; i <= target; ++i) term += step;
    assert.ok(term > 0);
    verify(p, term, term + step, first + (step > 0 ? ' + (' : ' − (') + target + ' − 1) × ' + Math.abs(step));
    assert.deepEqual(labels(p.art(0)), ['1', String(first), '2', String(second), '3', String(third), String(target), '?']);
    assert.equal(labels(p.art(2))[7], String(term));
  });
});

test('balance shows the same inverse move on both pans and substitution restores the original total', () => {
  examples('balance', (p, c, v, [a, b]) => {
    const [left, undo, mistake, restore] = [
      ['x + '+a, '− '+a, b+a, x => x+a],
      ['x − '+a, '+ '+a, b-a, x => x-a],
      [a+' × x', '÷ '+a, b-a, x => a*x],
      ['x ÷ '+a, '× '+a, b+a, x => x/a],
      [a+' + x', '− '+a, b+a, x => a+x],
      ['x ÷ '+a, '× '+a, b+a, x => x/a],
    ][c];
    const answer = Array.from({length: 201}, (_, i) => i).find(x => restore(x) === b);
    verify(p, answer, mistake, 'x = '+b+' '+undo);
    assert.equal(p.question.includes(left+' = '+b), v >= 6);
    assert.deepEqual(labels(p.art(1)), ['=', left, undo, String(b), undo]);
    assert.equal(labels(p.art(2)).at(-1), 'x = '+answer);
  });
});

test('linear rules accumulate one change per step and distinguish the change from the final quantity', () => {
  examples('line', (p, c, v, [base, size, steps]) => {
    const down = /יוצאים|רמז עולה|מדביקה/.test(p.question);
    const rate = down ? -size : size;
    const rule = base + (down ? ' − ' : ' + ') + size + ' × ';
    let end = base;
    for (let i = 0; i < steps; ++i) end += rate;
    assert.ok(end > 0);
    verify(p, end, Math.abs(end - base), rule + steps);
    assert.equal(p.question.includes(rule+'x'), v >= 6);
    const hint = p.art(1);
    const dot = Number([...hint.matchAll(/<circle cx="(\d+)"/g)].at(-1)[1]);
    const badge = Number([...hint.matchAll(/<rect x="(\d+)"/g)].at(-1)[1]);
    assert.ok(dot + 5 < badge, 'First step covered by hint in '+p.question);
    const vertices = [...p.art(2).matchAll(/<circle cx="(\d+)" cy="(\d+)"/g)];
    assert.equal(vertices.length, steps + 1);
    for (let i = 1; i < vertices.length; i++) {
      assert.ok(Number(vertices[i][1]) > Number(vertices[i-1][1]));
      assert.equal(Math.sign(vertices[i-1][2] - vertices[i][2]), Math.sign(rate));
    }
    assert.equal(labels(p.art(2)).at(-1), String(end));
  });
});

test('inverse rules recover the count of equal groups without exposing it on the initial strip', () => {
  examples('inverse', (p, c, v, [base, size, end]) => {
    const change = Math.abs(end - base);
    assert.equal(change % size, 0);
    const count = change / size;
    const rule = base + (end < base ? ' − ' : ' + ') + size + ' × x = '+end;
    verify(p, count, change, 'x = ('+Math.max(base,end)+' − '+Math.min(base,end)+') ÷ '+size);
    assert.equal(p.question.includes(rule), v >= 4);
    for (const step of [0,1]) {
      const text = labels(p.art(step));
      assert.equal(text[0], rule);
      assert.ok(text.includes(size+' × x'));
    }
    const solved = labels(p.art(2));
    assert.deepEqual(solved.slice(3,-1), Array(count).fill(String(size)));
    assert.equal(solved.at(-1), 'x = '+count);
  });
});

test('slope is signed change per interval and the plotted coordinates match the two measurements', () => {
  examples('slope', (p, c, v, [from, start, to, end]) => {
    const change = end - start, steps = to - from, rate = change / steps;
    assert.ok(steps > 1 && start > 0 && end > 0);
    assert.equal(change < 0, p.question.includes('מינוס'));
    if (c === 0) assert.ok(rate >= 2 && rate <= 5);
    verify(p, rate, change < 0 ? -rate : change, '('+end+' − '+start+') ÷ ('+to+' − '+from+')');
    assert.deepEqual(labels(p.art(0)).map(Number), [start, end, from, to]);
    assert.deepEqual(labels(p.art(2)).slice(-3), [String(steps), fmt(change), rate > 0 ? '+'+rate : fmt(rate)]);
  });
});

test('both positions advance until the first tie, including when the faster rate is given first', () => {
  examples('meet', (p, c, v, [lead, a, b]) => {
    const [slow, fast] = p.question.includes('קלפים') ? [b, a] : [a, b];
    assert.deepEqual(p.lab, {lead, slow, fast});
    assert.ok(lead > 0 && slow > 0 && fast > slow);
    if (c === 0) assert.ok(fast <= 6, 'Running speed in metres per second');
    let ahead = lead, behind = 0, elapsed = 0;
    while (behind < ahead) {
      behind += fast;
      ahead += slow;
      elapsed++;
    }
    assert.equal(behind, ahead, p.question);
    const rule = lead+' + '+slow+'x = '+fast+'x';
    if (v>=4) {
      assert.ok(p.work.includes(slow+'x'));
      assert.ok(p.work.includes(lead+' = '+(fast-slow)+'x'));
      assert.ok(p.work.includes('x = '+elapsed));
    }
    const stationary = lead / fast;
    verify(p, elapsed, Number.isInteger(stationary) ? stationary : lead, 'x = '+lead+' ÷ ('+fast+' − '+slow+')');
    assert.equal(p.question.includes(rule), v >= 4);
    assert.equal(labels(p.art(0)).at(-1), rule);
    assert.equal(labels(p.art(1)).at(-1), fast+' − '+slow);
    assert.deepEqual(labels(p.art(2)).slice(-2), [String(ahead), 'x = '+elapsed]);
  });
});
