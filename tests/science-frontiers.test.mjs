import test from 'node:test';
import assert from 'node:assert/strict';
import {
  frontierPhysics,
  frontierAstronomy,
  collisionValues,
  floatValues,
  meltValues,
  photoValues,
  particleAt,
  planets,
  solarValues,
} from '../science-frontiers.js';

const scenes = [...frontierPhysics, ...frontierAstronomy];
const byId = (id) => scenes.find((s) => s.id === id);
const close = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} differs from ${b} by more than ${tol}`);
const configured = (scene, c) =>
  Object.assign(Object.fromEntries(scene.controls.map((k) => [k.id, k.value])), c.setup, c.target);
const answer = (s, i) => s.challenges[i].choices[s.challenges[i].answer];

test('cart faces touch exactly once or remain coupled; momentum and restitution agree', () => {
  for (const mass of [0.5, 1, 2])
    for (const stick of [0, 1]) {
      const p = { mass, stick },
        contact = collisionValues(p, 1.6);
      close(contact.centerA + 27, contact.centerB - 27);
      for (const t of [0, 0.3, 1.59, 1.6, 1.61, 2.8, 5]) {
        const r = collisionValues(p, t);
        close(r.va + mass * r.vb, 1);
        close(r.momentum, 1);
        assert.ok(r.centerB - r.centerA >= 54 - 1e-8);
        assert.ok(r.centerA - 27 >= 72 && r.centerB + 27 <= 735);
        if (t < 1.6) {
          close(r.va, 1);
          close(r.vb, 0);
          close(r.kinetic, 0.5);
          assert.ok(r.centerB - r.centerA > 54);
        } else if (stick) {
          close(r.va, r.vb);
          close(r.centerB - r.centerA, 54);
          close(r.kinetic, 0.5 / (1 + mass));
        } else {
          close(r.vb - r.va, 1);
          close(r.kinetic, 0.5);
        }
      }
      const before = collisionValues(p, 1.6 - 1e-8),
        after = collisionValues(p, 1.6 + 1e-8);
      close(before.centerA, after.centerA, 2e-6);
      close(before.centerB, after.centerB, 2e-6);
    }
});

test('all fluid/block pairs settle to the Archimedean displacement or the supported floor', () => {
  const g = 9.81,
    volume = 0.15 ** 3;
  for (const block of [600, 900, 1100])
    for (const fluid of [1000, 1200]) {
      const p = { block, fluid },
        release = floatValues(p, 0),
        result = floatValues(p, 5);
      close(release.sub, 0);
      close(release.v, 0);
      assert.ok(!release.bottom);
      close(result.weight, block * volume * g);
      close(result.sub, Math.min(1, block / fluid), 1e-5);
      close(result.buoyant, fluid * volume * g * result.sub);
      close(result.buoyant + result.normal, result.weight, 5e-5);
      close(result.v, 0, 2e-5);
      assert.equal(result.bottom, block > fluid);
      if (block > fluid) {
        close(result.y, 0.48);
        assert.ok(result.normal > 0);
      } else {
        close(result.y, (0.15 * block) / fluid, 2e-6);
        close(result.normal, 0);
      }
      for (let frame = 0; frame <= 50; frame++) {
        const s = floatValues(p, frame / 10);
        assert.ok(s.y <= 0.48 && s.sub >= 0 && s.sub <= 1);
        if (!s.bottom) close(s.normal, 0);
      }
    }
});

test('all permitted heating powers, masses and times close both energy and volume balances', () => {
  const H = 333500,
    C = 4186,
    area = 0.08 * 0.075;
  for (const mass of [50, 100, 200])
    for (const power of [40, 80, 100]) {
      const p = { mass, power },
        initial = meltValues(p, 0);
      assert.equal(initial.phase, 'ice');
      close(initial.temperature, 0);
      close(initial.liquidMass, 0);
      let prev = initial;
      for (let i = 0; i <= 120; i++) {
        const t = i / 20,
          r = meltValues(p, t);
        close(r.liquidMass + r.iceMass, mass / 1000);
        close(r.liquidMass * H + r.liquidMass * C * r.temperature, power * t * 60, 1e-8);
        const immersed = Math.max(0, Math.min(r.side, r.waterLevel - r.iceBottom));
        close(area * r.waterLevel - r.side ** 2 * immersed, r.liquidMass / 1000, 1e-12);
        close(r.side ** 3 * 917, r.iceMass);
        assert.ok(
          r.iceBottom >= 0 &&
            r.temperature >= 0 &&
            r.temperature < 100 &&
            r.fraction >= 0 &&
            r.fraction <= 1,
        );
        assert.ok(r.temperature >= prev.temperature - 1e-9 && r.fraction >= prev.fraction - 1e-9);
        if (r.iceBottom > 0) close(1000 * r.side ** 2 * immersed, r.iceMass);
        if (r.iceMass > 1e-9 && r.liquidMass > 0) {
          assert.equal(r.phase, 'mixture');
          close(r.temperature, 0);
        }
        if (r.temperature > 0) {
          assert.equal(r.phase, 'water');
          close(r.fraction, 1);
        }
        prev = r;
      }
      const end = meltValues(p, 6);
      assert.equal(end.phase, power * 360 >= (H * mass) / 1000 ? 'water' : 'mixture');
      assert.ok(
        byId('melting')
          .readout(p, 6)
          .includes(String(Number((end.liquidMass * 1000).toFixed(1)))),
      );
    }
  close(meltValues({ mass: 50, power: 100 }, 6).temperature, 92.33158146201625);
});

test('photon energy, threshold, arrival counts and same-face photoemission agree', () => {
  const h = 6.62607015e-34,
    c = 299792458,
    e = 1.602176634e-19;
  for (const [color, lambda] of [650, 540, 440].entries())
    for (const rate of [2, 4, 6]) {
      const p = { color, rate },
        E = (h * c) / (e * lambda * 1e-9),
        available = Math.max(0, E - 2.5);
      for (const t of [0, 0.35, 0.699, 0.7, 0.7 + 1 / rate, 2.3, 4]) {
        const model = photoValues(p, t);
        close(model.ev, E, 5e-6);
        close(model.kinetic, available, 5e-6);
        let arrivals = 0;
        for (let j = 0; j <= 30; j++) if (j / rate + 0.7 <= t + 1e-9) arrivals++;
        assert.equal(model.arrivals, arrivals);
        assert.equal(model.count, color === 2 ? arrivals : 0);
      }
      const inbound = particleAt(p, 0, 0.69);
      assert.equal(inbound.kind, 'photon');
      assert.ok(inbound.x < 410);
      if (color === 2) {
        const first = particleAt(p, 0, 0.7),
          later = particleAt(p, 0, 0.8);
        assert.equal(first.kind, 'electron');
        assert.ok(first.x <= 410 && later.x < first.x);
      } else assert.equal(particleAt(p, 0, 0.71), null);
      assert.equal(particleAt(p, 1, 0), null);
    }
});

// The NASA Planetary Fact Sheet (Ratio to Earth), equatorial diameter and
// distance rows, in order from the Sun. These checks deliberately use a
// different representation from the atlas model.
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html
test('planetary data, disk scale, distance scale, scan endpoints and drag selection match NASA', () => {
  const milliearth = [383, 949, 1000, 532, 11210, 9450, 4010, 3880];
  const milliAU = [387, 723, 1000, 1520, 5200, 9570, 19170, 30180];
  const atlas = byId('solar-atlas');
  const earth = solarValues(2, 4),
    pixelsPerAU = earth.markerX - earth.sunX;
  assert.equal(planets.length, 8);
  for (let i = 0; i < 8; i++) {
    const v = solarValues(i, 4);
    close(v.ratio * 1000, milliearth[i]);
    close(v.au * 1000, milliAU[i]);
    close(v.radius / earth.radius, milliearth[i] / 1000);
    close(v.earthRadius, earth.radius);
    close((v.markerX - v.sunX) / pixelsPerAU, milliAU[i] / 1000);
    close(solarValues(i, 0).scanX, v.sunX);
    close(solarValues(i, 2).scanX, (v.markerX + v.sunX) / 2);
    close(v.scanX, v.markerX);
    assert.deepEqual(atlas.gesture(v.markerX / 800, 319 / 400), { planet: i });
    assert.ok(atlas.readout({ planet: i }, 4).includes(String(v.au)));
    assert.ok(atlas.readout({ planet: i }, 4).includes(String(v.ratio)));
  }
  assert.deepEqual(atlas.gesture(0.5, 0.2), {});
});

test('all 20 predictions have distinct reachable setups and the declared answer is borne out at the endpoint', () => {
  const expected = {
    collision: ['ביחד', 'שמאלה', 'תיעצר', 'תקטן'],
    buoyancy: ['הקובייה הכבדה מההרצה השנייה', 'מונחת על קרקעית המכל', 'תצוף עם חלק מעל פני התמיסה', 'יותר מחצי'],
    melting: ['יישאר באפס מעלות צלזיוס', 'פי שניים קרח', 'רק מים, חמים מאפס מעלות', 'בראשון, עם 50 גרם'],
    photons: ['כחול', 'המונה יישאר על אפס', 'מספר האלקטרונים המשתחררים', 'ייפסק'],
    'solar-atlas': ['של צדק', 'הקוטר קטן והמרחק גדל', 'נוגה', 'נפטון'],
  };
  const outcomes = {
    collision: (p, t) => collisionValues(p, t),
    buoyancy: (p, t) => floatValues(p, t),
    melting: (p, t) => meltValues(p, t),
    photons: (p, t) => photoValues(p, t),
    'solar-atlas': (p, t) => solarValues(p.planet, t),
  };
  const observed = {
    collision: [
      (a, b) => b.va === b.vb,
      (a, b) => b.va < 0,
      (a, b) => b.va === 0,
      (a, b) => b.va < a.va,
    ],
    buoyancy: [
      (a, b) => b.sub > a.sub,
      (a, b) => b.bottom,
      (a, b) => !b.bottom && b.sub < 1,
      (a, b) => b.sub > 0.5,
    ],
    melting: [
      (a, b) => b.iceMass > 0 && b.temperature === 0,
      (a, b) => Math.abs(b.liquidMass / a.liquidMass - 2) < 1e-9,
      (a, b) => b.phase === 'water' && b.temperature > 0,
      (a, b) => a.temperature > b.temperature,
    ],
    photons: [
      (a, b) => a.count === 0 && b.count > 0,
      (a, b) => b.count === 0,
      (a, b) => b.count > a.count && a.ev === b.ev,
      (a, b) => a.count > 0 && b.count === 0,
    ],
    'solar-atlas': [
      (a, b) => b.radius > b.earthRadius,
      (a, b) => b.radius < a.radius && b.au > a.au,
      (a, b) => Math.abs(b.ratio - 1) < Math.abs(a.ratio - 1),
      (a, b) => b.au > a.au,
    ],
  };
  for (const scene of scenes)
    for (const [i, ch] of scene.challenges.entries()) {
      const target = configured(scene, ch),
        t = scene.duration;
      assert.notDeepEqual(target, ch.setup);
      for (const knob of scene.controls) {
        for (const p of [ch.setup, target]) {
          assert.ok(
            knob.options.some((option) => option.value === p[knob.id]),
            scene.id + ' control ' + knob.id,
          );
        }
      }
      assert.equal(answer(scene, i), expected[scene.id][i]);
      assert.ok(
        observed[scene.id][i](outcomes[scene.id](ch.setup, t), outcomes[scene.id](target, t)),
        scene.id + ' ' + i,
      );
      assert.doesNotMatch(scene.readout(target, t), /undefined|NaN|Infinity/);
    }
});

function drawing(scene, params, t) {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy(
    { createLinearGradient: () => gradient, createRadialGradient: () => gradient },
    {
      get(obj, key) {
        return key in obj ? obj[key] : (...args) => calls.push([key, ...args]);
      },
    },
  );
  scene.draw(ctx, params, t);
  for (const call of calls)
    for (const value of call.slice(1)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), scene.id + ' ' + call[0]);
    }
  return calls;
}

test('rendered apparatus uses touching bumper faces, square cube, phase labels and correctly labeled magnification', () => {
  const collision = byId('collision');
  const rectangles = drawing(collision, { mass: 2, stick: 1 }, 1.6).filter(
    (c) => c[0] === 'roundRect' && c[3] === 54,
  );
  assert.equal(rectangles.length, 2);
  close(rectangles[0][1] + 54, rectangles[1][1]);
  const floating = drawing(byId('buoyancy'), { block: 1100, fluid: 1000 }, 5);
  const cube = floating.find((c) => c[0] === 'roundRect' && c[3] === c[4]);
  assert.ok(cube);
  close(cube[2] + cube[4], 350);
  const labels = (p, t) =>
    drawing(byId('melting'), p, t)
      .filter((c) => c[0] === 'fillText')
      .map((c) => c[1]);
  assert.ok(labels({ mass: 50, power: 100 }, 0).includes('קרח'));
  assert.ok(labels({ mass: 200, power: 40 }, 6).includes('קרח ומים'));
  assert.ok(labels({ mass: 50, power: 100 }, 6).includes('מים'));
  const atlas = byId('solar-atlas');
  for (let i = 0; i < 8; i++) {
    const v = solarValues(i, 4),
      calls = drawing(atlas, { planet: i }, 4),
      baseY = i < 4 ? 218 : 153;
    const arc = (x, y, r) =>
      calls.some((c) => c[0] === 'arc' && c[1] === x && c[2] === y && Math.abs(c[3] - r) < 1e-9);
    assert.ok(arc(248, baseY, v.earthRadius));
    assert.ok(arc(512, baseY, v.radius));
    if (i < 4) {
      assert.ok(calls.some((c) => c[0] === 'fillText' && c[1].includes('פי 5')));
      assert.ok(arc(248, 137, 5 * v.earthRadius));
      assert.ok(arc(512, 137, 5 * v.radius));
    }
    for (const au of [0, 10, 20, 30])
      assert.ok(calls.some((c) => c[0] === 'fillText' && c[1] === String(au) && c[3] === 344));
  }
});
