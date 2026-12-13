import test from 'node:test';
import assert from 'node:assert/strict';
import { instrumentData } from '../physics-instrument-data.js';
import { benchModels } from '../physics-bench-models.js';
import { physicsInstruments } from '../physics-instruments.js';
import { commitPrediction, finishComparison, sceneRecord, scienceChoiceOrder } from '../science-engine.js';
import { scienceVoice } from '../science-narration.js';

// The instrument's reported quantity at the end of a run, checked independently from the simulation.
const reference = {
  'spring-scale': (p) => (100 * p.force) / p.stiffness,
  'gear-train': (p) => (20 * p.rpm) / p.teeth,
  'friction-brake': (p) => p.speed ** 2 / (2 * 9.81 * p.friction),
  'pendulum-clock': (p) => 2 * Math.PI * Math.sqrt(p.length / p.gravity),
  'pulley-lift': (p) => p.weight / p.strands,
  'echo-ranging': (p) => (2 * p.distance) / p.sound,
  'refraction-tank': (p) =>
    (180 / Math.PI) * Math.asin(Math.sin((p.angle * Math.PI) / 180) / p.index),
  'converging-lens': (p) => 1 / (1 / p.focal - 1 / p.object),
  'tuning-beats': (p) => p.difference,
  'mixing-cups': (p) => 20 + (60 * p.hot) / (p.hot + p.cold),
  'gas-piston': (p) => (100 * (p.temp / 300) * 2) / p.volume,
  'parallel-branches': (p) => p.voltage / p.resistor,
  'capacitor-charge': (p) => 6 - 6 * Math.exp(-4 / ((p.resistance * 1000 * p.capacitance) / 1000)),
};
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);
const rounded = (number) => Number(number.toFixed(2));
const sample = (func, p, t = 4) => benchModels[func](p, t);

for (const scene of physicsInstruments) {
  test(`${scene.id}: both controls, the measured quantity, drawing and eight predictions agree`, () => {
    const [primary, secondary] = scene.controls;
    for (const a of primary.options)
      for (const b of secondary.options) {
        const p = { [primary.id]: a.value, [secondary.id]: b.value };
        const reading = scene.readout(p, scene.duration);
        assert.equal(Number(reading.match(/[\d.]+/)[0]), rounded(reference[scene.id](p)));
        for (const t of [0, 1.37, scene.duration]) {
          const shown = [];
          const gradient = { addColorStop() {} };
          const ctx = new Proxy(
            {
              createLinearGradient: () => gradient,
              createRadialGradient: () => gradient,
              fillText: (value) => shown.push(value),
            },
            {
              get: (obj, key) =>
                key in obj
                  ? obj[key]
                  : (...args) => {
                      assert.ok(
                        args.filter((x) => typeof x === 'number').every(Number.isFinite),
                        `${scene.id} draws a non-finite ${key} at ${t}`,
                      );
                    },
            },
          );
          scene.draw(ctx, p, t);
          if (scene.id === 'gear-train') {
            const inputs = t * p.rpm / 60;
            const outputs = inputs * 20 / p.teeth;
            const odometers = shown.filter(label => label.startsWith('סיבובים שלמים'));
            assert.deepEqual(odometers.map(label => Number(label.split(' ').at(-1))),
              [Math.floor(inputs), Math.floor(outputs)]);
          }
          assert.ok(
            shown.some((label) => scene.readout(p, t).startsWith(label)),
            `${scene.id} has no matching visual measurement`,
          );
          const instrumentLabels = shown.slice(0, -2);
          shown.length = 0;
          scene.drawObservation(ctx, p, t);
          assert.ok(shown.length > 0, `${scene.id} needs a readable instrument`);
          assert.deepEqual(shown, instrumentLabels, 'the reading task keeps the instrument and hides the two summary rows');
          if (scene.id === 'pendulum-clock') {
            assert.ok(shown.includes('זמן מחזור') && shown.includes(rounded(reference[scene.id](p)) + ' שנ׳'));
          }
        }
      }
    assert.equal(scene.challenges.length, 8);
    scene.challenges.forEach((c, i) => {
      assert.equal(new Set(c.choices).size, c.choices.length, 'two identical predictions');
      const before = reference[scene.id](c.setup),
        after = reference[scene.id]({ ...c.setup, ...c.target });
      if (c.kind === 'mystery') {
        assert.equal(Number(c.observation.match(/[\d.]+/)[0]), rounded(after));
        assert.equal(
          c.choices[c.answer],
          primary.options.find((o) => o.value === c.target[primary.id]).label,
        );
      } else if ((i === 2 || i === 4) && instrumentData[scene.id].predictions?.[i]?.type !== 'comparison')
        assert.equal(Number.parseFloat(c.choices[c.answer]), rounded(after));
      else assert.equal(c.answer, after > before ? 0 : after < before ? 1 : 2);
    });
  });
}

test('the practical question on each bench uses the settings described in its story', () => {
  // These are the two physical settings named or assumed by the authored task and hint.
  const sceneSettings = {
    'spring-scale': [4, 120], 'gear-train': [20, 60], 'friction-brake': [4, 0.6],
    'pendulum-clock': [1, 9.81], 'pulley-lift': [2, 80], 'echo-ranging': [100, 5000],
    'refraction-tank': [40, 1.6], 'converging-lens': [30, 15], 'tuning-beats': [2, 1],
    'mixing-cups': [200, 400], 'gas-piston': [2, 360], 'parallel-branches': [6, 9],
    'capacitor-charge': [2, 2],
  };
  for (const scene of physicsInstruments) {
    const flight = scene.challenges[4], params = { ...flight.setup, ...flight.target };
    assert.deepEqual(scene.controls.map(control => params[control.id]), sceneSettings[scene.id], scene.id);
    assert.ok(flight.predict.endsWith('?') && flight.predict !== scene.challenges[2].predict, scene.id);
    assert.ok(flight.hint && flight.hint !== scene.challenges[2].hint, scene.id);
  }
});

test('practical answers occupy different buttons while stored predictions keep their original value', () => {
  const positions = [0, 0, 0];
  for (const scene of physicsInstruments) {
    const index = 4, challenge = scene.challenges[index], order = scienceChoiceOrder(challenge);
    assert.deepEqual([...order].sort(), [0,1,2]);
    assert.equal(challenge.answer, 1, 'legacy optimal value was the middle dial setting');
    positions[order.indexOf(challenge.answer)]++;
    const prompt = scienceVoice({area:'physics', scene, run:{index, phase:'predict'}});
    const options = order.map(i => challenge.choices[i]);
    const spoken = prompt.text.split(/אפשרות (?:ראשונה|שנייה|שלישית)\. /u).slice(1).map(label => label.trim().replace(/\.$/u, ''));
    if (instrumentData[scene.id].predictions?.[index]?.type === 'comparison') {
      assert.deepEqual(spoken, options);
    } else {
      assert.deepEqual(spoken.map(Number.parseFloat), options.map(Number.parseFloat));
    }

    const params = { ...challenge.setup, ...challenge.target };
    for (const choice of order) {
      const live = {index, phase:'predict', params};
      assert.ok(commitPrediction(scene, live, choice));
      assert.equal(live.answer, choice);
      // A legacy in-progress reveal holds the same numeric choice token.
      const restored = sceneRecord({run:{id:'prior-flight', index, phase:'reveal', answer:choice, t:scene.duration}});
      assert.ok(finishComparison(scene, restored));
      assert.equal(restored.history.at(-1).correct, choice === 1);
    }
  }
  assert.ok(positions.every(count => count >= 4));
});

test('capacitor predictions compare voltmeters at four seconds and preserve the actual readings', () => {
  const scene = physicsInstruments.find(scene => scene.id === 'capacitor-charge');
  const cases = [
    { index: 2, volts: [3.79, 5.89], answer: 0 },
    { index: 4, volts: [5.19, 3.79], answer: 1 },
  ];
  for (const { index, volts, answer } of cases) {
    const question = scene.challenges[index];
    const readings = [question.setup, { ...question.setup, ...question.target }].map(params =>
      Number(benchModels[scene.id](params, 4).voltage.toFixed(2)));
    assert.deepEqual(readings, volts);
    assert.equal(question.answer, answer);
    assert.match(question.choices[answer], volts[1] > volts[0] ? /גבוה/ : /נמוך/);
  }
});

test('transients, measurement availability and inverse quantities have physically plausible reference points', () => {
  close(sample('spring-scale', { force: 4, stiffness: 80 }, 1).extension, 2.5);
  const gear = sample('gear-train', { teeth: 40, rpm: 30 }, 1);
  close(gear.inputAngle, Math.PI);
  close(gear.outputAngle, -Math.PI / 2);
  const sled = sample('friction-brake', { speed: 4, friction: 0.4 });
  close(sled.speed, 0);
  close(sled.stopTime, 4 / (0.4 * 9.81));
  const pendulum = { length: 1, gravity: 9.81 },
    model = sample('pendulum-clock', pendulum, 0);
  close(sample('pendulum-clock', pendulum, model.period / 4).angle, 0);
  const hoist = sample('pulley-lift', { strands: 4, weight: 80 }, 2);
  close(hoist.pull * hoist.rope, 80 * hoist.height);
  const sonar = { distance: 100, sound: 340 },
    echo = physicsInstruments.find((s) => s.id === 'echo-ranging');
  const returnTime = echo.audioArrival(sonar);
  close(sample('echo-ranging', sonar, returnTime / 2).x, 100);
  close(sample('echo-ranging', sonar, returnTime).x, 0);
  assert.match(echo.readout(sonar, 0), /ממתינות/);
  assert.match(echo.readout(sonar, 4), /זמן חזרת ההד/);
  const wave = sample('tuning-beats', { difference: 2, amplitude: 0.25 }, 0.25);
  close(wave.minimum, 0.75);
  close(wave.now, 0.75);
  close(wave.envelope(0.5), 1.25);
  const mix = physicsInstruments.find((s) => s.id === 'mixing-cups'),
    masses = { hot: 400, cold: 200 };
  assert.match(mix.readout(masses, 0), /ריק/);
  const cups = sample('mixing-cups', masses, 1);
  close(cups.hotLeft + cups.coldLeft + cups.mixed, 600);
  close(cups.temperature, 60);
  close(sample('gas-piston', { volume: 4, temp: 300 }, 1.5).current, 3);
  const parallel = sample('parallel-branches', { resistor: 3, voltage: 6 });
  close(parallel.lower, 1);
  close(parallel.total, 3);
  close(
    sample('capacitor-charge', { resistance: 2, capacitance: 0.5 }, 1).voltage / 6,
    1 - 1 / Math.E,
  );
});

test('piston particles cross a smaller chamber more often at constant temperature', () => {
  const piston = benchModels['gas-piston'];
  for (const volume of [1, 2, 4]) {
    const params = { volume, temp: 300 };
    const start = piston(params, 0), stop = piston(params, 3), later = piston(params, 3.5);
    close(start.verticalClock, 0);
    close(stop.current, volume);
    // The same flight covers the same vertical distance in all three chambers.
    close((later.verticalClock - stop.verticalClock) * volume, 1);
    close(later.pressure * later.current, 200);
    assert.ok(Math.abs(stop.verticalClock - piston(params, 2.99999).verticalClock) < 0.00003);
  }
});
