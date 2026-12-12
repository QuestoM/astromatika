import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyProgress } from '../companion-progress.js';
import { seesawMeasure } from '../companion-stage.js';
import { physicsLevels } from '../physics-progression.js';

test('the seesaw changes direction at the seat where both turns match', () => {
  const turns = round => [0, 1, 2, 3].map(seat => seesawMeasure(round, seat).difference);
  assert.deepEqual(turns(0), [-3, -2, -1, 0]);
  assert.deepEqual(turns(1), [-2, 0, 2, 4]);
  assert.deepEqual(turns(2), [-1, 0, 1, 2]);
});

test('progress follows the selected station and never claims the previous station’s forecast', () => {
  const scenes = { inertia: { clean: [1] } };
  function journey(station, chapter = '1') {
    const launch = station && { station, href: '#physics/' + station, action: station };
    return journeyProgress({ path: ['physics', 'map', chapter], area: 'physics', launch },
      key => key === 'astromatika.physics.v1' ? { scenes, last: 'inertia' } : {});
  }
  assert.equal(journey('inertia').done, 0);
  assert.match(journey('inertia').detail, /תחזית עצמאית/);
  assert.doesNotMatch(journey('lever-balance').detail, /תחזית עצמאית/);
  assert.equal(journey('lever-balance').href, '#physics/lever-balance');
  assert.match(journey(null, '3').detail, /עוד 3 חותמים/);
  assert.match(journey(null, '3').detail, /סדנת הכפולות/);
  scenes.inertia.mastered = true;
  assert.equal(journey('inertia').done, 1);
  assert.match(journey('inertia').detail, /עוד 2 חותמים/);
  for (const id of physicsLevels.flatMap(level => level.ids)) scenes[id] = { mastered: true };
  const finished = journey('inertia');
  assert.equal(finished.done, finished.total);
  assert.equal(finished.href, '#physics/notebook');
});

test('the typing result and visitor’s area take precedence over an unrelated last game', () => {
  const saved = {
    'astromatika.station.v1': {track:'physics'},
    'astromatika.typing.v1': {passed:[1,2], practiced:[1,2], completed:2},
  };
  const read = key => saved[key] || {};
  const result = journeyProgress({path:['typing'], area:'skills'}, read);
  assert.equal(result.label, '2 מתוך 8 תחנות');
  assert.equal(result.href, '#typing');
  assert.equal(journeyProgress({path:['area','english'],area:'english'}, read).track, 'english-vocabulary');
  assert.equal(journeyProgress({path:[],area:'thinking',math:true}, read).track, 'math');
});
