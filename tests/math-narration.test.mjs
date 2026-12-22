import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { deepMath } from '../math-deep.js';
import { mathField } from '../math-field.js';
import { mathVoice as voice } from '../math-narration.js';
import { randomSource, worlds } from '../math-puzzles.js';

const context = { window: {} };
runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), context);

test('neutral math instructions and requested hints remain stable across seeded numbers in every mission', () => {
  const scripts = new Map();
  for (const field of [false, true])
    for (let world = 0; world < 4; world++)
      for (let level = 0; level < 6; level++)
        for (let i = 0; i < 5; i++) {
          const guides = new Set(), hints = new Set();
          for (let seed = 0; seed < 24; seed++) {
            const pick = randomSource(seed, world, level, i);
            const q = level >= 3 ? deepMath.question(world, field, level, i, pick) :
              field ? mathField.question(world, level, i, pick) :
              worlds[world](level, i, pick);
            q.world = world;
            const guide = voice.guide(q, field), hint = voice.hint(q);
            assert.notEqual(guide.text, hint.text);
            assert.ok(!guide.text.includes(q.explanation));
            assert.ok(!guide.text.includes(q.hint));
            assert.equal(hint.text, q.hint);
            assert.equal(guide.speaker, 'kepler');
            guides.add(guide.id);
            hints.add(hint.id);
            for (const line of [guide, hint]) {
              if (scripts.has(line.id)) assert.equal(scripts.get(line.id), line.text);
              scripts.set(line.id, line.text);
            }
          }
          assert.equal(guides.size, 1);
          assert.equal(hints.size, 1);
        }
  assert.equal(scripts.size, 136);
  for (const [id, text] of scripts) {
    const clip = context.window.AstroVoiceLines[id];
    assert.ok(clip, 'Missing recording for ' + id);
    assert.equal(clip.text, text, id);
    assert.equal(clip.speaker, 'kepler', id);
  }
});
