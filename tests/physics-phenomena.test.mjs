import test from 'node:test';
import assert from 'node:assert/strict';
import { beginMission, commitPrediction, finishComparison, prepared, sceneRecord } from '../science-engine.js';
import {
  phenomenaScenes,
  ropeWave,
  soundPulse,
  mirrorRay,
  directCurrent,
  compassField,
  heliumGas,
  particleAt,
  waterPressure,
  electricForce,
} from '../physics-phenomena.js';
const close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' vs ' + b);
const defaults = (s) => Object.fromEntries(s.controls.map((c) => [c.id, c.value]));

test('a translating periodic wave has v=fλ while a tagged piece of rope oscillates in place', () => {
  for (const f of [0.5, 1, 1.75, 2])
    for (const speed of [2, 3.5, 4]) {
      const w = ropeWave(f, 0.7, 0.31, speed);
      close(w.speed / f, w.wavelength);
      close(w.displacement, ropeWave(f, 0.7 + w.wavelength, 0.31, speed).displacement);
      close(w.displacement, ropeWave(f, 0.7 + speed * 0.23, 0.31 + 0.23, speed).displacement);
      close(w.displacement, ropeWave(f, 0.7, 0.31 + 1 / f, speed).displacement);
      close(ropeWave(f, w.wavelength / 4, 0, speed).displacement, 0.42);
    }
});
test('sound travels a finite distance in a medium, reaches earlier in water and never arrives in a vacuum', () => {
  for (const m of ['air', 'water']) {
    const start = soundPulse(m, 0);
    assert.equal(start.front, 0);
    assert.equal(start.arrived, false);
    const arriving = soundPulse(m, start.arrival, 300);
    close(arriving.front, 300);
    assert.equal(arriving.arrived, true);
    close(soundPulse(m, 0, 400).arrival, 2 * soundPulse(m, 0, 200).arrival);
  }
  close(soundPulse('air', 1, 343).arrival, 1);
  close(soundPulse('water', 1, 1480).arrival, 1);
  assert.ok(soundPulse('water', 0, 300).arrival < soundPulse('air', 0, 300).arrival);
  assert.deepEqual(soundPulse('vacuum', 99), { speed: 0, arrival: null, front: 0, arrived: false });
});
test('reflection preserves tangential direction, reverses the normal component and turns by twice the mirror tilt', () => {
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const bearing = (v) => (Math.atan2(v.y, v.x) * 180) / Math.PI;
  for (let tilt = -20; tilt <= 20; tilt += 5) {
    const ray = mirrorRay(tilt);
    close(Math.hypot(ray.outgoing.x, ray.outgoing.y), 1);
    close(dot(ray.tangent, ray.normal), 0);
    close(dot(ray.incoming, ray.normal), -dot(ray.outgoing, ray.normal));
    close(dot(ray.incoming, ray.tangent), dot(ray.outgoing, ray.tangent));
    close(ray.incidence, ray.reflection);
    close(ray.incidence, 35 + tilt);
    close(bearing(ray.outgoing) - bearing(mirrorRay(0).outgoing), 2 * tilt);
  }
});
test('DC current, resistor power and passed charge obey Ohm’s law including an open switch', () => {
  for (const r of [3, 6, 9, 12]) {
    const s = directCurrent(6, r);
    close(s.current * r, 6);
    close(s.power, 6 * s.current);
    close(s.chargePerSecond, s.current);
    assert.deepEqual(directCurrent(6, r, false), { current: 0, power: 0, chargePerSecond: 0 });
  }
  close(3 * directCurrent(6, 6).chargePerSecond, 3);
});
test('compass follows the vector sum, with westward wire field for an out-of-page current north of the wire', () => {
  const a = compassField(2, 0.02),
    b = compassField(-2, 0.02),
    c = compassField(2, 0.04);
  close(a.east, -20);
  close(a.bearing, -45);
  close(b.bearing, 45);
  close(a.east, 2 * c.east);
  close(compassField(0, 0.02).bearing, 0);
  close(a.magnitude, 20 * Math.SQRT2);
});
test('gas temperature changes molecular kinetic energy linearly and RMS speed by the square root', () => {
  const a = heliumGas(100),
    b = heliumGas(400);
  close(b.meanKineticEnergy / a.meanKineticEnergy, 4);
  close(b.rmsSpeed / a.rmsSpeed, 2);
  assert.equal(Math.round(heliumGas(300).rmsSpeed), 1367);
  for (const T of [100, 300, 600]) {
    const speeds = Array.from({ length: 36 }, (_, i) => particleAt(i, 0, T).speed);
    close(
      Math.sqrt(speeds.reduce((sum, v) => sum + v * v, 0) / speeds.length),
      heliumGas(T).rmsSpeed,
    );
  }
  for (let i = 0; i < 36; i++) {
    const h = particleAt(i, 0.7, 400),
      l = particleAt(i, 1.4, 100);
    close(h.x, l.x);
    close(h.y, l.y);
    close(h.z, l.z);
    const start = particleAt(i,0,300), elapsed = 0.0001, end = particleAt(i,elapsed,300);
    // Convert the three normalized axes to common lengths. A front-only
    // projection would lose the z component and understate these speeds.
    const travel = Math.hypot(468*(end.x-start.x),211*(end.y-start.y),180*(end.z-start.z));
    assert.ok(Math.abs(travel/(elapsed*468*0.00018)-start.speed) < 0.001);
    for (const t of [0, 0.12, 1.63, 7, 30]) {
      const p = particleAt(i, t, 600);
      assert.ok([p.x, p.y, p.z].every(axis => axis >= 0 && axis <= 1));
    }
  }
});

test('sealed helium population evidence counts the points sent to the renderer before and after heating', () => {
  const scene = phenomenaScenes.find(scene => scene.id === 'thermal-particles');
  const population = scene.challenges[3];
  assert.deepEqual([population.setup.temperature, population.target.temperature], [200, 500]);
  assert.ok(population.choices.every(choice => choice.includes('אטומים')));
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ createLinearGradient: () => gradient, createRadialGradient: () => gradient },
    { get(obj, key) { return key in obj ? obj[key] : () => {}; } });
  for (const settings of [population.setup, population.target]) {
    let points;
    scene.draw(ctx, settings, scene.duration, { gpu: { draw(positions) { points = positions; return {}; } } });
    assert.equal(points.length, 36);
    assert.match(population.resultReading(settings), new RegExp(settings.temperature + ' קלווין.*' + points.length + ' אטומי הליום'));
    assert.doesNotMatch(scene.readout(settings, scene.duration), /אטומי הליום/);
  }
  const energy = scene.challenges[2];
  assert.match(energy.resultReading(energy.setup), /פי 1$/);
  assert.match(energy.resultReading(energy.target), /פי 2$/);
});

test('an older helium run resumes the current experiment without resetting a choice, credit, or unfinished adjustment', () => {
  const scene = phenomenaScenes.find(scene => scene.id === 'thermal-particles');
  for (const [phase, prior, resumed] of [
    ['observe', 500, 200], ['tune', 300, 300], ['predict', 250, 500],
    ['reveal', 250, 500], ['result', 250, 500],
  ]) {
    const record = sceneRecord({ discoveries: 1, clean: [0], attempts: 1,
      run: { id: 'earlier-comparison', index: 3, phase, params: { temperature: prior },
        answer: ['reveal', 'result'].includes(phase) ? 1 : null, t: scene.duration, scored: phase === 'result' } });
    const run = beginMission(scene, record);
    assert.equal(run.id, 'earlier-comparison');
    assert.equal(run.phase, phase);
    assert.equal(run.params.temperature, resumed);
    assert.equal(record.discoveries, 1);
    if (phase === 'tune') {
      run.params.temperature = 500;
      assert.ok(prepared(scene, run));
    }
    if (phase === 'predict') assert.ok(commitPrediction(scene, run, 1));
    if (phase === 'reveal') {
      assert.ok(finishComparison(scene, record));
      assert.equal(record.history.at(-1).correct, true);
      assert.equal(record.discoveries, 2);
    }
    if (phase === 'result') {
      assert.equal(finishComparison(scene, record), false);
      assert.equal(record.discoveries, 1);
    }
  }
});
test('pressure readout reports gauge pressure and scales with both depth and density', () => {
  close(waterPressure(0), 0);
  close(waterPressure(1), 9810);
  close(waterPressure(12) / waterPressure(4), 3);
  close(waterPressure(4, 800) / waterPressure(4), 0.8);
  close(waterPressure(6), 58860);
});
test('Coulomb force reverses sign, obeys inverse square and is symmetric under interchange', () => {
  const at1 = electricForce(1, 1, 1);
  close(at1, 0.0089875517923);
  close(electricForce(1, -1, 1), -at1);
  close(electricForce(1, 1, 0.5) / at1, 4);
  close(electricForce(1, -1, 0.75) / electricForce(1, -1, 1.5), 4);
  close(electricForce(-1, 1, 1.5), electricForce(1, -1, 1.5));
  close(electricForce(0, 1, 1), 0);
});

function validateValue(control, v) {
  assert.equal(typeof v, 'number');
  assert.ok(v >= control.min && v <= control.max, control.id + ': ' + v);
  if (control.options) assert.ok(control.options.some((o) => o.value === v));
  close((v - control.min) / control.step, Math.round((v - control.min) / control.step));
}
test('all eight scenes provide five reachable baseline-to-target investigations with observable results', () => {
  assert.equal(phenomenaScenes.length, 8);
  assert.equal(new Set(phenomenaScenes.map((s) => s.id)).size, 8);
  for (const s of phenomenaScenes) {
    assert.ok(s.controls.length >= 1 && s.controls.length <= 2);
    assert.equal(s.challenges.length, 5, s.id);
    assert.ok(s.duration >= 2 && s.duration <= 9);
    assert.match(s.fact.url, /^https:\/\/openstax\.org\/books\//);
    const scenarios = new Set();
    for (const c of s.challenges) {
      const a = { ...defaults(s), ...c.setup },
        b = { ...a, ...c.target };
      assert.notDeepEqual(a, b, s.id);
      assert.ok([2, 3].includes(c.choices.length));
      assert.ok(Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.choices.length);
      assert.equal(new Set(c.choices).size, c.choices.length);
      for (const k of ['task', 'predict', 'why', 'hint']) assert.match(c[k], /[א-ת]/);
      scenarios.add(JSON.stringify([a, b]));
      for (const control of s.controls) {
        validateValue(control, a[control.id]);
        validateValue(control, b[control.id]);
      }
      for (const t of [0, s.duration / 2, s.duration])
        for (const p of [a, b]) assert.doesNotMatch(s.readout(p, t), /NaN|undefined|Infinity/);
    }
    assert.equal(scenarios.size, 5, s.id);
    if (s.gesture)
      for (const [x, y] of [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
        [0.875, 0.15],
      ]) {
        const updates = s.gesture(x, y, defaults(s));
        for (const [key, v] of Object.entries(updates))
          validateValue(
            s.controls.find((c) => c.id === key),
            v,
          );
      }
  }
});

test('the real canvas instructions remain finite and visibly change for each proposed experiment', () => {
  function renderScene(s, p, t) {
    const log = [];
    let stack = 0;
    const gradient = {
      addColorStop(offset, color) {
        assert.ok(offset >= 0 && offset <= 1);
        log.push(['stop', offset, color]);
      },
    };
    const ctx = new Proxy(
      {},
      {
        get(target, key) {
          if (key in target) return target[key];
          return (...args) => {
            for (const v of args)
              if (typeof v === 'number') assert.ok(Number.isFinite(v), s.id + ': ' + String(key));
            if (key === 'save') stack++;
            if (key === 'restore') {
              stack--;
              assert.ok(stack >= 0, s.id);
            }
            if (key === 'arc') assert.ok(args[2] >= 0, s.id);
            log.push([key, ...args]);
            if (key === 'createRadialGradient' || key === 'createLinearGradient') return gradient;
          };
        },
        set(target, key, value) {
          target[key] = value;
          log.push([key, typeof value === 'object' ? 'gradient' : value]);
          return true;
        },
      },
    );
    s.draw(ctx, p, t);
    assert.equal(stack, 0, s.id);
    return JSON.stringify(log);
  }
  for (const s of phenomenaScenes)
    for (const c of s.challenges) {
      const a = { ...defaults(s), ...c.setup },
        b = { ...a, ...c.target };
      const base = renderScene(s, a, 1.13),
        experiment = renderScene(s, b, 1.13);
      assert.notEqual(base, experiment, s.id + ' did not depict its intervention');
      renderScene(s, b, 0);
      renderScene(s, b, s.duration);
    }
});
