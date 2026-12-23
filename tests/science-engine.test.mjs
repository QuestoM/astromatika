import test from 'node:test';
import assert from 'node:assert/strict';
import { science, scienceTracks } from '../science-tracks.js';
import {
  sceneRecord,
  settings,
  snap,
  scenario,
  comparedDials,
  controlLabel,
  prepared,
  beginMission,
  commitPrediction,
  finishComparison,
  finishObservation,
  startLesson,
  needsFirstLesson,
  lessonInProgress,
} from '../science-engine.js';
import { everydayNarration, everydayPair, everydayScience } from '../science-everyday.js';
import { relatedInstruments } from '../science-ideas.js';
import { extraDiscoveries } from '../science-discoveries.js';

const domains = Object.fromEntries(
  await Promise.all(Object.entries(science).map(async ([id, m]) => [id, await m.load()])),
);
const scenes = Object.values(domains).flat();
test('every journal connects a voiced prediction, a real one-dial experiment and an internal destination', () => {
  assert.deepEqual(Object.keys(everydayScience).sort(), scenes.map(s => s.id).sort());
  for (const scene of scenes) {
    const { id, duration } = scene;
    const { choices, answer, question, why, compare } = everydayScience[id];
    assert.ok(question.endsWith('?') && choices[answer] && why);
    assert.equal(new Set(choices).size, 2, id);
    const ask = everydayNarration(id, false);
    assert.equal(ask.speaker, domains.physics.includes(scene) ? 'nitza' : 'lyra');
    assert.ok(ask.text.startsWith(question + ' '));
    assert.match(ask.text, /בחרי.*אפשרות ראשונה/u);
    assert.ok(ask.text.endsWith('אפשרות ראשונה. ' + choices[0] + '. אפשרות שנייה. ' + choices[1] + '.'));
    assert.equal(everydayNarration(id, true).text, why);
    const {control, trials:[a, b]} = everydayPair(scene);
    assert.deepEqual(Object.keys(a).filter(key => a[key] !== b[key]), [control.id], id);
    assert.deepEqual([a[control.id], b[control.id]], compare.values, id);
    assert.notEqual(scene.readout(a, duration), scene.readout(b, duration), id);
    const { href, label } = relatedInstruments[id];
    assert.match(href, /^#(physics|astronomy)\/[a-z-]+$/);
    const [area, next] = href.slice(1).split('/');
    assert.ok(label && next !== id && domains[area].some(s => s.id === next), id);
  }
});
test('every scientific instrument and discovery is reachable and sourced', () => {
  assert.deepEqual(
    Object.values(domains).map((s) => s.length),
    [30, 8],
  );
  assert.equal(new Set(scenes.map((s) => s.id)).size, 38);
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
        if (c.kind === 'mystery') {
          // A mystery may replicate the known baseline. Only one of the three
          // candidate settings must produce the supplied reading.
          assert.ok(s.readout(b, s.duration).includes(c.observation), s.id + ' ' + c.observation);
          const matches = s.challenges.filter((other) => other.kind === 'mystery' &&
            s.readout(settings(s, { ...other.setup, ...other.target }), s.duration).includes(c.observation));
          assert.equal(matches.length, 1, s.id + ' ambiguity');
        } else assert.notDeepEqual(a, b, s.id);
        for (const val of [a, b])
          for (const t of [0, s.duration / 2, s.duration])
            assert.doesNotMatch(s.readout(val, t), /NaN|undefined|Infinity/);
      }
    }
  }
  assert.equal(
    scenes.reduce((n, s) => n + s.challenges.length, 0),
    317,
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
  assert.notEqual(s.challenges[first.index].kind, 'mystery');
  assert.equal(s.challenges[second.index].kind, 'mystery');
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

test('all 114 mystery settings remain hidden until the learner commits and survive reload', () => {
  for (const s of scenes) {
    const mysteries = s.challenges.filter((c) => c.kind === 'mystery');
    assert.equal(mysteries.length, 3);
    assert.equal(new Set(mysteries.map((c) => c.choices[c.answer])).size, 3);
    for (const c of mysteries) {
      let rec = sceneRecord({ guidedDone: true });
      const r = beginMission(s, rec);
      r.guided = false;
      r.index = s.challenges.indexOf(c);
      finishObservation(s, r);
      assert.equal(r.phase, 'predict');
      rec = sceneRecord(JSON.parse(JSON.stringify(rec)));
      assert.ok(commitPrediction(s, rec.run, c.answer));
      assert.equal(finishComparison(s, rec), false);
      rec.run.t = s.duration;
      assert.ok(finishComparison(s, rec));
      assert.deepEqual(rec.clean, [r.index]);
    }
  }
});

test('the measurement table always names the reference setting, even when the mystery repeats it', () => {
  let repeats = 0;
  for (const s of scenes) for (const [index, c] of s.challenges.entries()) {
    const model = scenario(s, { index });
    const dials = comparedDials(s, model);
    assert.ok(dials.length, s.id + ' ' + index + ' · a table without a setting cannot be solved');
    assert.ok(model.changed.every(control => dials.includes(control)), s.id);
    if (c.kind !== 'mystery') { assert.deepEqual(dials, model.changed); continue; }
    if (!model.changed.length) repeats++;
    assert.equal(dials.length, 1, s.id);
    const words = value => controlLabel(dials[0], value[dials[0].id]).replace(/\s/g, '');
    assert.equal(words(model.a), c.referenceLabel.split(' · ').at(-1).replace(/\s/g, ''), s.id);
    assert.equal(words(model.b), c.choices[c.answer].replace(/\s/g, ''), s.id);
  }
  assert.equal(repeats, scenes.length, 'every station has one mystery that repeats its reference');
});

test('every beginner tour changes exactly one reachable setting and keeps earlier work', async () => {
  const { scienceLessons } = await import('../science-lessons.js');
  for (const s of scenes) {
    const lesson = scienceLessons[s.id];
    for (const field of ['intro', 'look', 'change', 'explain']) assert.ok(lesson[field]?.trim(), s.id);
    const { a, b, changed } = scenario(s, { index: 0 });
    assert.equal(changed.length, 1);
    const initial = startLesson(s);
    assert.ok(lessonInProgress(initial));
    assert.deepEqual(initial.params, a);
    assert.notDeepEqual(a, b);
    assert.ok(needsFirstLesson(s, sceneRecord()));
    assert.ok(needsFirstLesson(s, sceneRecord({ free: { t: 0, params: settings(s) } })));
    for (const data of [
      { free: { t: 0.6, params: a } }, { free: { t: 0, params: { [changed[0].id]:
        a[changed[0].id] === changed[0].value ? b[changed[0].id] : a[changed[0].id] } } },
      { run: { phase: 'predict' } }, { mastered: true }, { attempts: 1 }, { reference: a },
      { lesson: initial }, { lesson: { ...initial, phase: 'done' } },
      { lesson: { ...initial, phase: 'skipped' } },
    ]) assert.equal(needsFirstLesson(s, sceneRecord(data)), false);
    assert.notEqual(startLesson(s, true).id, initial.id);
    assert.equal(lessonInProgress({ ...initial, phase: 'done' }), false);
  }
});
