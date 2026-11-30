import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { areas, gameHref, gamesIn, tracks } from '../catalog.js';
import { MORSE } from '../morse.js';

const root = new URL('../', import.meta.url);
function assertSiblingIds(items) {
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  for (const item of items) assert.match(item.id, /^[a-z][a-z0-9-]*$/);
}

test('area, subject and topic links are unambiguous and every game has artwork and an entry point', () => {
  assertSiblingIds(areas);
  for (const area of areas) {
    assert.ok(existsSync(new URL('assets/' + area.art, root)), area.art);
    assertSiblingIds(area.subjects);
    for (const subject of area.subjects) {
      assertSiblingIds(subject.topics);
      for (const topic of subject.topics) {
        assertSiblingIds(topic.games);
        for (const game of topic.games) {
          assert.ok(existsSync(new URL('assets/' + game.art, root)), game.art);
          assert.ok(Object.hasOwn(tracks, game.track), game.id);
        }
      }
    }
  }
});

test('the four original stars each open their own game', () => {
  const math = areas.flatMap(gamesIn).filter((game) => game.track === 'math');
  assert.deepEqual(
    math.map(gameHref).sort(),
    [0, 1, 2, 3].map((i) => './math.html?world=' + i),
  );
});

test('first visit, old math saves and final Morse assessment have distinct summaries', () => {
  for (const track of Object.values(tracks)) assert.equal(track.summary({}).done, 0);
  assert.equal(tracks.math.summary({ completed: { '0-0': true, '3-2': true, '0-8': true } }).done, 2);
  const course = { completed: [0, 1, 2, 3, 4, 5] };
  assert.equal(tracks.morse.summary(course).done, 6);
  assert.equal(tracks.morse.summary({ ...course, certified: true }).done, 7);
  assert.equal(tracks.typing.summary({ completed: 8 }).done, 8);
});

test('Hebrew Morse assigns a unique signal to every basic letter in transmission order', () => {
  assert.deepEqual(Object.keys(MORSE).sort(), [...'אבגדהוזחטיכלמנסעפצקרשת'].sort());
  assert.equal(new Set(Object.values(MORSE)).size, 22);
  assert.deepEqual(
    [...'ותאנ'].map((c) => MORSE[c]),
    ['.', '-', '.-', '-.'],
  );
  for (const signal of Object.values(MORSE)) assert.match(signal, /^[.-]{1,4}$/);
});
