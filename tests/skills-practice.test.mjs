import assert from 'node:assert/strict';
import test from 'node:test';
import { typingStages, chooseLines, keyPractice, readingRows, slipText, typedSince } from '../typing.js';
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

test('a wrong key is named, and only practice points the way to the right one', () => {
  const guided = {guided:true};
  for (const [pressed, expected, options, text] of [
    ['ג', 'כ', guided, 'הקשת ג. עכשיו כ, מקש אחד ימינה.'],
    ['ל', 'י', guided, 'הקשת ל. עכשיו י, שני מקשים שמאלה.'],
    ['כ', 'ר', guided, 'הקשת כ. עכשיו ר, שורה אחת למעלה.'],
    ['כ', 'ה', guided, 'הקשת כ. עכשיו ה, שורה אחת למטה.'],
    ['ש', 'ח', guided, 'הקשת ש. עכשיו ח, באצבע מורה ביד ימין.'],
    ['ג', ' ', guided, 'הקשת ג. עכשיו רווח, באגודל.'],
    [' ', 'ז', guided, 'הקשת רווח. עכשיו ז, בזרת ביד שמאל.'],
    ['ץ', '.', guided, 'הקשת ץ. עכשיו נקודה, מקש אחד ימינה.'],
    ['7', 'כ', guided, 'הקשת על מקש אחר. עכשיו כ, באצבע מורה ביד שמאל.'],
    ['F', 'כ', {guided:true, shift:true}, 'החזקת גם את Shift. עכשיו כ, באצבע מורה ביד שמאל.'],
    // An independent flight has no map and no fingers.
    ['ג', 'כ', {}, 'הקשת ג. עכשיו כ.'],
    ['ש', 'ח', {}, 'הקשת ש. עכשיו ח.'],
    // A phone keyboard has the same rows, without a place for ten fingers.
    ['ג', 'כ', {guided:true, virtual:true}, 'הקשת ג. עכשיו כ, מקש אחד ימינה.'],
    ['ש', 'ח', {guided:true, virtual:true}, 'הקשת ש. עכשיו ח.'],
    ['f', 'כ', {guided:true, virtual:true}, 'המקלדת באנגלית. עברי לעברית והקישי כ.'],
  ]) assert.equal(slipText(pressed, expected, options), text);
  // Every key can be missed for every other one, and the way back is opposite to the way there.
  const letters = [...new Set(typingStages.flatMap(s => [...s.letters]))], opposite = {ימינה:'שמאלה', שמאלה:'ימינה', למעלה:'למטה', למטה:'למעלה'};
  for (const a of letters) for (const b of letters) {
    if (a === b) continue;
    const [there, back] = [slipText(a, b, guided), slipText(b, a, guided)].map(text => /(ימינה|שמאלה|למעלה|למטה)\.$/.exec(text)?.[1]);
    assert.equal(back, opposite[there], a + ' / ' + b);
  }
});

test('a phone keyboard that rewrites the open word adds one press at a time', () => {
  const press = (steps) => {
    let seen = '';
    return steps.map(value => { const added = typedSince(seen, value); seen = value; return added.join(''); });
  };
  assert.deepEqual(press(['כ', 'כח', 'כחכ', 'כחכ ']), ['כ', 'ח', 'כ', ' ']);
  // The space that closes a word may come with a letter the keyboard corrected. She pressed only the space.
  assert.deepEqual(press(['שלןם', 'שלום ']), ['שלןם', ' ']);
  assert.deepEqual(press(['כח', 'כ', '']), ['כח', '', '']);
});

test('a passage splits between words into rows that join back into the same passage', () => {
  const texts = typingStages.flatMap(s => [s.words, ...(s.messages || []), ...s.checks]);
  for (const text of texts) for (const max of [5, 8, 12, 18, 22, 36, 46]) {
    const rows = readingRows(text, max);
    assert.equal(rows.map(([from, end]) => text.slice(from, end)).join(''), text);
    for (const [i, [from, end]] of rows.entries()) {
      // A row holds one word too long for it, or whole words and the space after them.
      const words = text.slice(from, end).trimEnd();
      assert.ok(words.length <= max, max + ': ' + words);
      if (i < rows.length - 1 && text.slice(from, end).includes(' ')) assert.equal(text[end - 1], ' ');
    }
  }
  assert.deepEqual(readingRows('כח חכ', 2), [[0, 3], [3, 5]]);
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
