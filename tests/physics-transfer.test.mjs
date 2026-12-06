import test from 'node:test';
import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { beginMission, commitPrediction, finishComparison, finishObservation, scenario, sceneRecord } from '../science-engine.js';
import { mirrorRay } from '../physics-phenomena.js';

const scenes = await science.physics.load();

function finish(scene, record, correct, helped = false) {
  const run = record.run;
  const { challenge, b } = scenario(scene, run);
  finishObservation(scene, run);
  run.params = b;
  run.phase = 'predict';
  run.helped = helped;
  const answer = correct ? challenge.answer : (challenge.answer + 1) % challenge.choices.length;
  assert.ok(commitPrediction(scene, run, answer));
  run.t = scene.duration;
  assert.ok(finishComparison(scene, record));
  record.run = null;
}

test('each new learner tries an everyday application and a genuinely changed mystery to earn the first seal', () => {
  assert.equal(scenes.length, 30);
  for (const scene of scenes) {
    assert.equal(scene.challenges.filter(c => c.kind === 'transfer').length, 1, scene.id);
    for (const random of [() => 0, () => 0.5, () => 0.999]) {
      let record = sceneRecord();
      const guided = beginMission(scene, record, random);
      assert.ok(guided.guided);
      finish(scene, record, true);
      const transfer = beginMission(scene, record, random);
      assert.equal(scene.challenges[transfer.index].kind, 'transfer', scene.id);
      assert.equal(transfer.guided, false);
      assert.equal(new Set(scene.challenges[transfer.index].choices).size, 3);
      // A restarted phone must pick up the same scenario and selected settings.
      record = sceneRecord(JSON.parse(JSON.stringify(record)));
      assert.deepEqual(beginMission(scene, record, random), transfer);
      finish(scene, record, true);
      assert.equal(record.mastered, false);
      const mystery = beginMission(scene, record, random);
      const measure = scenario(scene, mystery);
      assert.equal(measure.challenge.kind, 'mystery');
      assert.notDeepEqual(measure.a, measure.b, scene.id + ': mystery copied the reference setting');
      finish(scene, record, true);
      assert.ok(record.mastered, scene.id);
    }
  }
});

test('finishing the tour opens an independent transfer without awarding a star or overriding a paused mission', () => {
  for (const scene of scenes) {
    const record = sceneRecord({lesson:{phase:'done'}});
    const first = beginMission(scene, record);
    assert.equal(first.guided, false);
    assert.equal(scene.challenges[first.index].kind, 'transfer');
    assert.equal(record.guidedDone, false); // This legacy flag is also used by star counts.
    assert.deepEqual([record.discoveries, record.attempts, record.clean.length, record.mastered], [0, 0, 0, false]);
    finish(scene, record, false);
    assert.equal(beginMission(scene, record).guided, true, 'coach a miss after the tour');

    const skipped = sceneRecord({lesson:{phase:'skipped'}});
    const saved = beginMission(scene, skipped);
    assert.equal(saved.index, 0);
    assert.equal(saved.guided, true);
    skipped.lesson.phase = 'done';
    assert.equal(beginMission(scene, skipped), saved, 'replaying a tour preserves the active mission');
  }
});

test('an incorrect or assisted practical prediction gets related coaching followed by a fresh independent question', () => {
  for (const scene of scenes) {
    for (const helped of [false, true]) {
      const record = sceneRecord();
      beginMission(scene, record);
      finish(scene, record, true);
      const missed = beginMission(scene, record);
      const dial = Object.keys(scene.challenges[missed.index].target)[0];
      finish(scene, record, helped, helped);
      assert.equal(record.clean.length, 0);
      const coaching = beginMission(scene, record);
      assert.ok(coaching.guided);
      assert.notEqual(coaching.index, missed.index, scene.id);
      assert.ok(dial in scene.challenges[coaching.index].target, scene.id + ': unrelated coaching');
      finish(scene, record, true);
      const retry = beginMission(scene, record);
      assert.ok(!retry.guided);
      assert.ok(![missed.index, coaching.index].includes(retry.index), scene.id);
      finish(scene, record, true);
      assert.equal(record.clean.length, 1);
      assert.ok(!record.mastered);
    }
  }
});

test('independent review visits every eligible challenge after earning a seal, including identical-reference comparisons', () => {
  for (const scene of scenes) {
    const record = sceneRecord();
    const attempted = new Set();
    for (let turn = 0; turn < scene.challenges.length * 4; turn++) {
      const run = beginMission(scene, record, () => 0.5);
      attempted.add(run.index);
      finish(scene, record, true);
    }
    assert.equal(attempted.size, scene.challenges.length, scene.id);
    assert.equal(record.mastered, true);
  }
});

// The wording refers to physical observations, independently checked at the settings
// that the learner actually uses. The mirror task asks about the beam's change of
// direction in the room, which differs from its angle with the rotating normal.
const readings = {
  inertia: ['מהירות 1.2 מ׳ לשנייה', '1.2 מטר'],
  'force-mass': ['הניסוי עבר 2 מ׳', 'שני מטרים'],
  'free-fall': ['הדף השטוח נחת אחרי 0.62 שנ׳. הדף המקומט נחת אחרי 0.47 שנ׳', 'הדף הפרוש'],
  'ramp-energy': ['מהירות 5.42 מ׳ לשנייה', 'שתיהן באותה מהירות'],
  'lever-balance': ['הקורה מאוזנת', 'המוט יישאר מאוזן'],
  'wave-rope': ['אורך גל 2 מ׳', 'שני מטרים'],
  'sound-medium': ['0.87 שנ׳', 'פי שניים זמן'],
  'mirror-ray': ['זווית החזרה 50°', 'שלושים מעלות'],
  'electric-loop': ['עברו 12 קולון', 'שנים עשר קולון'],
  'compass-current': ['27° מערבה מהצפון', 'רחוק יותר מהחוט'],
  'thermal-particles': ['1477 מ׳/שנ׳', 'האטומים ינועו מהר יותר בממוצע'],
  'liquid-pressure': ['39.2 קילופסקל', 'חצי מהקריאה הקודמת'],
  'charge-forces': ['16 מיליניוטון על כל מטען', 'שני החצים יתארכו באותה מידה'],
  collision: ['מהירות הטורקיז 0.5 מ׳/ש׳ · הזהב 0.5 מ׳/ש׳', 'חצי מטר בשנייה'],
  buoyancy: ['50% מנפח הקובייה שקועים', 'יותר מהמצוף יבלוט החוצה'],
  melting: ['נמסו 86.4 מתוך 200 גרם · 0 °C', 'אפס מעלות צלזיוס'],
  photons: ['פגיעות 20 · אלקטרונים שהשתחררו 20', 'להחליף את האדום בכחול'],
};
test('practical questions agree with the instrument readings and preserve old question numbers', () => {
  for (const [id, [reading, answer]] of Object.entries(readings)) {
    const scene = scenes.find(s => s.id === id);
    const index = scene.challenges.findIndex(c => c.kind === 'transfer');
    assert.equal(index, scene.challenges.length - 1);
    const { a, b, changed, challenge } = scenario(scene, {index});
    assert.equal(changed.length, 1, id);
    assert.equal(challenge.choices[challenge.answer], answer);
    assert.ok(scene.readout(b, scene.duration).includes(reading), id + ': ' + scene.readout(b, scene.duration));
    if (id === 'mirror-ray') {
      const angle = ({x,y}) => Math.atan2(y, x) * 180 / Math.PI;
      const reflectedTurn = angle(mirrorRay(b.tilt).outgoing) - angle(mirrorRay(a.tilt).outgoing);
      assert.ok(Math.abs(reflectedTurn - 30) < 1e-9);
    }
  }
});
