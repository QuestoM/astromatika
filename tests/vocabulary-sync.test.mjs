import test from 'node:test';
import {inflateRawSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {
  addEntry,
  advanceRound,
  answerTurn,
  beginRound,
  newList,
  removeEntry,
  vocabularyState,
} from '../vocabulary-engine.js';
import { PROGRESS_KEYS, importGuestProgress, mergeProgressKey } from '../progress-merge.js';
import { DOMAINS, docLimit, validateDoc, encodeDoc, decodeDoc } from '../api/src/protocol.js';
import { fullVocabularyHistory } from './vocabulary-capacity.mjs';
import { handoff } from '../api/src/handoff.js';

const key = 'astromatika.vocabulary.v1';
const day = 86400000;
const clone = structuredClone;
const merge = (b, l, r) => mergeProgressKey(key, b, l, r);
const word = { id: 'word-sky', en: 'sky', he: 'שמיים' };
function study(state, stream, at, answer = word.en, finish = true) {
  const run = beginRound(state, [word], { mode: 'type' }, at);
  run.stream = stream;
  run.serial = (state.finished[stream] || 0) + 1;
  run.id = 'round-' + stream + ':' + run.serial;
  answerTurn(state, answer, at);
  if (finish) advanceRound(state, [word], at);
  return run;
}

test('list edits merge by membership, rename survives another addition, and removals survive stale import', () => {
  const base = vocabularyState(),
    list = newList(base, 'בכיתה', 10);
  const first = addEntry(list, 'quiet star', 'כוכב שקט', [], 11);
  const left = clone(base),
    right = clone(base);
  removeEntry(left.lists[list.id], first.id, 12);
  left.lists[list.id].name = 'למבחן';
  const different = addEntry(right.lists[list.id], 'sky', 'שמיים', [word], 14);
  const common = addEntry(left.lists[list.id], 'small moon', 'ירח קטן', [], 15);
  assert.equal(addEntry(right.lists[list.id], 'SMALL MOON', 'ירח קטן', [], 16).id, common.id);
  const result = merge(base, left, right);
  const merged = result.lists[list.id];
  assert.equal(merged.name, 'למבחן');
  assert.deepEqual(
    merged.entries.map((w) => w.id),
    [different.id, common.id],
  );
  assert.deepEqual(merge(base, right, left), result);
  assert.deepEqual(merge(base, left, result), result);
  const reimport = importGuestProgress({ [key]: base }, { [key]: result })[key];
  assert.deepEqual(reimport.lists[list.id].entries, merged.entries);
  const restored = clone(result);
  addEntry(restored.lists[list.id], first.en, first.he, [], 20);
  assert.ok(merge(result, restored, right).lists[list.id].entries.some((w) => w.id === first.id));
  const deleted = clone(result);
  deleted.lists[list.id].deleted = true;
  assert.deepEqual(merge(result, restored, deleted).lists[list.id].entries, []);
});

test('two offline reviews on different days schedule the next interval once; flashcards preserve setbacks', () => {
  const base = vocabularyState(),
    left = clone(base),
    right = clone(base);
  study(left, 'device1', 2 * day);
  study(right, 'device2', 3 * day);
  const joined = merge(base, left, right),
    record = joined.words[word.id];
  assert.equal(joined.stats.rounds, 2);
  assert.equal(record.seen, 2);
  assert.equal(record.correct, 2);
  assert.equal(record.stage, 2);
  assert.equal(record.due, 6 * day);
  assert.deepEqual(merge(base, left, joined), joined);
  assert.deepEqual(merge(base, joined, right), joined);
  assert.deepEqual(importGuestProgress({ [key]: left }, { [key]: joined })[key], joined);
  const miss = clone(joined),
    flip = clone(joined);
  study(miss, 'device1', 7 * day, 'wrong', false);
  const flash = beginRound(flip, [word], { mode: 'flash' }, 8 * day);
  flash.stream = 'device2';
  flash.current.phase = 'revealed';
  answerTurn(flip, null, 8 * day);
  const again = merge(joined, miss, flip).words[word.id];
  assert.equal(again.due, 7 * day + 600000);
  assert.equal(again.stage, 1);
  assert.equal(again.seen, 4);
});

test('same-day offline success keeps the original due time and a conflicting shared turn keeps its retry', () => {
  const base = vocabularyState(),
    a = clone(base),
    b = clone(base);
  study(a, 'device-a', day + 1000);
  study(b, 'device-b', day + 5000);
  const wordRecord = merge(base, a, b).words[word.id];
  assert.equal(wordRecord.stage, 1);
  assert.equal(wordRecord.due, 2 * day + 1000);
  assert.equal(wordRecord.correct, 2);

  beginRound(base, [word], { mode: 'type' }, day);
  const missed = clone(base),
    solved = clone(base);
  answerTurn(missed, 'wrong', day + 1000);
  answerTurn(solved, word.en, day + 5000);
  const combined = merge(base, missed, solved);
  assert.equal(combined.words[word.id].correct, 0);
  assert.equal(combined.words[word.id].stage, 0);
  assert.equal(combined.words[word.id].due, day + 1000 + 600000);
  assert.equal(combined.run.current.correct, false);
  assert.deepEqual(combined.run.retries, [word.id]);
});

test('resume a copied checkpoint once, preserve other pending rounds and close a completed checkpoint', () => {
  const base = vocabularyState();
  const original = beginRound(base, [word], { mode: 'type' }, day);
  const left = clone(base),
    right = clone(base);
  for (const side of [left, right]) answerTurn(side, word.en, day + 1);
  advanceRound(left, [word], day + 3);
  const joined = merge(base, left, right);
  assert.equal(joined.run, null);
  assert.equal(joined.words[word.id].seen, 1);
  assert.equal(joined.stats.rounds, 1);
  const a = clone(joined),
    b = clone(joined);
  const one = beginRound(a, [word], { mode: 'type' }, 2 * day);
  const two = beginRound(b, [word], { mode: 'flash' }, 2 * day + 1);
  two.stream = 'device-b';
  two.serial = 1;
  two.id = 'round-device-b:1';
  const both = merge(joined, a, b);
  assert.deepEqual([both.run.id, ...Object.keys(both.parked)].sort(), [one.id, two.id].sort());
  assert.equal(both.finished[original.stream], original.serial);
  const active = both.run.id;
  if (both.run.mode === 'flash') both.run.current.phase = 'revealed';
  answerTurn(both, both.run.mode === 'flash' ? null : word.en, 2 * day + 2);
  advanceRound(both, [word], 2 * day + 3);
  assert.ok(both.run && both.run.id !== active);
  assert.equal(both.stats.rounds, 2);
});

test('a fully practiced 5,000-word library fits the production account format and Pages guest handoff', async () => {
  assert.deepEqual(PROGRESS_KEYS,DOMAINS.map(name=>'astromatika.'+name+'.v1'));
  const value = fullVocabularyHistory();
  assert.equal(Object.keys(value.words).length, 5000);
  assert.ok(Buffer.byteLength(JSON.stringify(value)) < docLimit('vocabulary'));
  validateDoc('vocabulary', value);
  assert.deepEqual(await decodeDoc(await encodeDoc(value, 'vocabulary'), 'vocabulary'), value);
  const form = new URLSearchParams({
    target: '/#english-vocabulary',
    save: JSON.stringify({ [key]: value }),
  });
  const arrival = await handoff(
    new Request('https://example.invalid/api/academy/handoff', {
      method: 'POST',
      headers: { origin: 'https://questom.github.io' },
      body: form,
    }),
  );
  assert.equal(arrival.status, 200);
  const transfer = new Map();
  runInNewContext(arrival.body.match(/<script>([\s\S]*?)<\/script>/)[1], {
    URL,sessionStorage:{setItem:(k,v)=>transfer.set(k,v)},
    location:{origin:'https://example.invalid',replace(){}},
  });
  const stored = transfer.get('astromatika.arrival.v1');
  assert.ok(stored.startsWith('~deflate1:') && stored.length < 500000);
  const restored=JSON.parse(inflateRawSync(Buffer.from(stored.slice('~deflate1:'.length),'base64')).toString());
  assert.deepEqual(restored[key],value);
});
