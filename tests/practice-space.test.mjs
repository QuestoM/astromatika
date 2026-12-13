import test from 'node:test';
import assert from 'node:assert/strict';
import { space, rectangleDimensions } from '../practice-space.js';

const units = {
  rectangle: ['ס״מ', 'ריבועים', 'מטרים', 'מטרים', 'ס״מ', 'ס״מ'],
  cutouts: ['סמ״ר', 'מ״ר', 'מ״ר', 'סמ״ר', 'מ״ר', 'ס״מ'],
  triangle: ['סמ״ר', 'מ״ר', 'סמ״ר', 'מטרים', 'ס״מ', 'סמ״ר'],
  turns: Array(6).fill('מעלות'),
  grid: ['מספר הטור', 'מספר השורה', 'מספר הטור', 'מספר הטור', 'מספר השורה', 'מספר הטור'],
  circle: ['ס״מ', 'ס״מ', 'ס״מ', 'ס״מ', 'סמ״ר', 'ס״מ'],
  enlarge: ['ס״מ', 'מטרים', 'סמ״ר', 'מטרים', 'סמ״ר', 'סמ״ר'],
  layers: ['חדרים', 'תאים', 'סמ״ק', 'ס״מ', 'קוביות', 'קוביות'],
  capacity: ['מ״ל', 'ליטרים', 'מ״ל', 'שתילים', 'ליטרים', 'ס״מ'],
};

const numbers = text => [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
const paths = svg => [...svg.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]);
const boxes = svg => [...svg.matchAll(/<rect [^>]*width="([\d.]+)" height="([\d.]+)"/g)].map(m => [Number(m[1]), Number(m[2])]);
const labels = svg => [...svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
const close = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tolerance, actual+' ≠ '+expected);

function examples(name, check) {
  const skill = space.find(s => s.id === 's-' + name);
  for (let c = 0; c < 6; c++) for (let v = 0; v < 12; v++) {
    const p = skill.make(c, v);
    check(p, c, numbers(p.question), v);
  }
}

function verify(p, answer, mistake) {
  close(p.answer, answer);
  close(p.trap.value, mistake);
}

// Read only the arithmetic printed in the solution. Check it separately from
// the geometrical construction and the number after the equals sign.
function evaluate(expression) {
  const flat = expression.replace(/\(([^()]+)\)/g, (_, group) => evaluate(group));
  const tokens = flat.split(' ');
  let total = 0, term = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const n = Number(tokens[i+1]);
    switch (tokens[i]) {
      case '+': total += term; term = n; break;
      case '−': total += term; term = -n; break;
      case '×': term *= n; break;
      case '÷': term /= n; break;
      default: assert.fail(expression);
    }
  }
  return total + term;
}

test('geometry has nine skills, six distinct stories each, twelve measured cases per story', () => {
  assert.deepEqual(space.map(s => s.id), Object.keys(units).map(name => 's-' + name));
  const questions = new Set();
  for (const skill of space) {
    const name = skill.id.slice(2);
    assert.ok(skill.title.length <= 20 && skill.intro.length <= 100);
    assert.match(skill.intro, /^[א-ת ,.!?]+$/);
    const scenes = new Set();
    const variants = Array.from({length: 6}, () => new Set());
    examples(name, (p, c, values, v) => {
      questions.add(p.question);
      if (!v) scenes.add(p.question.replace(/[\d.]+/g, '#'));
      variants[c].add(values.join(','));
      for (const [text, limit] of [[p.question, 130], [p.hint, 85], [p.work, 100], [p.trap.why, 85]]) {
        assert.match(text, /[א-ת]/);
        assert.ok(text.length <= limit, text);
        assert.doesNotMatch(text, /NaN|undefined|null|[<>{}]|\b1 צעדים/);
        assert.doesNotMatch(text.replace(/\u2066\d+ × \d+\u2069/g, ''), /[\u2066-\u2069]/);
      }
      assert.match(p.question, /\?/);
      assert.equal(p.unit, units[name][c]);
      assert.ok(p.unit.length <= 12 && p.equation.length <= 27);
      assert.notEqual(p.answer, p.trap.value, p.question);
      for (const n of [p.answer, p.trap.value]) {
        assert.ok(n > 0 && n <= 99999);
        assert.equal(n, Number(n.toFixed(2)));
      }
      const [expression, result, ...extra] = p.equation.split(' = ');
      assert.equal(extra.length, 0);
      assert.equal(result, String(p.answer));
      close(evaluate(expression), p.answer);
    });
    assert.equal(scenes.size, 6);
    for (const set of variants) assert.equal(set.size, 12, name);
  }
  assert.equal(questions.size, 648);
});

test('geometry diagrams show the target, a clue, then the exact result and unit, also after reload', () => {
  for (const skill of space) examples(skill.id.slice(2), (p, c, values, v) => {
    const resumed = skill.make(c, v);
    assert.equal(JSON.stringify(p), JSON.stringify(resumed));
    const frames = [0,1,2].map(p.art);
    assert.equal(new Set(frames).size, 3);
    for (const [step, svg] of frames.entries()) {
      assert.equal(resumed.art(step), svg);
      assert.doesNotMatch(svg, /undefined|Infinity|NaN|null|<svg|<script|href=|on\w+=|url\(|(?:width|height|r)="-/);
      const text = labels(svg);
      assert.equal(text.at(-1), p.unit);
      if (step === 0) assert.equal(text.at(-2), '?');
      if (step === 1) assert.match(text.at(-2), /[א-ת]/);
      if (step === 2) {
        assert.equal(text.at(-2), String(p.answer));
        assert.ok(!text.includes('?'), p.question);
      }
      if (step) assert.match(svg, /class="pr-ink"/);
      for (const [tag] of svg.matchAll(/<text [^>]+>/g)) {
        const [x, y] = numbers(tag);
        assert.ok(x > 0 && x < 320 && y >= 12 && y < 116, tag);
        assert.match(tag, /text-anchor="middle"/);
        assert.match(tag, /font-size="1[3-7]"/);
      }
    }
  });
});

test('rectangles distinguish area, perimeter, an opening and the invisible shared seam', () => {
  examples('rectangle', (p, c, [a, b, extra], v) => {
    const w = c === 3 || c === 4 ? b : a;
    const h = c === 3 ? a/w : c === 4 ? (a - 2*w)/2 : b;
    assert.ok(Number.isInteger(h) && h > 0);
    const dimensions = rectangleDimensions(v);
    assert.deepEqual(dimensions, [w, h]);
    assert.notEqual(dimensions, rectangleDimensions(v));
    const perimeter = w + h + w + h;
    if (c === 5) {
      assert.equal(extra, h);
      assert.doesNotMatch(p.work, /ארבע צלעות.*ושתי צלעות/);
    }
    const [W, H] = boxes(p.art(0))[0];
    close(W / H, (c === 5 ? 2*w : w) / h, .002);
    if (c === 1) assert.equal(paths(p.art(0)).length - 1, w-1 + h-1);
    if (c === 3 || c === 4) assert.equal(labels(p.art(1))[1], '?');
    verify(p, ...[
      [perimeter, w+h], [w*h, perimeter], [perimeter-extra, perimeter],
      [h, a-w], [h, a-2*w], [2*perimeter-2*extra, 2*perimeter],
    ][c]);
  });
});

test('cutouts fit inside their host and a missing corner replaces both lost boundary segments', () => {
  examples('cutouts', (p, c, [w, h, a, b]) => {
    assert.ok(w > a && h > (b ?? 2*a));
    if (c === 4 || c === 3) assert.ok(2*a < w);
    const [W, H] = boxes(p.art(0))[0];
    close(W/H, w/h, .002);
    if (c === 3) {
      const inside = (w-2*a)*(h-2*a);
      const [innerW, innerH] = boxes(p.art(2))[1];
      close(innerW/innerH, (w-2*a)/(h-2*a), .002);
      verify(p, inside, (w-a)*(h-a));
    } else {
      const all = w*h, piece = a*b;
      const outside = w + (h-b) + (w-a) + h;
      verify(p, ...[
        [all-piece, all], [all-piece, all+piece], [all+piece, w*(h+b)],
        null, [all-piece-piece, all-piece], [outside+a+b, outside],
      ][c]);
    }
  });
});

test('triangle diagrams and stories agree on perpendicular height, base, area and number of flags', () => {
  examples('triangle', (p, c, [a,b,d]) => {
    const w = c === 3 || c === 5 ? b : c === 4 ? 2*b/a : a;
    const h = c === 3 ? 2*a/b : c === 4 ? a : c === 5 ? d : b;
    const area = w*h/2;
    if (c < 3) verify(p, area, w*h);
    if (c === 3) verify(p, h, a/b);
    if (c === 4) verify(p, w, b/a);
    if (c === 5) verify(p, a*area, area);
    const [left, base, peak, top, right, bottom] = numbers(paths(p.art(2)).find(d => d.endsWith('Z')));
    assert.equal(base, bottom);
    assert.ok(peak >= left && peak <= right);
    close((right-left)/(base-top), w/h);
    assert.deepEqual(labels(p.art(2)).slice(0,2).map(Number), [w, h]);
    if (c === 3 || c === 4) {
      assert.ok(labels(p.art(1)).slice(0,2).includes('?'));
      // The area plaque must sit on top of the altitude, never underneath.
      const svg = p.art(0);
      const altitude = svg.indexOf('stroke-width="2.5"');
      assert.ok(altitude < svg.indexOf('<rect '));
      if (c === 4) assert.ok(altitude > 0);
    }
  });
});

test('turns and sectors have the stated angles, including triangles drawn to scale', () => {
  examples('turns', (p, c, [a, b]) => {
    verify(p, ...[
      [90-a, 180-a], [180-a, 90-a], [360-a, 180-a], [180-a-b, 180-a],
      [(180-a)/2, 180-a], [360/a, 180/a],
    ][c]);
    const drawing = paths(p.art(0));
    if (c < 3) {
      const [x, y, x1, y1] = numbers(drawing[0]);
      const [, , x2, y2] = numbers(drawing[c === 2 ? 1 : 2]);
      const turn = Math.atan2(y2-y,x2-x) - Math.atan2(y1-y,x1-x);
      close((turn*180/Math.PI + 360)%360, a, .02);
    } else if (c === 5) {
      assert.equal(drawing.length - 1, a);
    } else {
      const [left, base, peak, top, right] = numbers(drawing[0]);
      const angle = run => Math.atan2(base-top, run)*180/Math.PI;
      close(angle(peak-left), c === 3 ? a : p.answer);
      close(angle(right-peak), c === 3 ? b : p.answer);
    }
  });
});

test('the revealed grid star is at the computed coordinate after translation, reversal or reflection', () => {
  examples('grid', (p, c, [a, b]) => {
    const [answer, trap] = [
      [a+b, a+b-1], [a-b, a+b], [b+a, b+a-1], [2*a-b, a-b], [2*b-a, b], [a+b+b, a+b],
    ][c];
    verify(p, answer, trap);
    assert.ok(answer >= 0 && answer <= 12);
    const vertical = p.unit === 'מספר השורה';
    const stars = step => paths(p.art(step)).filter(path => path.endsWith('Z')).map(path => {
      const points = numbers(path);
      const axis = points.filter((_, i) => i%2 === Number(vertical));
      const center = axis.reduce((x,y) => x+y, 0)/axis.length;
      return vertical ? (102-center)/7.5 : (center-28)/12;
    });
    const start = c === 2 || c === 3 ? b : a;
    for (const step of [0,1]) {
      assert.equal(stars(step).length, 1);
      close(stars(step)[0], start, .001);
    }
    close(stars(2)[0], answer, .001);
    close(stars(2)[1], start, .001);
  });
});

test('circle estimates use the supplied π, with a diameter added only for the semicircle boundary', () => {
  examples('circle', (p, c, [n, factor]) => {
    if (c >= 3) {
      assert.match(p.question, /אומדן.*בקירוב/);
      assert.equal(factor, 3.14);
    }
    verify(p, ...[
      [n/2, n], [2*n, n], [n*factor, n], [factor*n, factor*n/2],
      [factor*n**2, factor*n], [n*(factor+2), factor*n],
    ][c]);
    assert.equal(Number(labels(p.art(0))[0]), n);
    if (c === 2) assert.equal(paths(p.art(0)).filter(d => d.includes(' 96L')).length, factor);
    if (c === 5) assert.ok(paths(p.art(2)).includes('M60 78L140 78'));
  });
});

test('scaling multiplies lengths once, areas twice and distinguishes final size from change', () => {
  examples('enlarge', (p, c, [size, k]) => {
    assert.ok(k > 1);
    verify(p, ...[
      [size*k, size+k], [size/k, size*k], [(size*k)**2, size**2*k],
      [size/k, size], [size*k**2, size*k], [size*k**2-size, size*k**2],
    ][c]);
    const svg = p.art(0);
    if (c === 4) {
      const [small, large] = paths(svg).filter(d => d.endsWith('Z')).map(numbers);
      close(large[2]/small[2], k);
      close(large[3]/small[3], k);
    } else {
      const [[w,h],[W,H]] = boxes(svg);
      close(W/w, k, .003);
      close(H/h, k, .003);
    }
  });
});

test('every drawn layer matches the story, including the extra floors and removed elevator shaft', () => {
  examples('layers', (p, c, [a,b,d,extra]) => {
    const [layers, base] = [[d,a*b], [a,b], [d,a*b], [a/(b*d),b*d], [a+extra,b*d], [a,b*d-1]][c];
    const mistake = [a*b, a+b, a*d, a/b, a*b*d+extra, a*b*d-1][c];
    verify(p, c === 3 ? layers : base*layers, mistake);
    const roof = paths(p.art(2)).filter(d => d.endsWith('Z')).map(numbers)
      .filter(([x,y,,,oppositeX,oppositeY]) => x === oppositeX && y < oppositeY);
    assert.equal(roof.length, base, p.question);
    assert.equal(Number(labels(p.art(2)).at(-4)), layers);
    if (c === 3) assert.equal(labels(p.art(1)).at(-4), '?');
  });
});

test('capacity converts litres, millilitres and cubic centimetres without rounding or shrinking the tank', () => {
  examples('capacity', (p, c, [a,b,d]) => {
    verify(p, ...[
      [a*1000, a*100], [a*b/1000, a*b], [a*1000-b, a*1000+b],
      [a*1000/b, a*b/1000], [a*b*d/1000, a*b*d], [a/(b*d), a/b],
    ][c]);
    if (c === 1) {
      assert.equal(paths(p.art(0)).filter(d => d.endsWith('Z')).length, a);
      const marked = step => [...p.art(step).matchAll(/<path [^>]*Z" fill="#ffcb71"/g)].length;
      assert.equal(marked(1), 1);
      assert.equal(marked(2), a);
    }
    if (c === 2) assert.ok(labels(p.art(0)).includes('−'+b));
    if (c >= 4) {
      const oneLayer = boxes(p.art(1))[0][1];
      const filled = boxes(p.art(2))[0][1];
      assert.equal(filled/oneLayer, c === 4 ? d : p.answer);
      if (c === 5) assert.deepEqual([0,1,2].map(step => labels(p.art(step))[2]), ['?', '1', String(p.answer)]);
      const rim = step => paths(p.art(step)).filter(d => d.endsWith('Z')).at(-1);
      assert.equal(rim(0), rim(1));
      assert.equal(rim(0), rim(2));
    }
  });
});
