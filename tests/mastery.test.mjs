import assert from 'node:assert/strict';
import test from 'node:test';
import { hasMastered, recordAttempt, reviewPriority } from '../mastery.js';

test('worked and assisted examples do not unlock a new skill', () => {
  const skills = ['equivalent-fractions', 'adding-fractions'];
  const prior = Object.freeze({ 'equivalent-fractions': 2 });
  const guided = recordAttempt(prior, skills[1], 'guided-correct', 2);
  const first = recordAttempt(guided, skills[1], 'independent-correct', 2);
  assert.equal(hasMastered(skills, guided, 2), false);
  assert.equal(hasMastered(skills, first, 2), false);
  const mastered = recordAttempt(first, skills[1], 'independent-correct', 2);
  assert.equal(hasMastered(skills, mastered, 2), true);
  assert.deepEqual(prior, { 'equivalent-fractions': 2 });
  assert.deepEqual(recordAttempt(mastered, skills[1], 'independent-correct', 2), mastered);
});

test('an error reopens only the affected English sound, including after a saved session', () => {
  const saved = JSON.stringify({ vowel: 3, consonant: 3 });
  const counts = recordAttempt(JSON.parse(saved), 'vowel', 'incorrect', 3);
  assert.deepEqual(counts, { vowel: 2, consonant: 3 });
  const afterCoaching = recordAttempt(counts, 'vowel', 'guided-correct', 3);
  assert.equal(hasMastered(['vowel', 'consonant'], afterCoaching, 3), false);
  const recovered = recordAttempt(afterCoaching, 'vowel', 'independent-correct', 3);
  assert.equal(hasMastered(['vowel', 'consonant'], recovered, 3), true);
  assert.deepEqual(recordAttempt({}, 'vowel', 'incorrect', 3), { vowel: 0 });
});

test('review prioritizes real misses and compares each direction on its own evidence', () => {
  const vocabulary = {
    reading: { attempts: 4, clean: 4 },
    writing: { attempts: 3, clean: 1 },
  };
  const unassessed = reviewPriority(undefined);
  assert.ok(reviewPriority(vocabulary.writing) > unassessed);
  assert.ok(unassessed > reviewPriority(vocabulary.reading));
  assert.ok(reviewPriority({ attempts: 3, clean: 2 }) < reviewPriority(vocabulary.writing));
  assert.ok(reviewPriority({ attempts: 1, clean: 1 }) > reviewPriority(vocabulary.reading));
  assert.equal(reviewPriority({ attempts: 0, clean: 0 }), unassessed);
});

test('an empty phase, invalid assessment policy or unknown outcome cannot award mastery', () => {
  assert.equal(hasMastered([], {}, 2), false);
  assert.throws(() => hasMastered(['vowel'], {}, 0), RangeError);
  assert.throws(() => recordAttempt({}, 'vowel', 'viewed', 1), TypeError);
});
