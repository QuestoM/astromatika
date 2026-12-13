import test from 'node:test';
import assert from 'node:assert/strict';
import { data } from '../practice-data.js';

const dataById = new Map(data.map(skill => [skill.id, skill]));

function eachPuzzle(id, check) {
  const skill = dataById.get(id);
  for (let context = 0; context < 6; context++) {
    for (let variant = 0; variant < 12; variant++) {
      const puzzle = skill.make(context, variant);
      check(puzzle, context, variant);
    }
  }
}

const numbersIn = text => [...text.matchAll(/\d+(?:\.\d+)?/g)].map(match => Number(match[0]));
const listIn = text => numbersIn(text.match(/\u2066([^\u2069]+)\u2069/u)[1]);
const total = values => values.reduce((sum, n) => sum + n, 0);

function exact(p, expectation) {
  assert.ok(Math.abs(p.answer - expectation) < 1e-9, `${p.question} (${p.answer}, ${expectation})`);
}

test('nine skills supply 648 distinct accessible questions and 1,944 different explanatory drawings', () => {
  const ids = ['chance', 'chart', 'mean', 'median', 'range', 'speed', 'density', 'experiment', 'displace'].map(id => `d-${id}`);
  assert.deepEqual(data.map(s => s.id), ids);
  const allQuestions = new Set();
  for (const s of data) {
    assert.ok(s.title.length <= 20 && s.title.length > 3);
    assert.ok(s.intro.length <= 100 && /\p{Script=Hebrew}/u.test(s.intro));
    assert.doesNotMatch(s.intro, /\d|[=×÷]/u);
    const sets = Array.from({ length: 6 }, () => new Set());
    eachPuzzle(s.id, (p, c, v) => {
      assert.ok(!allQuestions.has(p.question), `Duplicate ${s.id} ${c} ${v}`);
      allQuestions.add(p.question);
      sets[c].add(numbersIn(p.question).join(','));
      for (const [key, limit] of Object.entries({ question: 130, hint: 85, work: 100, unit: 12, equation: 27 })) {
        assert.ok(p[key].length <= limit && p[key].length > 0, `${s.id} ${key}: ${p[key]}`);
      }
      assert.ok(p.question.endsWith('?'));
      assert.ok(Number.isFinite(p.answer) && Math.abs(p.answer) <= 99999);
      assert.ok(Math.abs(p.answer * 100 - Math.round(p.answer * 100)) < 1e-8);
      assert.notEqual(p.trap.value, p.answer);
      assert.ok(Number.isFinite(p.trap.value) && Math.abs(p.trap.value) <= 99999);
      assert.ok(p.trap.why.length <= 85 && p.trap.why.length > 10);
      assert.doesNotMatch(p.equation, /\p{Script=Hebrew}/u);
      assert.equal(Number(p.equation.split(/(?:=|→)\s*/).at(-1)), p.answer);
      const again = s.make(c, v);
      const { art, ...fields } = p;
      const { art: otherArt, ...otherFields } = again;
      assert.deepEqual(fields, otherFields);
      const pictures = [0, 1, 2].map(art);
      assert.deepEqual(pictures, [0, 1, 2].map(otherArt));
      assert.equal(new Set(pictures).size, 3);
      for (const svg of pictures) {
        assert.match(svg, /<text /);
        assert.doesNotMatch(svg, /undefined|NaN|Infinity|<svg\b|<\/?script\b|href=|on[a-z]+=/i);
        assert.doesNotMatch(svg, /(?:width|height|r)="-/);
        for (const tag of svg.matchAll(/<text ([^>]+)>/g)) {
          assert.match(tag[1], /text-anchor="middle"/);
          assert.match(tag[1], /font-size="1[3-7]"/);
        }
      }
    });
    sets.forEach((set, c) => assert.equal(set.size, 12, `Numerical sets in ${s.id} context ${c}`));
  }
  assert.equal(allQuestions.size, 648);
});

test('probability counts the named outcomes or their complement against the entire population', () => {
  eachPuzzle('d-chance', p => {
    const counts = p.question.split('. ')[1].split(', ').map(entry => {
      const [, name, count] = entry.match(/^(.+) (\d+)$/);
      return [name, Number(count)];
    });
    const chosen = p.question.match(/״([^״]+)״/u)[1];
    const amount = new Map(counts).get(chosen);
    const population = total(counts.map(([, n]) => n));
    const favorable = p.question.includes('שונה') ? population - amount : amount;
    exact(p, 100 * favorable / population);
  });
});

test('charts read the two named categories, including when a third is the overall maximum', () => {
  eachPuzzle('d-chart', p => {
    const counts = new Map(p.question.split('. ')[1].split(', ').map(entry => {
      const [, name, count] = entry.match(/^(.+) (\d+)$/);
      return [name, Number(count)];
    }));
    // Some labels contain the Hebrew abbreviation mark (e.g. מתנ״ס).
    const question = p.question.split('. ').at(-1);
    const requested = [...counts.entries()].filter(([name]) => question.includes(`״${name}״`)).map(([, count]) => count);
    assert.equal(requested.length, 2);
    const [x, y] = requested;
    exact(p, question.includes('יחד') ? x + y : Math.abs(x - y));
  });
});

test('means divide the sum by the sample size and missing values restore the stated mean', () => {
  eachPuzzle('d-mean', p => {
    const shown = listIn(p.question);
    if (p.question.includes('חסרה')) {
      const [n, statedMean] = numbersIn(p.question.split('\u2069')[1]);
      assert.equal(n, shown.length + 1);
      exact(p, statedMean * n - total(shown));
      assert.match(p.art(0), />\?<\/text>/);
      assert.match(p.art(1), />\?<\/text>/);
    } else exact(p, total(shown) / shown.length);
  });
});

test('medians sort first, count duplicate readings and average the middle two if needed', () => {
  let even = 0;
  let repeated = 0;
  let fractional = 0;
  eachPuzzle('d-median', p => {
    const ordered = listIn(p.question).sort((a, b) => a - b);
    const n = ordered.length;
    const middle = n % 2 ? ordered[(n - 1) / 2] : (ordered[n / 2 - 1] + ordered[n / 2]) / 2;
    exact(p, middle);
    even += Number(n % 2 === 0);
    repeated += Number(new Set(ordered).size < n);
    fractional += Number(!Number.isInteger(p.answer));
  });
  assert.ok(even && repeated && fractional);
});

test('ranges include late observations both inside and outside the original span', () => {
  let unchanged = 0;
  let enlarged = 0;
  eachPuzzle('d-range', p => {
    const original = listIn(p.question);
    const values = numbersIn(p.question);
    const span = Math.max(...values) - Math.min(...values);
    exact(p, span);
    if (values.length > original.length) {
      if (span === Math.max(...original) - Math.min(...original)) unchanged++;
      else enlarged++;
    }
  });
  assert.ok(unchanged > 0 && enlarged > 0);
});

test('moving speed, distance and time agree, and stops add no distance', () => {
  eachPuzzle('d-speed', p => {
    const [a, b, stop] = numbersIn(p.question);
    if (p.question.includes('מה המהירות')) exact(p, a / (b - (stop || 0)));
    else if (p.question.includes('מה המרחק')) exact(p, a * (b - (stop || 0)));
    else exact(p, a / b);
  });
});

test('density consistently relates mass to occupied volume even when a sample is cut in half', () => {
  eachPuzzle('d-density', p => {
    const [a, b] = numbersIn(p.question);
    if (p.unit === 'גרם לסמ״ק') exact(p, a / b);
    else if (p.unit === 'גרם') exact(p, a * b);
    else exact(p, b / a);
    // A mass or volume asked for is never printed on the initial diagram.
    if (p.unit !== 'גרם לסמ״ק') assert.match(p.art(0), />\? /);
  });
});

test('experiment comparisons keep the relevant condition constant even when rows are scrambled', () => {
  const held = [
    ['שיפוע קל', 'עץ'], ['מעט מים', 'חול'], ['בשמש', 'עטופה'],
    ['מגובה מטר', 'רחב'], ['מטר', 'קיר בד'], ['שכבה', 'נייר'],
  ];
  eachPuzzle('d-experiment', (p, c, v) => {
    const fixed = held[c][v >= 8 ? 1 : 0];
    const records = p.question.split('. ')[1].split(', ').filter(row => {
      const tokens = row.split(' ');
      // Whole condition labels distinguish a single layer/metre from two.
      if (c === 4 && fixed === 'מטר') return tokens.includes('מטר') && !tokens.includes('שני');
      return row.includes(fixed);
    });
    assert.equal(records.length, 2);
    exact(p, Math.abs(numbersIn(records[0])[0] - numbersIn(records[1])[0]));
  });
});

test('displacement measures volume change, accounts for every identical item, and recovers both water levels', () => {
  eachPuzzle('d-displace', p => {
    const nn = numbersIn(p.question);
    if (p.question.includes('לפני הטבילה')) exact(p, nn[1] - nn[0]);
    else if (p.question.includes('תהיה הקריאה')) exact(p, nn[0] + nn[1]);
    else if (nn.length === 2) exact(p, nn[1] - nn[0]);
    else exact(p, (nn[2] - nn[1]) / nn[0]);
    if (p.unit === 'מ״ל') {
      assert.match(p.art(0), /· \?/);
      assert.match(p.art(1), /· \?/);
      assert.doesNotMatch(p.art(2), /· \?/);
    }
  });
});
