import assert from 'node:assert/strict';
import test from 'node:test';
import { physicsObservations, observationNarration, observationWindow } from '../physics-observations.js';
import { science } from '../science-tracks.js';
import { scienceVoice } from '../science-narration.js';
import { mergeProgressKey } from '../progress-merge.js';

test('every physics station has an identifiable reading on its actual instrument', async () => {
  const scenes = await science.physics.load();
  assert.deepEqual(Object.keys(physicsObservations).sort(), scenes.map(s => s.id).sort());
  for (const { id } of scenes) {
    const { prompt, choices, displayChoices, answer, clue, explain, region } = physicsObservations[id];
    assert.ok(prompt && clue && explain, id);
    assert.equal(choices.length, 3, id);
    assert.equal(new Set(choices).size, choices.length, id);
    assert.ok(Number.isInteger(answer) && choices[answer], id);
    if (displayChoices) assert.equal(new Set(displayChoices).size, choices.length, id);
    const [x, y, w, h] = region;
    const [vx, vy, vw, vh] = observationWindow(region);
    assert.ok(w > 0 && h > 0 && vw < 800 && vw === 2 * vh, id);
    assert.ok(vx >= 0 && vy >= 0 && vx + vw <= 800 && vy + vh <= 400, id);
    assert.ok(vx <= x && vy <= y && vx + vw >= x + w && vy + vh >= y + h, id);
    const ask = observationNarration(id, 'question').text;
    assert.ok(ask.startsWith(prompt));
    assert.ok(ask.endsWith('אפשרות ראשונה. ' + choices[0] + '. אפשרות שנייה. ' + choices[1] + '. אפשרות שלישית. ' + choices[2] + '.'));
    assert.equal(observationNarration(id, 'clue').text, clue + ' ' + ask);
    assert.equal(observationNarration(id, 'explain').text, explain);
    for (const [lesson, kind] of [[{phase:'reading'}, 'question'], [{phase:'reading', readingClue:true}, 'clue'], [{phase:'readback'}, 'explain']]) {
      const voice = scienceVoice({ area:'physics', scene:{ id }, lesson });
      assert.deepEqual(voice, { ...observationNarration(id, kind), auto:true });
    }
  }
});

test('concurrent tour saves keep the later measurement stage without earning a seal', () => {
  const key = 'astromatika.physics.v1';
  const doc = (phase, extra = {}) => ({ version:1, scenes:{ inertia:{ lesson:{ id:'first-visit', phase, t:4, ...extra } } } });
  for (const [a,b] of [['reading','readback'], ['readback','change'], ['reading','explain']]) {
    const older = doc(a, {readingClue:true}), later = doc(b);
    for (const [left,right] of [[older,later],[later,older]]) {
      const result = mergeProgressKey(key, doc('observe'), left, right).scenes.inertia;
      assert.equal(result.lesson.phase, b);
      assert.equal(result.mastered, false);
    }
  }
});
