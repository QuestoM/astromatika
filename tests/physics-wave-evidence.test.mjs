import assert from 'node:assert/strict';
import test from 'node:test';
import { science } from '../science-tracks.js';

const scenes = new Map((await science.physics.load()).map(scene => [scene.id, scene]));
function drawing(id, time, parameters = {}) {
  const calls = [];
  const gradient = {addColorStop() {}};
  const ctx = new Proxy({
    createLinearGradient: () => gradient, createRadialGradient: () => gradient,
  }, {
    get(target, key) {
      return key in target ? target[key] : (...args) => calls.push([key, ...args]);
    },
  });
  const scene = scenes.get(id);
  const p = {...scene.challenges[0].setup, ...parameters};
  scene.draw(ctx, p, time);
  return {calls, labels: calls.filter(([key]) => key === 'fillText').map(([, text]) => text), reading: scene.readout(p, time)};
}

test('sound and echoes accumulate travel and freeze the observed time at reception', () => {
  for (const [t, seconds] of [[0, '0'], [1, '0.25'], [6, '0.87']]) {
    const sample = drawing('sound-medium', t);
    assert.ok(sample.labels.includes(seconds + ' שנ׳'));
    assert.ok(sample.reading.includes(seconds + ' שנ׳'));
  }
  assert.ok(drawing('sound-medium', 6, {medium: 1}).labels.includes('0.2 שנ׳'));
  assert.ok(drawing('sound-medium', 6, {medium: 2}).labels.includes('מקלט'));
  const echo = drawing('echo-ranging', 4);
  assert.ok(echo.labels.includes('ההד נקלט'));
  assert.ok(echo.labels.includes('0.59 שנ׳'));
});

test('the wave bracket lands on two actual crests as the wave moves', () => {
  for (const [t, first] of [[0, 0.5], [0.125, 0.75], [6, 0.5]]) {
    const {calls} = drawing('wave-rope', t);
    for (const x of [first, first + 2]) {
      const markedCrest = calls.some(([key, cx, cy, radius]) =>
        key === 'arc' && Math.abs(cx - (72 + 82 * x)) < 0.0001 && Math.abs(cy - (215 - 119 * 0.42)) < 0.0001 && radius === 6);
      assert.ok(markedCrest, 'bracket must follow the pictured crest at ' + x + ' m');
    }
  }
});

test('optic readings distinguish two angles, two counters and the plane of focus', () => {
  for (const [tilt, angle] of [[0, '35°'], [-20, '15°'], [20, '55°']]) {
    assert.equal(drawing('mirror-ray', 4, {tilt}).labels.filter(s => s === angle).length, 2);
  }
  assert.ok(drawing('refraction-tank', 0).labels.every(s => s !== '25.37°'));
  const refraction = drawing('refraction-tank', 4);
  assert.ok(refraction.labels.includes('40°') && refraction.labels.includes('25.37°'));
  const red = drawing('photons', 4), blue = drawing('photons', 4, {color: 2});
  assert.ok(red.labels.includes('7') && red.labels.includes('0'));
  assert.equal(blue.labels.filter(s => s === '7').length, 2);
  const lens = drawing('converging-lens', 4);
  assert.ok(lens.labels.includes('מסך') && lens.labels.includes('דמות'));
  assert.ok(lens.labels.some(s => s.includes('15 ס״מ')));
});

test('the beat plot marks maxima after zero through exactly one second', () => {
  for (const difference of [1, 2, 4]) {
    const {calls} = drawing('tuning-beats', 4, {difference});
    for (let peak = 1; peak <= difference; peak++) {
      const x = 100 + 295 * peak / difference;
      assert.ok(calls.some(([key, cx, cy, radius]) =>
        key === 'arc' && cx === x && cy === 74 && radius === 6));
    }
  }
});


test('sled elapsed time follows the run and each ramp clock freezes when that sled reaches the foot', () => {
  for (const t of [0, 0.75, 2]) {
    assert.ok(drawing('force-mass', t).labels.includes('זמן מהזינוק · ' + t + ' שנ׳'));
  }
  const short = drawing('ramp-energy', 4, {height:1, length:3});
  const long = drawing('ramp-energy', 4, {height:1, length:6});
  assert.ok(short.labels.includes('זמן הגלישה · 1.36 שנ׳'));
  assert.ok(short.reading.includes('זמן הגלישה 1.36 שנ׳'));
  assert.ok(long.labels.includes('זמן הגלישה · 2.71 שנ׳'));
  assert.ok(long.reading.includes('זמן הגלישה 2.71 שנ׳'));
});
