import test from 'node:test';
import assert from 'node:assert/strict';
import {
  astronomyScenes,
  solarAltitude,
  litMoonFraction,
  seasonalSun,
  periodYears,
  peakNanometres,
  spectralShape,
  arrivalYear,
  transitFlux,
} from '../astronomy-scenes.js';

const nearby = (actual, expected, tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} should be within ${tolerance} of ${expected}`,
  );
const defaults = (scene) => Object.fromEntries(scene.controls.map((c) => [c.id, c.value]));
const sceneById = (id) => astronomyScenes.find((s) => s.id === id);

test('solar time matches the moving observer at sunrise, noon, sunset and night', () => {
  for (const h of [6, 18]) nearby(solarAltitude(h), 0);
  nearby(solarAltitude(12), 58);
  nearby(solarAltitude(0), -58);
  nearby(solarAltitude(9), solarAltitude(15));
  const scene = sceneById('rotation');
  for (const [x, y, h] of [
    [247 + 90, 194, 0],
    [247, 194 - 90, 6],
    [247 - 90, 194, 12],
    [247, 194 + 90, 18],
  ]) {
    assert.deepEqual(scene.gesture(x / 800, y / 400, {}), { hour: h });
    assert.equal(scene.readout({ hour: h }, scene.duration), scene.readout({ hour: h }, 0));
  }
  assert.match(scene.readout({ hour: 6 }, 0), /זריחה/);
  assert.match(scene.readout({ hour: 18 }, 0), /שקיעה/);
});

test('lunar phases, both hemispheres and Kepler periods agree with analytical reference cases', () => {
  for (const [f, value] of [
    [0, 0],
    [0.25, 0.5],
    [0.5, 1],
    [0.75, 0.5],
    [1, 0],
  ])
    nearby(litMoonFraction(f), value);
  nearby(litMoonFraction(0.125), litMoonFraction(0.875));
  for (const f of [0, 0.125, 0.25, 0.5, 0.75, 1]) {
    nearby(seasonalSun(f, 32).daylightHours + seasonalSun(f, -32).daylightHours, 24);
    nearby(seasonalSun(f, 0).daylightHours, 12);
  }
  nearby(seasonalSun(0, 50).daylightHours, 12);
  nearby(seasonalSun(0.25, 32).declination, 23.44);
  nearby(seasonalSun(0.25, 32).noonAltitude, 81.44);
  nearby(seasonalSun(0.25, 32).daylightHours, 14.1, 0.02);
  assert.ok(seasonalSun(0.75, 50).daylightHours < seasonalSun(0.75, 32).daylightHours);
  for (const [a, y] of [
    [0.5, Math.sqrt(0.125)],
    [1, 1],
    [2, Math.sqrt(8)],
    [4, 8],
  ])
    nearby(periodYears(a), y);
});

test('a pulse takes distance/c to arrive and an epoch change shifts both timestamps equally', () => {
  const scene = sceneById('light-travel');
  const p = { year: 2010, distance: 8 };
  assert.equal(arrivalYear(p.year, p.distance), 2018);
  assert.match(scene.readout(p, 3.99), /בדרך/);
  assert.match(scene.readout(p, 4), /נקלט ב־2018/);
  assert.match(scene.readout({ ...p, year: 2020 }, 4), /נקלט ב־2028/);
});

test('the wavelength spectrum peaks at Wien’s predicted wavelength for every temperature', () => {
  for (let t = 3000; t <= 12000; t += 500) {
    const w = peakNanometres(t);
    nearby(spectralShape(w, t), 1);
    assert.ok(spectralShape(w * 0.9, t) < spectralShape(w * 0.98, t));
    assert.ok(spectralShape(w * 1.02, t) > spectralShape(w * 1.1, t));
    nearby(peakNanometres(2 * t), w / 2);
  }
  nearby(peakNanometres(3000), 966, 1);
  nearby(peakNanometres(12000), 241.5, 0.2);
});

test('light curves integrate disk overlap: flat bottom, grazing ingress and a missed transit', () => {
  nearby(transitFlux(0.1, 0), 0.99);
  nearby(transitFlux(0.2, 0.5), 0.96);
  nearby(transitFlux(0.2, 0.8), 0.96);
  nearby(transitFlux(0.2, 1.2), 1);
  nearby(transitFlux(0.2, 1.5), 1);
  nearby(transitFlux(0.2, 1.02), transitFlux(0.2, -1.02));
  assert.ok(transitFlux(0.2, 1) > 0.96 && transitFlux(0.2, 1) < 1);
  nearby(transitFlux(1, 1), 1 - ((2 * Math.PI) / 3 - Math.sqrt(3) / 2) / Math.PI);
  const scene = sceneById('transit');
  assert.match(scene.readout({ radius: 10, impact: 0 }, scene.duration), /אור כעת 100%.*שנמדדה 1%/);
  assert.match(scene.readout({ radius: 10, impact: 1.5 }, scene.duration), /שנמדדה 0%/);
});

function recordingContext() {
  let path = [],
    depth = 0,
    operations = 0;
  const clips = [];
  const check = (...args) => {
    for (const a of args)
      if (typeof a === 'number') assert.ok(Number.isFinite(a), 'Non-finite drawing coordinate');
    operations++;
  };
  const methods = {
    beginPath() {
      path = [];
    },
    moveTo(x, y) {
      check(x, y);
      path.push([x, y]);
    },
    lineTo(x, y) {
      check(x, y);
      path.push([x, y]);
    },
    clip() {
      clips.push(path.slice());
    },
    save() {
      depth++;
    },
    restore() {
      depth--;
      assert.ok(depth >= 0);
    },
    createRadialGradient(...args) {
      check(...args);
      return { addColorStop: check };
    },
    createLinearGradient(...args) {
      check(...args);
      return { addColorStop: check };
    },
  };
  for (const name of [
    'arc',
    'ellipse',
    'fillRect',
    'roundRect',
    'closePath',
    'fill',
    'stroke',
    'rotate',
    'translate',
    'fillText',
    'setLineDash',
  ])
    methods[name] = check;
  return {
    ctx: methods,
    clips,
    get depth() {
      return depth;
    },
    get operations() {
      return operations;
    },
  };
}

test('the actual Earth-facing Moon drawing has the predicted lit area and the correct bright limb', () => {
  const scene = sceneById('lunar-phases');
  for (let phase = 0; phase < 8; phase++) {
    const { ctx, clips } = recordingContext();
    scene.draw(ctx, { phase }, 0);
    const polygon = clips.find((v) => v.length >= 90);
    assert.ok(polygon);
    const doubleArea = polygon.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = polygon[(i + 1) % polygon.length];
      return sum + x * nextY - nextX * y;
    }, 0);
    nearby(Math.abs(doubleArea) / (2 * Math.PI * 88 ** 2), litMoonFraction(phase / 8), 0.001);
    if (phase === 2)
      assert.ok(
        polygon.every(([x]) => x >= 597 - 1e-6),
        'waxing half bright on right',
      );
    if (phase === 6)
      assert.ok(
        polygon.every(([x]) => x <= 597 + 1e-6),
        'waning half bright on left',
      );
  }
});

test('every investigation changes one representable variable and draws its control/baseline endpoints', () => {
  assert.equal(astronomyScenes.length, 7);
  assert.equal(new Set(astronomyScenes.map((s) => s.id)).size, 7);
  for (const scene of astronomyScenes) {
    assert.match(scene.fact.url, /^https:\/\/(?:[^/]+\.)?(?:nasa\.gov|esa\.int)\//);
    assert.ok(scene.modelNote && scene.fact.text && scene.fact.source);
    assert.ok(scene.challenges.length >= 4);
    const signatures = new Set();
    for (const c of scene.challenges) {
      const a = { ...defaults(scene), ...c.setup },
        b = { ...defaults(scene), ...c.target };
      assert.equal(Object.keys(a).filter((k) => a[k] !== b[k]).length, 1, scene.id);
      signatures.add(JSON.stringify([a, b]));
      assert.ok(c.task && c.predict && c.why && c.hint);
      assert.equal(new Set(c.choices).size, c.choices.length);
      assert.ok(Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.choices.length);
      for (const p of [a, b]) {
        for (const control of scene.controls) {
          const v = p[control.id];
          assert.ok(v >= control.min && v <= control.max);
          nearby((v - control.min) / control.step, Math.round((v - control.min) / control.step));
          if (control.options) assert.ok(control.options.some((o) => o.value === v));
        }
        for (const t of [0, scene.duration / 3, scene.duration * 0.5, scene.duration]) {
          const recording = recordingContext();
          scene.draw(recording.ctx, p, t);
          assert.equal(recording.depth, 0);
          assert.ok(recording.operations > 40);
          assert.doesNotMatch(scene.readout(p, t), /NaN|Infinity|undefined/);
        }
      }
    }
    assert.equal(signatures.size, scene.challenges.length, 'distinct comparisons for ' + scene.id);
  }
});

test('dragging a depicted position selects its physical parameter in the shared controller', () => {
  for (let sector = 0; sector < 8; sector++) {
    const angle = (2 * Math.PI * sector) / 8;
    assert.deepEqual(
      sceneById('lunar-phases').gesture(
        (245 - 111 * Math.cos(angle)) / 800,
        (200 + 111 * Math.sin(angle)) / 400,
        {},
      ),
      { phase: sector },
    );
  }
  for (let season = 0; season < 4; season++) {
    const angle = (2 * Math.PI * season) / 4;
    assert.deepEqual(
      sceneById('seasons').gesture(
        (220 + 124 * Math.sin(angle)) / 800,
        (202 - 57 * Math.cos(angle)) / 400,
        {},
      ),
      { season },
    );
  }
  for (const au of [0.5, 1, 1.5, 2, 3, 4])
    assert.deepEqual(sceneById('orbital-periods').gesture((210 + 39 * au) / 800, 201 / 400, {}), { au });
  for (const distance of [1, 4, 8, 12])
    assert.deepEqual(sceneById('light-travel').gesture((82 + 51 * distance) / 800, 177 / 400, {}), {
      distance,
    });
  for (const temp of [3000, 6000, 9000, 12000]) {
    const peakX = 311 + ((peakNanometres(temp) - 180) / 1020) * (749 - 311);
    assert.deepEqual(sceneById('stellar-spectrum').gesture(peakX / 800, 82 / 400, {}), { temp });
  }
  for (const impact of [0, 0.25, 0.5, 1, 1.5])
    assert.deepEqual(sceneById('transit').gesture(202 / 800, (205 - 84 * impact) / 400, {}), { impact });
});
