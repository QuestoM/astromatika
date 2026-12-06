import test from 'node:test';
import assert from 'node:assert/strict';
import { physicsAccess, physicsLevelFor, physicsLevels } from '../physics-progression.js';
import { sceneRecord } from '../science-engine.js';
import { science, scienceTracks } from '../science-tracks.js';
import { mergeProgressKey } from '../progress-merge.js';

test('five starter experiments span the topics and every later threshold can be earned before it', () => {
  const records = {};
  const ids = physicsLevels.flatMap(level => level.ids);
  assert.equal(new Set(ids).size, 30);
  assert.deepEqual([...ids].sort(), science.physics.groups.flatMap(group => group.ids).sort());
  assert.equal(physicsLevels.length, 6);
  assert.equal(physicsLevels[0].ids.length, 5);
  for (const [index, level] of physicsLevels.entries()) {
    const access = physicsAccess(records);
    for (const id of level.ids) {
      assert.equal(physicsLevelFor(id).number, index + 1);
      assert.equal(access.available(id), true);
    }
    const next = physicsLevels[index + 1];
    if (!next) break;
    assert.equal(access.next, next);
    assert.equal(access.available(next.ids[0]), false);
    const candidates = ids.filter(id => access.available(id) && !records[id]);
    assert.ok(candidates.length >= next.seals - access.seals);
    for (const id of candidates.slice(0, next.seals - access.seals)) records[id] = { mastered: true };
  }
  assert.equal(physicsAccess(records).next, undefined);
  assert.ok(ids.every(physicsAccess(records).available));
});

test('only earned seals grant access while old checkpoints survive until their chapter opens', () => {
  for (const progress of [{lesson:{phase:'change'}}, {free:{params:{},t:0}}, {run:{phase:'predict'}}, {mastered:true}, {discoveries:2}, {clean:[1]}, {reference:{}}]) {
    const access = physicsAccess({photons: progress, collision: sceneRecord(), unknown:{mastered:true}});
    assert.equal(access.available('photons'), false);
    const profile = {last:'photons', lastMode:'mission', scenes:{photons:progress}};
    assert.equal(scienceTracks.physics.resumeHref(profile), '#physics');
    assert.equal(scienceTracks.physics.summary(profile).resume, false);
    assert.equal(access.seals, Number(!!progress.mastered));
    assert.equal(access.available('collision'), false);
  }
  const a = { scenes:{inertia:{mastered:true},photons:{lesson:{id:'first-visit',phase:'change'}}} };
  const b = { scenes:{'wave-rope':{mastered:true},'lever-balance':{mastered:true}} };
  const merged = mergeProgressKey('astromatika.physics.v1',{},a,b);
  const access = physicsAccess(merged.scenes);
  assert.equal(access.seals,3);
  assert.ok(access.available('mixing-cups'));
  assert.equal(access.available('photons'), false);
  assert.equal(merged.scenes.photons.lesson.phase, 'change');
  assert.equal(access.available('collision'),false);
});
