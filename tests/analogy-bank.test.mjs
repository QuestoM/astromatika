import test from 'node:test';
import assert from 'node:assert/strict';
import { analogyBank, analogyGuides } from '../bank-analogies.js';

const fields = ['id', 'family', 'prompt', 'hint', 'explanation'];
const normalize = (s) =>
  s
    .normalize('NFKD')
    .replace(/[\u0591-\u05C7]/gu, '')
    .replace(/[־\-]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
const textPair = ([first, second]) => [first, second].map(normalize).join(' | ');
const halves = (pair) => pair.split(' — ');
const asKey = (pair) => textPair(halves(pair));
const unorderedKey = (pair) => [...pair].map(normalize).sort().join(' | ');
const records = Object.keys(analogyGuides).map((family) => [
  family,
  analogyBank.filter((q) => q.family === family),
]);

test('234 distinct Hebrew stems, not option shuffles or mirrors of another stem', () => {
  assert.equal(analogyBank.length, 234);
  assert.equal(new Set(analogyBank.map((q) => q.id)).size, analogyBank.length);
  assert.equal(new Set(analogyBank.map((q) => unorderedKey(q.pair))).size, analogyBank.length);
  assert.equal(
    new Set(analogyBank.map((q) => q.choices.map(asKey).sort().join('/'))).size,
    analogyBank.length,
  );
  assert.equal(new Set(analogyBank.map((q) => q.hint)).size, analogyBank.length);
  for (const q of analogyBank) {
    for (const field of fields)
      assert.ok(typeof q[field] === 'string' && q[field].length, q.id + ' ' + field);
    assert.equal(q.pair.length, 2);
    assert.ok(q.prompt.includes(q.pair.join(' — ')), q.id);
    assert.ok(q.explanation.length > 35 && q.explanation.length <= 200, q.id);
    assert.ok(q.hint.length > 15, q.id);
    assert.equal(q.choices.length, 4);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    assert.equal(new Set(q.choices.map(asKey)).size, 4, q.id);
    for (const choice of q.choices) {
      const parts = halves(choice);
      assert.equal(parts.length, 2, q.id);
      assert.ok(
        parts.every((s) => /[א-ת]/u.test(s)),
        q.id,
      );
      assert.notEqual(normalize(parts[0]), normalize(parts[1]), q.id);
      assert.notEqual(unorderedKey(parts), unorderedKey(q.pair), q.id + ' stem in choices');
    }
    assert.equal(q.choiceHints.length, 4, q.id);
    assert.equal(q.choiceHints[q.answer], '', q.id);
    for (const [i, h] of q.choiceHints.entries()) {
      if (i !== q.answer) assert.ok(h.length >= 18 && !h.includes(q.choices[q.answer]), q.id);
    }
  }
});

test('every relation and difficulty has coverage; answer locations remain balanced', () => {
  assert.equal(records.length, 13);
  for (const [family, rows] of records) {
    assert.equal(rows.length, 18, family);
    for (const level of [1, 2, 3])
      assert.equal(rows.filter((r) => r.level === level).length, 6, family);
    for (const row of rows) assert.match(row.id, new RegExp('^analogy-' + family + '-\\d{2}$'));
  }
  for (const level of [1, 2, 3]) {
    const rows = analogyBank.filter((q) => q.level === level);
    assert.equal(rows.length, 78);
    for (const i of [0, 1, 2, 3]) assert.ok([19, 20].includes(rows.filter((q) => q.answer === i).length));
  }
});

test('a stem, a keyed answer and a distractor never expose one another, even in reverse', () => {
  const stems = new Set(analogyBank.map((q) => unorderedKey(q.pair)));
  const correct = new Set(analogyBank.map((q) => unorderedKey(halves(q.choices[q.answer]))));
  const foils = new Set(
    analogyBank.flatMap((q) =>
      q.choices.filter((_, i) => i !== q.answer).map((c) => unorderedKey(halves(c))),
    ),
  );
  assert.equal(stems.size, 234);
  assert.equal(correct.size, 234);
  assert.ok(foils.size >= 220);
  for (const pair of stems)
    assert.ok(!correct.has(pair) && !foils.has(pair), 'stem reused: ' + pair);
  for (const pair of correct) assert.ok(!foils.has(pair), 'keyed answer reused as a foil: ' + pair);
});

test('keyed direction matches reviewed examples from every semantic family', () => {
  const expected = {
    measure: ['דקה', 'משך הפסקה', 'שבוע — משך חופשה'],
    synonyms: ['מהיר', 'זריז', 'חביב — נחמד'],
    opposites: ['פתוח', 'סגור', 'עמוק — רדוד'],
    intensity: ['חמים', 'לוהט', 'מתקתק — מתוק כדבש'],
    'part-whole': ['גלגל', 'אופניים', 'כנף — מטוס'],
    category: ['תפוח', 'פרי', 'גזר — ירק'],
    'tool-function': ['מספריים', 'לגזור', 'מסחטה — לסחוט מיץ'],
    'material-product': ['צמר', 'צעיף סרוג', 'קש — כובע קש'],
    workplace: ['מורה', 'בית ספר', 'מלצרית — מסעדה'],
    contents: ['קלמר', 'עפרונות', 'קערת פירות — פירות'],
    sequence: ['פתיחת מעטפה סגורה', 'הוצאת המכתב מתוכה', 'פתיחת ברז סגור — זרימת מים ממנו'],
    protection: ['מטרייה', 'הירטבות מגשם', 'מעיל חורף — חשיפה לקור'],
    creator: ['ציירת', 'ציור', 'בונה עפיפונים — עפיפון'],
  };
  for (const [family, [a, b, answer]] of Object.entries(expected)) {
    const q = analogyBank.find((q) => q.family === family && q.pair[0] === a && q.pair[1] === b);
    assert.ok(q, family);
    assert.equal(q.choices[q.answer], answer, family);
  }
});

test('worked guides are separate from exercises and ambiguous word senses are contextualized', () => {
  const questions = new Set(
    analogyBank.flatMap((q) => [
      unorderedKey(q.pair),
      ...q.choices.map((c) => unorderedKey(halves(c))),
    ]),
  );
  const models = new Set();
  for (const [family, guide] of Object.entries(analogyGuides)) {
    assert.ok(guide.title && guide.explanation.length > 30, family);
    for (const model of [guide.example, guide.match]) {
      assert.equal(halves(model).length, 2);
      const key = unorderedKey(halves(model));
      assert.ok(!questions.has(key) && !models.has(key), family + ': ' + model);
      models.add(key);
    }
  }
  const stem = (first, second) =>
    analogyBank.find((q) => q.pair[0] === first && q.pair[1] === second);
  assert.match(stem('בית', 'שיר').hint, /שורות/);
  assert.match(stem('קל', 'כבד').hint, /תיק/);
  assert.match(stem('מחט תפירה', 'לתפור').explanation, /תפירה/);
  assert.match(stem('אור עמום', 'אור מסנוור').explanation, /חזק/);
  assert.match(stem('גלגל', 'אופניים').choiceHints.join(' '), /מי מהם מופיע ראשון/);
  assert.match(stem('חמים', 'לוהט').choiceHints.join(' '), /באיזה צד/);
});
