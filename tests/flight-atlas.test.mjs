import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, tracks } from '../catalog.js';
import { flightAtlas, flightAtlasModel } from '../flight-atlas.js';
import { atlasProjection } from '../flight-atlas-scene.js';

function snapshots(account = {}) {
  return Object.entries(tracks).map(([id, t]) => {
    const saved = account[id] || {};
    return { id, t, saved, s: t.summary(saved) };
  });
}

test('a new journal shows every catalogue track once and starts at a playable destination', () => {
  const { worlds, first } = flightAtlasModel(areas, snapshots(), 'typing');
  assert.deepEqual(
    worlds.map((w) => w.id),
    areas.map((a) => a.id)
  );
  const all = worlds.flatMap((w) => w.games);
  assert.deepEqual(all.map((g) => g.id).sort(), Object.keys(tracks).sort());
  assert.ok(
    all.every((g) => !g.active && !g.resume && g.done === 0 && g.href === tracks[g.id].href)
  );
  assert.equal(worlds[first].games[worlds[first].first].id, 'math');
});

test('a legitimate resume follows the latest played game without exposing private saved fields', () => {
  const entries = snapshots({
    math: {
      completed: { '2-2-field': true },
      lastMission: { world: 2 },
      hiddenTestMarker: 'account-private-fixture'
    },
    morse: { foundation: { started: true } }
  });
  const { worlds, first } = flightAtlasModel(areas, entries, 'morse');
  assert.equal(worlds[first].games[worlds[first].first].id, 'morse');
  const math = worlds.flatMap((w) => w.games).find((g) => g.id === 'math');
  assert.deepEqual(
    [math.done, math.total, math.resume, math.href],
    [1, 24, true, './math.html?mode=resume']
  );
  const markup = flightAtlas(areas, entries, 'morse');
  assert.doesNotMatch(markup, /account-private-fixture|hiddenTestMarker/);
  assert.match(markup, /<select data-fa-world>/);
  assert.match(markup, /<select data-fa-game>/);
  assert.match(markup, /data-fa-launch href="#morse"/);
  assert.match(markup, /href="#log"/);
});

test('certification and completion read the same original measure as the journal', () => {
  const page = flightAtlasModel(
    areas,
    snapshots({ morse: { completed: [0, 1, 2, 3, 4, 5], certified: true } }),
    'morse'
  );
  const w = page.worlds[page.first],
    g = w.games[w.first];
  assert.deepEqual([g.id, g.done, g.total, g.resume], ['morse', 7, 7, false]);
  assert.match(g.detail, /מבחן הקשר/);
  assert.equal(g.href, '#morse');
});

test('the same geometry hits the same spot after a turn, including at phone size', () => {
  const count = areas.length,
    radius = 89;
  for (const [width, height] of [
    [1024, 650],
    [300, 212]
  ]) {
    const front = atlasProjection(width, height, 0)([0, 0, radius]);
    const back = atlasProjection(width, height, 0)([0, 0, -radius]);
    assert.ok(front.y > back.y);
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count;
      const point = atlasProjection(
        width,
        height,
        angle
      )([radius * Math.sin(angle), 0, radius * Math.cos(angle)]);
      assert.ok(Math.abs(point.x - front.x) < 1e-8);
      assert.ok(Math.abs(point.y - front.y) < 1e-8);
      assert.ok(point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height);
    }
  }
});
