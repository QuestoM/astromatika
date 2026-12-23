import test from 'node:test';
import assert from 'node:assert/strict';
import { labelSize, roundBox, setDrawingScale, text } from '../space-art.js';

function pen() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (own, name) => name in own ? own[name] : name === 'roundRect' ? undefined : (...values) => { calls.push([name, ...values]); },
    set: (own, name, value) => { own[name] = value; return true; },
  });
  return { ctx, calls };
}

test('a label grows as the drawing shrinks, and never outgrows the drawing', () => {
  const { ctx } = pen();
  assert.equal(labelSize(ctx, 16), 16, 'a drawing that was never measured keeps its own sizes');
  setDrawingScale(ctx, 1.1);
  assert.equal(labelSize(ctx, 16), 16);
  setDrawingScale(ctx, 0.6);
  assert.ok(labelSize(ctx, 16) * 0.6 >= 12 - 1e-9);
  assert.equal(labelSize(ctx, 30), 30, 'a heading that is large enough stays as it is');
  setDrawingScale(ctx, 0.3);
  assert.equal(labelSize(ctx, 16), 26);
  text(ctx, 'מדחום', 10, 10, '#fff', 16);
  assert.match(ctx.font, / 26px /);
});

test('plates are drawn on browsers whose canvas has no roundRect', () => {
  const { ctx, calls } = pen();
  roundBox(ctx, 10, 20, 100, 40, 90, '#123', '#456');
  const path = calls.filter(([name]) => !['save', 'restore'].includes(name)).map(([name]) => name);
  assert.deepEqual(path, ['beginPath', 'moveTo', 'arcTo', 'arcTo', 'arcTo', 'arcTo', 'closePath', 'fill', 'stroke']);
  const corners = calls.filter(([name]) => name === 'arcTo');
  assert.deepEqual(corners.map(([, x, y]) => [x, y]), [[110, 20], [110, 60], [10, 60], [10, 20]]);
  assert.ok(corners.every(call => call.at(-1) === 20), 'the radius never exceeds half of the plate');
});
