import test from 'node:test';
import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { measures, dialName } from '../science-measures.js';

const scenes = (await Promise.all(Object.values(science).map(area => area.load()))).flat();

test('every station names what it measures and what she turns, in words that fit a phone', () => {
  assert.deepEqual(Object.keys(measures).sort(), scenes.map(scene => scene.id).sort());
  for (const scene of scenes) {
    assert.ok(measures[scene.id].length <= 24, scene.id + ' · ' + measures[scene.id]);
    const names = scene.controls.map(control => dialName(scene.id, control));
    assert.equal(new Set(names).size, names.length, scene.id + ' · two dials with one name');
    for (const name of names) {
      assert.ok(name && name.length <= 20, scene.id + ' · ' + name);
      assert.ok(!name.includes('('), 'A column heading has no room for an aside: ' + name);
    }
  }
});

test('a short dial name still points at a dial of that station', () => {
  for (const scene of scenes) for (const control of scene.controls) {
    const name = dialName(scene.id, control);
    if (name === control.label) continue;
    assert.ok(name.length < control.label.length, scene.id + ' · the short name is longer than the label');
  }
});
