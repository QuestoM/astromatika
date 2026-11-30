import test from 'node:test';
import assert from 'node:assert/strict';
import { science, scienceTracks } from '../science-tracks.js';
import {
  sceneRecord,
  settings,
  snap,
  scenario,
  prepared,
  beginMission,
  commitPrediction,
  finishComparison,
} from '../science-engine.js';
import { extraDiscoveries } from '../science-discoveries.js';

const domains = Object.fromEntries(
  await Promise.all(Object.entries(science).map(async ([id, m]) => [id, await m.load()])),
);
const scenes = Object.values(domains).flat();
test('every scientific instrument and discovery is reachable and sourced', () => {
  assert.deepEqual(
    Object.values(domains).map((s) => s.length),
    [17, 8],
  );
  assert.equal(new Set(scenes.map((s) => s.id)).size, 25);
  for (const [area, set] of Object.entries(domains)) {
    assert.deepEqual(science[area].groups.flatMap((g) => g.ids).sort(), set.map((s) => s.id).sort());
    assert.ok(set.some((s) => s.id === science[area].first));
    for (const s of set) {
      assert.ok(s.modelNote && s.fact.source && s.fact.url.startsWith('https://'));
      assert.ok(extraDiscoveries[s.id].url.startsWith('https://'));
      assert.notEqual(extraDiscoveries[s.id].text, s.fact.text);
      for (const c of s.challenges) {
        assert.ok(c.task && c.hint && c.why && c.choices[c.answer]);
        const a = settings(s, c.setup),
          b = settings(s, { ...a, ...c.target });
        assert.notDeepEqual(a, b, s.id);
        for (const val of [a, b])
          for (const t of [0, s.duration / 2, s.duration])
            assert.doesNotMatch(s.readout(val, t), /NaN|undefined|Infinity/);
      }
    }
  }
  assert.equal(
    scenes.reduce((n, s) => n + s.challenges.length, 0),
    121,
  );
});
test('comparison requires target setup, a committed prediction and complete measurement B', () => {
  const s = scenes[0],
    e = sceneRecord(),
    r = beginMission(s, e);
  assert.equal(commitPrediction(s, r, 0), false);
  r.phase = 'predict';
  assert.equal(prepared(s, r), false);
  assert.equal(commitPrediction(s, r, 0), false);
  const { b, challenge } = scenario(s, r);
  r.params = b;
  assert.equal(commitPrediction(s, r, challenge.answer), true);
  assert.equal(commitPrediction(s, r, challenge.answer), false);
  assert.equal(finishComparison(s, e), false);
  r.t = s.duration;
  assert.ok(finishComparison(s, e));
  assert.equal(finishComparison(s, e), false);
  assert.equal(e.discoveries, 1);
  assert.equal(e.clean.length, 0);
  assert.ok(e.guidedDone);
});
test('a hint, recovery and two different independent predictions survive saves', () => {
  const s = domains.astronomy[0];
  let e = sceneRecord();
  function attempt(right, hint = false) {
    e.run = null;
    const r = beginMission(s, e, () => 0),
      { b, challenge } = scenario(s, r);
    r.phase = 'predict';
    r.params = b;
    r.helped = hint;
    assert.ok(
      commitPrediction(
        s,
        r,
        right ? challenge.answer : (challenge.answer + 1) % challenge.choices.length,
      ),
    );
    e = sceneRecord(JSON.parse(JSON.stringify(e)));
    e.run.t = s.duration;
    finishComparison(s, e);
    return { ...e.run };
  }
  assert.ok(attempt(true).guided);
  assert.ok(attempt(true, true).helped);
  assert.equal(e.clean.length, 0);
  assert.ok(attempt(true).guided);
  assert.ok(!attempt(false).guided);
  assert.equal(e.clean.length, 0);
  assert.ok(attempt(true).guided);
  const first = attempt(true);
  assert.equal(e.clean.length, 1);
  const second = attempt(true);
  assert.notEqual(first.index, second.index);
  assert.ok(e.mastered);
  assert.equal(e.discoveries, 7);
  const journal = scienceTracks.astronomy.summary({ scenes: { [s.id]: e }, last: s.id });
  assert.equal(journal.done, 1);
  assert.equal(journal.resume, true);
});
test('dragging a control snaps to its actual physical settings', () => {
  assert.equal(snap({ min: 0.25, max: 2, step: 0.25, value: 0.5 }, 0.69), 0.75);
  assert.equal(
    snap(
      { min: 1, max: 8, step: 1, value: 1, options: [{ value: 1 }, { value: 5 }, { value: 8 }] },
      4.6,
    ),
    5,
  );
});
