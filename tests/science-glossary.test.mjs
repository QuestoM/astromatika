import test from 'node:test';
import assert from 'node:assert/strict';
import { physicsLevels } from '../physics-progression.js';
import { scienceConcepts, stationConcepts } from '../science-glossary.js';

test('every physics instrument has a valid object and all definitions can be reached from a station', () => {
  for (const id of physicsLevels.flatMap(level => level.ids)) {
    assert.ok(stationConcepts[id], 'missing concept help for ' + id);
  }
  const reachable = new Set();
  for (const [id, {terms, object, anchor}] of Object.entries(stationConcepts)) {
    assert.ok(terms.includes(object), 'unreachable diagram explanation in ' + id);
    assert.equal(new Set(terms).size, terms.length, 'repeated concept in ' + id);
    for (const term of terms) {
      assert.ok(scienceConcepts[term], 'missing definition for ' + term + ' in ' + id);
      reachable.add(term);
    }
    if (anchor) {
      assert.equal(anchor.length, 2);
      assert.ok(anchor.every(percent => Number.isFinite(percent) && percent >= 0 && percent <= 100), id);
    }
  }
  assert.deepEqual(reachable, new Set(Object.keys(scienceConcepts)));
  assert.ok(stationConcepts['stellar-spectrum'].terms.includes('kelvin'));
});
