import test from 'node:test';
import assert from 'node:assert/strict';
import { dialogueKey, getBookmark, markPage, nextBook, resumePage, togglePhrase } from '../dialogue-progress.js';
import { library } from '../dialogue-catalog.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';
import { validateDoc } from '../api/src/protocol.js';

const empty = {page: 1, seen: [], saved: []};
const merge = (base, left, right) => mergeProgressKey(dialogueKey, base, left, right);
const lengths = Object.fromEntries(library.map(({id, pages}) => [id, pages]));

function accounts(t) {
  const previous = globalThis.window;
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const profiles = new Map();
  let id = 'first', writes = 0;
  globalThis.window = {AstroAccounts: {
    confirmedProgress: key => key === dialogueKey && id !== 'guest' ? {} : null,
    load(key) {
      assert.notEqual(id, 'guest');
      assert.equal(key, dialogueKey);
      return structuredClone(profiles.get(id) ?? {});
    },
    save(key, doc) {
      assert.notEqual(id, 'guest');
      assert.equal(key, dialogueKey);
      validateDoc('dialogue', doc);
      profiles.set(id, structuredClone(doc));
      writes++;
    },
  }};
  return {
    switchTo(name) { id = name; },
    read: () => structuredClone(profiles.get(id)),
    restore: doc => profiles.set(id, structuredClone(doc)),
    writes: () => writes,
  };
}

test('each signed-in reader can jump directly to any panel with a separate bookmark per language and story', t => {
  const d = accounts(t);
  assert.deepEqual(getBookmark('en', 'runway'), empty);
  assert.deepEqual(markPage('en', 'runway', 18), {page: 18, seen: [18], saved: []});
  markPage('en', 'runway', 4);
  togglePhrase('en', 'runway', 18);
  const state = togglePhrase('en', 'runway', 4);
  assert.deepEqual(state, {page: 4, seen: [4, 18], saved: [4, 18]});
  state.saved.pop();
  state.seen.length = 0;
  assert.deepEqual(getBookmark('it', 'runway'), empty);
  assert.deepEqual(getBookmark('en', 'scoop'), empty);
  assert.deepEqual(togglePhrase('it', 'midnight', 3), {page: 1, seen: [], saved: [3]});
  d.switchTo('other');
  assert.deepEqual(getBookmark('en', 'runway'), empty);
  markPage('en', 'runway', 11);
  d.switchTo('first');
  assert.deepEqual(getBookmark('en', 'runway'), {page: 4, seen: [4, 18], saved: [4, 18]});
  const writes = d.writes();
  for (const args of [['fr','runway',1], ['en','unknown',1], ['en','scoop',0], ['it','scoop',19],
    ['en','scoop',2.5], ['it','scoop','2']]) {
    markPage(...args);
    togglePhrase(...args);
  }
  d.switchTo('guest');
  assert.deepEqual(markPage('en', 'scoop', 14), empty);
  d.switchTo('first');
  delete window.AstroAccounts.confirmedProgress;
  assert.deepEqual(togglePhrase('en', 'runway', 2), empty);
  assert.equal(d.writes(), writes);
});

test('offline visits merge in either order, including rereading, a phrase removal and a second language', t => {
  const d = accounts(t);
  t.mock.timers.enable({apis: ['Date'], now: 1000});
  markPage('en', 'scoop', 6);
  togglePhrase('en', 'scoop', 6);
  const base = d.read();
  t.mock.timers.tick(50);
  markPage('en', 'scoop', 18);
  togglePhrase('en', 'scoop', 18);
  markPage('it', 'scoop', 10);
  const left = d.read();
  d.restore(base);
  t.mock.timers.tick(50);
  markPage('en', 'scoop', 1);
  togglePhrase('en', 'scoop', 6);
  togglePhrase('en', 'scoop', 1);
  const right = d.read();
  const result = merge(base, left, right);
  assert.deepEqual(merge(base, right, left), result);
  assert.deepEqual(merge(base, left, result), result);
  assert.deepEqual(importGuestProgress({[dialogueKey]: left}, {[dialogueKey]: right})[dialogueKey], result);
  d.restore(result);
  assert.deepEqual(getBookmark('en', 'scoop'), {page: 1, seen: [1, 6, 18], saved: [1, 18]});
  assert.deepEqual(getBookmark('it', 'scoop'), {page: 10, seen: [10], saved: []});
  // Edits on a device whose clock runs behind must supersede acknowledged changes.
  t.mock.timers.setTime(900);
  markPage('en', 'scoop', 6);
  togglePhrase('en', 'scoop', 6);
  d.restore(merge(result, d.read(), result));
  assert.deepEqual(getBookmark('en', 'scoop'), {page: 6, seen: [1, 6, 18], saved: [1, 6, 18]});
});

test('simultaneous changes converge and import keeps only recognized reading data', () => {
  const book = {page: 6, at: 99, seen: [6], marks: {6: {on: true, at: 100}}};
  const left = {books: {'it-midnight': book}};
  const right = {books: {'it-midnight': {page: 9, at: 99, seen: [6, 9], marks: {6: {on: false, at: 100}}}}};
  assert.deepEqual(merge({}, left, right), right);
  assert.deepEqual(merge({}, right, left), right);
  const damaged = {notes: 'discard', books: {unknown: book, 'it-midnight': {
    ...book, seen: [0, 6, 6, 19, '2'], marks: {...book.marks, 2: {on: 'yes', at: 101}, 19: book.marks[6]},
  }}};
  assert.deepEqual(importGuestProgress({[dialogueKey]: damaged})[dialogueKey], left);
});

test('the final panel can be revisited and unsaved, and each edition rejects out-of-range edits', t => {
  const d = accounts(t);
  assert.equal(dialogueKey, 'astromatika.dialogue.v1');
  for (const lang of ['en', 'it']) {
    for (const [id, last] of Object.entries(lengths)) {
      const expected = {page: last, seen: [last], saved: [last]};
      markPage(lang, id, last);
      assert.deepEqual(togglePhrase(lang, id, last), expected);
      const writes = d.writes();
      for (const bad of [0, -1, last + 1, last - 0.5, String(last), null]) {
        assert.deepEqual(markPage(lang, id, bad), expected);
        assert.deepEqual(togglePhrase(lang, id, bad), expected);
      }
      assert.equal(d.writes(), writes);
      assert.deepEqual(togglePhrase(lang, id, last), {...expected, saved: []});
      assert.equal(d.read().books[lang + '-' + id].marks[last].on, false);
    }
  }
});

test('a stale last-page star cannot return when both lengths and languages merge', t => {
  const d = accounts(t);
  t.mock.timers.enable({apis: ['Date'], now: 1000});
  markPage('it', 'runway', 18);
  markPage('en', 'radio', 48);
  togglePhrase('en', 'radio', 48);
  const base = d.read();
  t.mock.timers.tick(10);
  markPage('en', 'radio', 32);
  togglePhrase('en', 'radio', 32);
  markPage('it', 'balloon', 48);
  const left = d.read();
  d.restore(base);
  t.mock.timers.tick(10);
  markPage('en', 'radio', 19);
  togglePhrase('en', 'radio', 48);
  togglePhrase('it', 'radio', 48);
  const right = d.read();
  const result = merge(base, left, right);
  assert.deepEqual(merge(base, right, left), result);
  assert.deepEqual(merge(base, result, left), result);
  assert.deepEqual(importGuestProgress({[dialogueKey]: left}, {[dialogueKey]: right})[dialogueKey], result);
  validateDoc('dialogue', result);
  d.restore(result);
  assert.deepEqual(getBookmark('en', 'radio'), {page: 19, seen: [19, 32, 48], saved: [32]});
  assert.deepEqual(getBookmark('it', 'radio'), {page: 1, seen: [], saved: [48]});
  assert.deepEqual(getBookmark('it', 'balloon'), {page: 48, seen: [48], saved: []});
  assert.deepEqual(getBookmark('it', 'runway'), {page: 18, seen: [18], saved: []});
  assert.deepEqual(togglePhrase('en', 'radio', 48).saved, [32, 48]);
});

test('import strips invalid panel numbers independently for each story length', () => {
  const mark = {on: true, at: 101};
  const shared = {page: 18, at: 100, seen: [18, 19, 48, 49], marks: {18: mark, 19: mark, 48: mark, 49: mark}};
  const mixed = {books: {'en-scoop': shared, 'en-balloon': shared, 'de-radio': shared}};
  assert.deepEqual(importGuestProgress({[dialogueKey]: mixed})[dialogueKey], {books: {
    'en-scoop': {...shared, seen: [18], marks: {18: mark}},
    'en-balloon': {...shared, seen: [18, 19, 48], marks: {18: mark, 19: mark, 48: mark}},
  }});
});

test('the shelf invites her back to an unfinished story, then to a new one, and a finished story starts over', t => {
  const d = accounts(t);
  t.mock.timers.enable({apis: ['Date'], now: 1000});
  const ids = ['frame', 'runway', 'midnight', 'scoop'];
  const read = (id, pages) => pages.forEach(page => { t.mock.timers.tick(5); markPage('en', id, page); });
  const all = Array.from({length: 18}, (_, i) => i + 1);
  assert.equal(nextBook('en', ids), 'frame');
  assert.equal(resumePage('en', 'frame'), 1);
  read('scoop', [1, 2, 7]);
  assert.equal(nextBook('en', ids), 'scoop');
  assert.equal(resumePage('en', 'scoop'), 7);
  read('midnight', [3]);
  assert.equal(nextBook('en', ids), 'midnight');
  assert.equal(nextBook('it', ids), 'frame');
  // Looking at the last panel is not the same as reading the story.
  read('midnight', [18]);
  assert.equal(resumePage('en', 'midnight'), 18);
  assert.equal(nextBook('en', ids), 'midnight');
  read('midnight', all);
  assert.equal(resumePage('en', 'midnight'), 1);
  assert.equal(nextBook('en', ids), 'scoop');
  read('scoop', all);
  assert.equal(nextBook('en', ids), 'frame');
  // Opening a finished book again keeps its place.
  read('scoop', [5]);
  assert.equal(resumePage('en', 'scoop'), 5);
  assert.equal(nextBook('en', ids), 'frame');
  read('frame', all);
  read('runway', all);
  assert.equal(nextBook('en', ids), undefined);
  assert.equal(nextBook('en', ['radio']), 'radio');
  // Where to resume is worked out from the bookmark. Nothing new is saved.
  assert.deepEqual(Object.keys(getBookmark('en', 'scoop')), ['page', 'seen', 'saved']);
  d.switchTo('guest');
  assert.equal(nextBook('en', ids), 'frame');
  assert.equal(resumePage('en', 'scoop'), 1);
});

test('all panels and phrase edits in both languages fit in a single account save', t => {
  const d = accounts(t);
  for (const lang of ['en', 'it']) {
    for (const [id, length] of Object.entries(lengths)) {
      const pages = Array.from({length}, (_, i) => i + 1);
      for (const page of pages) {
        markPage(lang, id, page);
        togglePhrase(lang, id, page);
      }
      assert.deepEqual(getBookmark(lang, id), {page: length, seen: pages, saved: pages});
    }
  }
  assert.equal(Object.keys(d.read().books).length, library.length * 2);
  assert.ok(Buffer.byteLength(JSON.stringify(d.read())) < 55000);
});
