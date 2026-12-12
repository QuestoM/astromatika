import assert from 'node:assert/strict';
import test from 'node:test';
import { typingStages, chooseLines, keyPractice } from '../typing.js';
import { middotCards, middotInvitations } from '../middot-cards.js';
import { tracks } from '../catalog.js';
import { makeStationQueue } from '../morse.js';

test('every typing message uses taught positions and practice stays distinct from assessments', () => {
  const known = new Set(' ');
  for (const [index, lesson] of typingStages.entries()) {
    for (const key of lesson.letters) known.add(key);
    for (const line of [lesson.words, ...(lesson.messages || []), ...lesson.checks])
      assert.ok([...line].every((letter) => known.has(letter)), line);
    assert.ok(lesson.checks.length >= 10);
    assert.equal(new Set(lesson.checks).size, lesson.checks.length);
    assert.ok(lesson.checks.every(test => !lesson.messages?.includes(test)));
    const practice = chooseLines(index, 'practice', {});
    assert.equal(practice.length, 3);
    assert.ok(practice.every((line) => !lesson.checks.includes(line)));
    if (lesson.messages) {
      assert.equal(new Set(lesson.messages).size, lesson.messages.length);
      assert.ok(lesson.messages.length >= 14);
      assert.ok(lesson.messages.includes(practice[2]));
    }
  }
});

test('an optional break from typing follows two girls sharing a keyboard', () => {
  const teaser = middotInvitations.find(item => item.area === 'skills' && item.context === 'keyboard');
  assert.match(teaser.text, /מקלדת/);
  assert.match(middotCards.find(item => item.id === teaser.card).scene, /מקלדת/);
});

test('a fresh independent attempt covers all new letters and changes both passages', () => {
  for (const [stage, lesson] of typingStages.entries()) {
    const count = stage === 7 ? 3 : 2;
    const previous = chooseLines(stage, 'check', {});
    const attempt = chooseLines(stage, 'check', {}, previous);
    assert.ok(attempt.slice(-count).every(text => lesson.checks.includes(text) && !previous.includes(text)));
    assert.ok([...lesson.letters].every(key => attempt.join('').includes(key)));
  }
});

test('typing practice revisits a difficult key in a complete message and appears in the journal', () => {
  const [warmup, words, message] = chooseLines(4, 'practice', { ז: 7 });
  for (const text of [warmup, words, message]) assert.ok(text.includes('ז'));
  const summary = tracks.typing.summary({ practiced: [0, 1], passed: [], completed: 0 });
  assert.equal(summary.done, 0);
  assert.match(summary.label, /2 תחנות/);
});

test('each taught key can be repaired alone, in words and in an actual message', () => {
  const known = new Set(' ');
  for (const [stage, lesson] of typingStages.entries()) {
    for (const key of lesson.letters) known.add(key);
    for (const target of known) {
      const lines = keyPractice(stage, target);
      assert.equal(lines.length, 3);
      for (const line of lines) {
        assert.ok(line.includes(target), line);
        assert.ok([...line].every(letter => known.has(letter)), line);
      }
      assert.ok(!lesson.checks.includes(lines[2]));
    }
  }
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
