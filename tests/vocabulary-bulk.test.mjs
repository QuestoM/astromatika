import assert from 'node:assert/strict';
import test from 'node:test';
import { addEntry, importVocabularyPaste, newList, parseVocabularyPaste, vocabularyState } from '../vocabulary-engine.js';

const inventory = [
  { id: 'word-moon', en: 'moon', he: 'ירח' },
  { id: 'word-fox', en: 'fox', he: 'שועל' },
  { id: 'word-light', en: 'light', he: 'אור' },
];

test('classroom paste accepts spreadsheet and hand-typed pairs, and fills known single words', () => {
  const list = newList(vocabularyState(), 'מהכיתה');
  const input = [
    '  MOON  ',
    'red kite\tעפיפון אדום',
    'little fox → שועל קטן',
    'night sky => שמי לילה',
    'blue-green - כחול־ירוק',
  ].join('\r\n');
  const report = parseVocabularyPaste(input, list, inventory);
  assert.equal(report.added, 5);
  assert.equal(report.duplicates, 0);
  assert.equal(report.invalid, 0);
  assert.deepEqual(report.rows.map(row => row.line), [1, 2, 3, 4, 5]);
  assert.ok(report.rows.every(row => row.status === 'new'));
  assert.deepEqual(report.rows.map(row => [row.en.toLowerCase(), row.he]), [
    ['moon', 'ירח'], ['red kite', 'עפיפון אדום'], ['little fox', 'שועל קטן'],
    ['night sky', 'שמי לילה'], ['blue-green', 'כחול־ירוק'],
  ]);
  assert.deepEqual(list.entries, [], 'preview must not write to the list');
});

test('existing pairs and repeated rows deduplicate without losing alternate meanings or writing to other lists', () => {
  const state = vocabularyState();
  const list = newList(state, 'השיעור');
  const other = newList(state, 'בבית');
  addEntry(list, 'moon', 'ירח', inventory);
  addEntry(other, 'light', 'אור', inventory);
  const text = 'MoOn\n  Moon  → ירח\nFOX\nfox - שועל\nlight\nlight => קל משקל';
  const snapshot = structuredClone(state);
  const report = parseVocabularyPaste(text, list, inventory);
  assert.deepEqual(report.rows.map(row => row.status), ['duplicate', 'duplicate', 'new', 'duplicate', 'new', 'new']);
  assert.deepEqual([report.added, report.duplicates, report.invalid], [3, 3, 0]);
  assert.deepEqual(state, snapshot);
  importVocabularyPaste(text, list, inventory, 123);
  assert.deepEqual(list.entries.map(row => row.id).slice(0, 3), ['word-moon', 'word-fox', 'word-light']);
  assert.match(list.entries.at(-1).id, /^custom-/);
  const manual = newList(vocabularyState(), 'השוואה');
  assert.equal(list.entries.at(-1).id, addEntry(manual, 'light', 'קל משקל', inventory).id);
  assert.deepEqual(other, snapshot.lists[other.id]);
  const saved = structuredClone(list);
  const retry = importVocabularyPaste(text, list, inventory);
  assert.deepEqual([retry.added, retry.duplicates, retry.invalid], [0, 6, 0]);
  assert.deepEqual(list, saved);
});

test('an unknown unpaired word remains a flagged line, with the valid preview intact for editing', () => {
  const list = newList(vocabularyState(), 'מילים שאספתי');
  const report = importVocabularyPaste('moon\nmoonpath\nwalking fox → שועל הולך', list, inventory);
  assert.equal(report.invalid, 1);
  assert.deepEqual(report.rows.map(row => [row.line, row.status]), [[1, 'new'], [2, 'invalid'], [3, 'new']]);
  assert.ok(report.rows[1].reason, 'the learner needs a reason to repair this row');
  assert.deepEqual(list.entries, []);
  const edited = importVocabularyPaste('moon\nmoonpath → שביל ירח\nwalking fox → שועל הולך', list, inventory);
  assert.deepEqual([edited.added, edited.invalid], [3, 0]);
  assert.equal(list.entries.length, 3);
});

test('blank lines preserve the original error locations and malformed rows cannot commit a partial list', () => {
  const list = newList(vocabularyState(), 'תיקון');
  addEntry(list, 'moon', 'ירח', inventory);
  const snapshot = structuredClone(list);
  const input = [
    'fox', '', 'שלג → snow', 'snow → שלג → קר', 'snow →', 'a'.repeat(81) + ' → שלג',
    'ice → ' + 'ש'.repeat(161), '',
  ].join('\n');
  const result = importVocabularyPaste(input, list, inventory);
  assert.deepEqual(result.rows.filter(row => row.status === 'invalid').map(row => row.line), [3, 4, 5, 6, 7]);
  assert.deepEqual(list, snapshot);
  list.deleted = true;
  importVocabularyPaste('fox', list, inventory);
  assert.deepEqual(list.entries, snapshot.entries);
});
