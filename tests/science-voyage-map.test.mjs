import test from 'node:test';
import assert from 'node:assert/strict';
import { initialScience } from '../science-engine.js';
import { physicsAccess, physicsLevels } from '../physics-progression.js';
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
  assert.doesNotMatch(preview, /data-journey-launch/);
  assert.match(preview, /data-journey-unlock href="#physics\/map\/1"/);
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

test('old checkpoints stay behind the chapter gate and resume in their saved mode after unlocking', () => {
  const work = {free:{t:1}, run:{scored:false}, lesson:{phase:'done'}};
  const last = {last:'collision', lastMode:'free', scenes:{collision:work}};
  assert.equal(launch(map(last)), '#physics/inertia');
  const list = map(last, ['map', '6', 'stations']);
  assert.match(list, /role="group" aria-disabled="true" data-station="collision" data-available="false"/);
  assert.doesNotMatch(list, /href="#physics\/collision/);
  const earned = Object.fromEntries(physicsLevels.slice(0,3).flatMap(chapter => chapter.ids).map(id => [id, {mastered:true}]));
  const unlocked = {...last, scenes:{...earned, collision:work}};
  assert.equal(launch(map(unlocked)), '#physics/collision');
  assert.equal(launch(map({...unlocked, lastMode:'mission'})), '#physics/collision/mission');
});

test('numbering is stable in topic lists, chapter lists and completed chapters', () => {
  const chapter = map({}, ['map', '2', 'stations']);
  const topic = map({}, ['topics', '1']);
  for (const list of [chapter, topic]) assert.match(list, /data-station="free-fall"[^]*?<bdi dir="ltr">2\.1<\/bdi>/);
  const earned = Object.fromEntries(physicsLevels[0].ids.map(id => [id, {mastered:true}]));
  assert.match(map({scenes:earned}), /data-chapter="1" data-open="true" data-complete="true"[^]*?<b aria-hidden="true">1<\/b>/);
});

test('every chapter of a 37-chapter physics curriculum is reachable with bounded spread size and stable deep links', () => {
  const original = physicsLevels.length;
  const instruments = new Map(scenes);
  // Extend the real catalogue at runtime to exercise the same render and URL rules a release uses.
  try {
    for (let i = original; i < 37; i++) {
      const id = 'test-instrument-' + i;
      physicsLevels.push({title:'פרק ניסיוני ' + (i + 1), ids:[id], seals:25});
      instruments.set(id, {id,title:'ניסוי',intro:'איזו תוצאה תתקבל?'});
    }
    const store = initialScience({});
    const access = physicsAccess(store.scenes);
    const view = (...path) => scienceMapView('physics', path, physics, instruments, store, access).html;
    let forward = 1;
    const visited = [];
    while (forward) {
      const html = view('map', String(forward));
      const numbers = [...html.matchAll(/data-chapter="(\d+)"/g)].map(match => Number(match[1]));
      assert.ok(numbers.length > 0 && numbers.length <= 6);
      visited.push(...numbers);
      forward = Number(html.match(/rel="next" href="#physics\/map\/(\d+)"/)?.[1]) || 0;
    }
    assert.deepEqual(visited, Array.from({length:37}, (_,i) => i + 1));
    const last = view('map', '37');
    assert.match(last, /rel="prev" href="#physics\/map\/31"/);
    assert.doesNotMatch(last, /rel="next"/);
    assert.match(last, /data-chapter="37"[^>]*aria-current="step"/);
    assert.match(last, /data-journey-unlock href="#physics\/map\/1"/);
    const list = view('map', '37', 'stations');
    assert.match(list, /<bdi dir="ltr">37\.1<\/bdi>/);
    for (const invalid of ['38','0','-1','x','Infinity']) assert.match(view('map', invalid), /data-chapter="1"[^>]*aria-current="step"/);
  } finally {
    physicsLevels.splice(original);
  }
});

test('resuming a station keeps the preview, narration, question and action together', () => {
  const saved = initialScience({last:'thermal-particles', lastMode:'mission', scenes:{'thermal-particles':{run:{scored:false}}}});
  const {html, voice} = scienceMapView('physics', ['map','1'], physics, scenes, saved, physicsAccess(saved.scenes));
  assert.equal(launch(html), '#physics/thermal-particles/mission');
  assert.match(html, /ניסוי 4 מתוך 5/);
  assert.doesNotMatch(html, /מעבורת/);
  assert.equal(voice.id, 'voyage-stop-thermal-particles');
  assert.match(html, /data-preview-id="thermal-particles"/);
  assert.match(html, /href="#physics\/map\/1\/wave-rope"/);
  assert.match(html, /href="#physics\/map\/1\/electric-loop"/);
  assert.equal(launch(map(saved,['map','1','inertia'])), '#physics/inertia');
  assert.equal(launch(map(saved,['map','1','free-fall'])), '#physics/thermal-particles/mission');
  assert.doesNotMatch(map(saved,['map','2','free-fall']), /data-journey-launch|data-preview-id|data-voy-shift/);
});

test('browsing the illustrated chapter reaches every station with its own spoken question', async () => {
  const lines = new Set();
  for (const area of ['physics', 'astronomy']) {
    const meta = science[area], groups = area === 'physics' ? physicsLevels : meta.groups;
    const catalog = new Map((await meta.load()).map(scene => [scene.id, scene]));
    const store = initialScience({scenes:Object.fromEntries([...catalog.keys()].map(id => [id, {mastered:true}]))});
    const access = physicsAccess(store.scenes);
    for (const [i, chapter] of groups.entries()) {
      for (const [j, id] of chapter.ids.entries()) {
        const {html, voice} = scienceMapView(area,['map',String(i+1),id],meta,catalog,store,access);
        assert.equal(launch(html), '#' + area + '/' + id);
        assert.ok(html.includes('data-preview-id="' + id + '"'));
        const prompt = html.match(/class="voy-hook">([^<]+)</)[1];
        assert.ok(voice.text.endsWith(prompt), id);
        assert.ok(html.includes('/map/' + (i+1) + '/' + chapter.ids[(j+1)%chapter.ids.length] + '"'));
        assert.ok(!lines.has(voice.id));
        lines.add(voice.id);
      }
    }
  }
});
