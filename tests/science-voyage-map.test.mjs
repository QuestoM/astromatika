import test from 'node:test';
import assert from 'node:assert/strict';
import { initialScience } from '../science-engine.js';
import { physicsAccess } from '../physics-progression.js';
import { science } from '../science-tracks.js';
import { scienceMapView } from '../science-voyage-map.js';

const physics = science.physics;
const scenes = new Map((await physics.load()).map(scene => [scene.id, scene]));
function map(data, path = []) {
  const store = initialScience(data);
  return scienceMapView('physics', path, physics, scenes, store, physicsAccess(store.scenes)).html;
}
function launch(html) {
  return html.match(/data-journey-launch data-station-id="[^"]+" href="([^"]+)"/)[1];
}

test('the playable recommendation follows evidence in the station record', () => {
  const preview = map({}, ['map', '2']);
  assert.match(preview, /data-chapter="2" data-open="false"/);
  assert.equal(launch(preview), '#physics/inertia');
  const assisted = {guidedDone:true, clean:[], run:{scored:true}};
  const oneProof = {...assisted, clean:[2]};
  for (const record of [assisted, oneProof]) {
    const html = map({last:'inertia', lastMode:'mission', scenes:{inertia:record}});
    assert.match(html, /data-seals="0"/);
    assert.match(html, /data-chapter="2" data-open="false"/);
    assert.equal(launch(html), '#physics/inertia/mission/next');
  }
  const seal = {...oneProof, clean:[2,4], mastered:true};
  const unlocked = map({last:'inertia', lastMode:'mission', scenes:{inertia:seal}});
  assert.match(unlocked, /data-seals="1"/);
  assert.equal(launch(unlocked), '#physics/free-fall');
});

test('a saved instrument resumes the mode the learner left even with an older open mission', () => {
  const work = {free:{t:1}, run:{scored:false}, lesson:{phase:'done'}};
  const last = {last:'collision', scenes:{collision:work}};
  const free = map({...last, lastMode:'free'});
  assert.equal(launch(free), '#physics/collision');
  assert.match(free, /תחנה שמורה פתוחה לך/);
  assert.equal(launch(map({...last, lastMode:'mission'})), '#physics/collision/mission');
  const guided = {...last, lastMode:'mission', scenes:{collision:{lesson:{phase:'check'}}}};
  assert.equal(launch(map(guided)), '#physics/collision/mission');
  const list = map(last, ['map', '6', 'stations']);
  assert.match(list, /data-station="collision" href="#physics\/collision"/);
  assert.match(list, /sc-locked" data-station="photons"/);
});
