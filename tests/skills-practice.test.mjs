import assert from 'node:assert/strict';
import test from 'node:test';
import { typingStages, chooseLines } from '../typing.js';
import { tracks } from '../catalog.js';
import { makeStationQueue } from '../morse.js';

test('every typing message uses taught positions and practice stays distinct from assessments', () => {
  const known = new Set(' ');
  for (const [index, lesson] of typingStages.entries()) {
    for (const key of lesson.letters) known.add(key);
    for (const line of [lesson.words, ...(lesson.messages || []), ...lesson.checks])
      assert.ok([...line].every((letter) => known.has(letter)), line);
    const practice = chooseLines(index, 'practice', {});
    assert.equal(practice.length, 3);
    assert.ok(practice.every((line) => !lesson.checks.includes(line)));
    if (lesson.messages) {
      assert.equal(new Set(lesson.messages).size, 6);
      assert.ok(lesson.messages.includes(practice[2]));
    }
  }
});

test('typing practice revisits a difficult key in a complete message and appears in the journal', () => {
  const [warmup, words, message] = chooseLines(4, 'practice', { ז: 7 });
  for (const text of [warmup, words, message]) assert.ok(text.includes('ז'));
  const summary = tracks.typing.summary({ practiced: [0, 1], passed: [], completed: 0 });
  assert.equal(summary.done, 0);
  assert.match(summary.label, /2 תחנות/);
});

test('Morse missions close with a related call and reply after practicing word gaps', () => {
  for (let station = 0; station < 6; station++) {
    const queue = makeStationQueue(station);
    const [call, reply] = queue.slice(-2);
    assert.equal(call.kind, 'rx');
    assert.equal(reply.kind, 'tx');
    assert.ok(Number.isInteger(call.scene));
    assert.equal(call.scene, reply.scene);
    assert.notEqual(call.target, reply.target);
    assert.ok(queue.some((item) => item.focus === 'spacing'));
    const delivered = Array.from({length: 2}, (_, i) => station + '-' + i);
    assert.equal(makeStationQueue(station, {}, delivered).at(-1).scene, 2);
  }
});
