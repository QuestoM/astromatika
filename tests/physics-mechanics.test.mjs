import test from 'node:test';
import assert from 'node:assert/strict';
import { mechanicsModels, mechanicsScenes } from '../physics-mechanics.js';

const { coastSample, sledSample, dropSample, rampSample, leverSample } = mechanicsModels;
const close = (actual, expected, tolerance = 1e-8) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} differs from ${expected} by more than ${tolerance}`,
  );
const scene = (id) => mechanicsScenes.find((s) => s.id === id);
const selected = (s, index) => s.challenges[index].choices[s.challenges[index].answer];
const direction = (x) => Math.sign(Math.abs(x) < 1e-10 ? 0 : x);

test('a finite pulse creates equal position increments only after thrust stops', () => {
  close(coastSample(1, 0.5).distance, 0.1);
  close(coastSample(1, 0.5).speed, 0.4);
  close(coastSample(1, 1).distance, 0.4);
  close(coastSample(1, 2).distance, 1.2);
  for (const duration of [0, 0.5, 1, 1.5, 2]) {
    for (let mark = duration; mark < 5; mark += 0.5) {
      const a = coastSample(duration, mark),
        b = coastSample(duration, mark + 0.5);
      close(a.speed, b.speed);
      close(b.distance - a.distance, 0.5 * a.speed);
      close(a.acceleration, 0);
    }
    if (duration) {
      close(
        coastSample(duration, duration - 1e-7).distance,
        coastSample(duration, duration + 1e-7).distance,
        1e-6,
      );
    }
  }
  const s = scene('inertia'),
    c = s.challenges;
  assert.equal(selected(s, 0), 'במהירות קבועה');
  close(coastSample(c[0].target.pulse, 4).speed, 0.8);
  assert.equal(selected(s, 1), 'תגדל פי שניים');
  close(coastSample(c[1].target.pulse, 5).speed / coastSample(c[1].setup.pulse, 5).speed, 2);
  assert.equal(selected(s, 2), 'יקטנו');
  assert.ok(coastSample(c[2].target.pulse, 3).speed < coastSample(c[2].setup.pulse, 3).speed);
  assert.equal(selected(s, 3), '2.4 מטרים');
  close(coastSample(c[3].target.pulse, 5).distance - coastSample(c[3].target.pulse, 3).distance, 2.4);
  assert.equal(selected(s, 4), 'תישאר במקומה');
  close(coastSample(c[4].target.pulse, 5).distance, 0);
});

test('mass and force experiments satisfy independent momentum and work checks', () => {
  for (const m of [1, 2, 3, 4])
    for (const f of [0, 1, 2, 3, 4])
      for (const t of [0, 0.25, 1, 2]) {
        const r = sledSample(f, m, t);
        close(m * r.speed, f * t);
        close(f * r.distance, 0.5 * m * r.speed ** 2);
      }
  const s = scene('force-mass'),
    out = (p) => sledSample(p.force, p.mass, 2),
    ref = out({ force: 2, mass: 2 });
  assert.ok(out(s.challenges[0].target).distance > ref.distance);
  assert.equal(selected(s, 0), 'גלשן הניסוי');
  close(out(s.challenges[1].target).acceleration / out(s.challenges[1].setup).acceleration, 0.25);
  assert.equal(selected(s, 1), 'תקטן לרבע');
  close(out(s.challenges[2].target).distance, ref.distance);
  assert.equal(selected(s, 2), 'המרחקים יהיו שווים');
  close(out(s.challenges[3].target).distance, 4);
  assert.equal(selected(s, 3), '4 מטרים');
  close(out(s.challenges[4].target).distance, 0);
  assert.equal(selected(s, 4), 'רק גלשן הניסוי באפס');
});

// Separate numerical integration of m dv/dt = mg - k v². Locate the ground event
// by interpolation between steps, independently of the closed form used in the app.
function integrateDrop(h, k) {
  const dt = 0.0001,
    m = 0.005,
    g = 9.8;
  let position = h,
    v = 0,
    t = 0;
  while (position > 0 && t < 5) {
    const a = g - (k * v * v) / m;
    const vhalf = v + 0.5 * a * dt;
    const next = position - vhalf * dt;
    if (next <= 0) return t + (dt * position) / (position - next);
    position = next;
    v += (g - (k * vhalf * vhalf) / m) * dt;
    t += dt;
  }
  throw Error('reference drop did not reach the floor');
}
test('release from rest with quadratic drag, vacuum limit and settled bodies', () => {
  for (const h of [1, 2, 3])
    for (const k of [0, 0.0009, 0.0108]) {
      const initial = dropSample(h, k, 0);
      close(initial.height, h);
      close(initial.speed, 0);
      close(initial.impactTime, integrateDrop(h, k), 0.00001);
      assert.ok(initial.impactTime < 3);
      let previous = h;
      for (let t = 0; t <= 3; t += 0.025) {
        const current = dropSample(h, k, t);
        assert.ok(current.height <= previous + 1e-9 && current.height >= 0);
        previous = current.height;
        if (current.landed) {
          close(current.height, 0);
          close(current.speed, 0);
        }
      }
    }
  const s = scene('free-fall');
  const times = (p) => [
    dropSample(p.height, p.air ? 0.0108 : 0, 0).impactTime,
    dropSample(p.height, p.air ? 0.0009 : 0, 0).impactTime,
  ];
  const a = times(s.challenges[0].target);
  close(a[0], a[1]);
  assert.equal(selected(s, 0), 'שניהם יחד');
  const b = times(s.challenges[1].target);
  assert.ok(b[1] < b[0]);
  assert.equal(selected(s, 1), 'הדף המקומט');
  const third = s.challenges[2];
  close(...times(third.target));
  assert.ok(times(third.target)[0] > times(third.setup)[0]);
  assert.equal(selected(s, 2), 'שניהם יתארכו ויישארו שווים');
  const gap = (p) => times(p)[0] - times(p)[1];
  assert.ok(gap(s.challenges[3].target) > gap(s.challenges[3].setup));
  assert.equal(selected(s, 3), 'יגדל');
  const fifth = s.challenges[4];
  close(times(fifth.target)[0] / times(fifth.setup)[0], Math.SQRT2);
  assert.equal(selected(s, 4), 'גדל, אבל פחות מפי שניים');
});

test('the drop chamber draws both papers and their equally timed traces on its physical ruler', () => {
  const chamber = scene('free-fall');
  function draw(height, air, t) {
    const bodies = [], dots = [], labels = [];
    const ctx = new Proxy({
      createLinearGradient: () => ({ addColorStop() {} }),
      translate: (x, y) => bodies.push({x, y}),
      arc: (x, y) => dots.push({x, y}),
      fillText: (value, x, y) => labels.push({value, y}),
    }, { get: (target, key) => key in target ? target[key] : () => {} });
    chamber.draw(ctx, {height, air}, t);
    const floor = labels.find(label => label.value === '0 מ׳').y;
    const oneMeter = floor - labels.find(label => label.value === '1 מ׳').y;
    assert.equal(bodies.length, 2);
    for (const [lane, body] of bodies.entries()) {
      const k = air ? [0.0108, 0.0009][lane] : 0;
      const model = dropSample(height, k, t);
      close((floor - body.y) / oneMeter, model.height);
      const trail = dots.filter(point => point.x === body.x);
      const times = Array.from({ length: Math.floor((t + 1e-8) / 0.2) }, (_, i) => (i + 1) * 0.2)
        .filter(at => at < model.impactTime);
      assert.equal(trail.length, times.length);
      trail.forEach((point, i) => close((floor - point.y) / oneMeter, dropSample(height, k, times[i]).height));
    }
    return { floor, oneMeter, labels };
  }
  const elapsed = 0.6;
  const air = draw(3, 1, elapsed);
  const vacuum = draw(3, 0, elapsed);
  const landed = draw(1, 1, 3);
  assert.equal(vacuum.oneMeter, air.oneMeter);
  assert.equal(landed.oneMeter, air.oneMeter);
  assert.equal(landed.floor, air.floor);
  const clocks = sample => sample.labels.filter(label => label.value.startsWith('נחיתה')).map(label => label.value);
  assert.deepEqual(clocks(air), ['נחיתה  —', 'נחיתה  —']);
  assert.deepEqual(clocks(landed), [0.0108,0.0009].map(k => 'נחיתה  ' + dropSample(1,k,3).impactTime.toFixed(2) + ' שנ׳'));
});

test('the ramp conserves mechanical energy continuously and depicts a bottom snapshot', () => {
  for (const h of [0.5, 1, 1.5, 2])
    for (const length of [3, 4, 5, 6]) {
      const atFoot = rampSample(h, length, 4);
      assert.ok(atFoot.atBottom);
      close(atFoot.speed, Math.sqrt(2 * 9.8 * h));
      close(atFoot.potential, 0);
      for (let i = 0; i <= 50; i++) {
        const row = rampSample(h, length, (i * atFoot.bottomTime) / 50);
        close(row.potential + row.kinetic, 0.5 * 9.8 * h);
        close(row.speed ** 2, 2 * 9.8 * (h - row.height));
        close(row.height / h + row.progress, 1);
      }
    }
  const s = scene('ramp-energy'),
    foot = (p) => rampSample(p.height, p.length, 4);
  const c = s.challenges;
  close(foot(c[0].target).total / foot(c[0].setup).total, 2);
  assert.equal(selected(s, 0), 'תגדל פי שניים');
  close(foot(c[1].target).speed, foot(c[1].setup).speed);
  assert.equal(selected(s, 1), 'תישאר זהה');
  close(foot(c[2].target).speed / foot(c[2].setup).speed, 2);
  assert.equal(selected(s, 2), 'תגדל פי שניים');
  close(foot(c[3].target).bottomTime / foot(c[3].setup).bottomTime, 2);
  assert.equal(selected(s, 3), 'אחרי זמן כפול');
  close(foot(c[4].target).kinetic, foot(c[4].target).total);
  assert.equal(selected(s, 4), 'כולה כתומה');
});

test('the lever balances equal opposing torques and loses motion at a real stop', () => {
  for (const mass of [1, 2, 3])
    for (const cm of [10, 20, 30, 40, 50, 60]) {
      const r = cm / 100;
      const released = leverSample(mass, r, 0),
        moving = leverSample(mass, r, 0.08),
        final = leverSample(mass, r, 2);
      const sign = direction(mass * cm - 2 * 30);
      close(released.leftTorque, 5.88);
      close(released.rightTorque, mass * r * 9.8);
      assert.equal(direction(moving.angle), sign);
      // Before contact, change in gravitational potential energy goes into rotation.
      assert.ok(!moving.stopped);
      close(
        0.5 * moving.moment * moving.angularSpeed ** 2,
        moving.initialTorque * Math.sin(moving.angle),
        0.00008,
      );
      close(final.angle, (sign * 12 * Math.PI) / 180);
      close(final.angularSpeed, 0);
      assert.equal(final.balanced, sign === 0);
      assert.equal(final.stopped, sign !== 0);
    }
  const s = scene('lever-balance'),
    final = (p) => leverSample(p.mass, p.arm / 100, 2);
  for (const [i, answer] of [
    [0, 'תישאר אופקית'],
    [1, 'תישאר מאוזנת'],
    [3, 'אופקית'],
  ]) {
    assert.equal(selected(s, i), answer);
    assert.ok(final(s.challenges[i].target).balanced);
  }
  assert.ok(final(s.challenges[2].target).angle > 0);
  assert.equal(selected(s, 2), 'ימין');
  const fifth = s.challenges[4];
  close(
    leverSample(fifth.target.mass, fifth.target.arm / 100, 0).rightTorque /
      leverSample(fifth.setup.mass, fifth.setup.arm / 100, 0).rightTorque,
    1 / 3,
  );
  assert.equal(selected(s, 4), 'יקטן לשליש');
});

test('all predictions use reachable controls and optional drags snap to the same real controls', () => {
  assert.equal(mechanicsScenes.length, 5);
  assert.equal(new Set(mechanicsScenes.map((s) => s.id)).size, 5);
  for (const s of mechanicsScenes) {
    assert.ok(s.duration >= 2 && s.duration <= 9);
    assert.ok(s.controls.length >= 1 && s.controls.length <= 2);
    assert.ok(s.challenges.length >= 4);
    assert.match(s.fact.url, /^https:\/\/(www1\.grc\.nasa\.gov|openstax\.org)\//);
    for (const c of s.challenges) {
      assert.notDeepEqual(c.setup, c.target);
      assert.ok(c.choices.length >= 2 && c.choices.length <= 3 && c.choices[c.answer]);
      assert.equal(new Set(c.choices).size, c.choices.length);
      for (const params of [c.setup, c.target]) {
        assert.deepEqual(Object.keys(params).sort(), s.controls.map((k) => k.id).sort());
        for (const control of s.controls) {
          const val = params[control.id];
          assert.ok(val >= control.min && val <= control.max);
          close((val - control.min) / control.step, Math.round((val - control.min) / control.step));
        }
        for (const t of [0, s.duration / 2, s.duration]) {
          const readout = s.readout(params, t);
          assert.match(readout, /[א-ת]/);
          assert.doesNotMatch(readout, /NaN|undefined|Infinity/);
        }
      }
    }
  }
  const ramp = scene('ramp-energy'),
    lever = scene('lever-balance');
  assert.deepEqual(ramp.gesture(85 / 800, (270 - 2 * 91) / 400, {}), { height: 2 });
  assert.deepEqual(ramp.gesture(0.8, 0.2, {}), {});
  assert.deepEqual(lever.gesture((400 + 0.4 * 400) / 800, 192 / 400, {}), { arm: 40 });
  assert.deepEqual(lever.gesture(0.2, 0.6, {}), {});
});
