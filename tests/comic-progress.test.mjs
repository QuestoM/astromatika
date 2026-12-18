import assert from 'node:assert/strict';
import test from 'node:test';
import { bookmarkComic, chooseComic, comicKey, comicState, lastComicBookmark } from '../comic-progress.js';
import { comicTitles } from '../comic-titles.js';
import { validComicDocument } from '../api/src/comic-document.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';

const empty = () => ({ choices: {}, bookmarks: {} });
const crew = Object.keys(comicTitles);
const merge = (base, left, right) => mergeProgressKey(comicKey, base, left, right);

function accounts(t) {
  const previous = globalThis.window;
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const profiles = new Map();
  let current = 'first', verified = true, supports = true, reads = 0, writes = 0;
  globalThis.window = {AstroAccounts:{
    canPlay: () => verified && current !== 'guest',
    confirmedProgress: key => supports && verified && current !== 'guest' && key === comicKey ? {} : null,
    load(key) { assert.equal(key, comicKey); reads++; return structuredClone(profiles.get(current) ?? {}); },
    save(key, value) { assert.equal(key, comicKey); writes++; profiles.set(current, structuredClone(value)); },
  }};
  return {
    profiles, setProfile(id) { current = id; }, confirm(value) { verified = value; },
    compatible(value) { supports = value; }, counts: () => [reads, writes],
  };
}

test('all six books allow any page immediately, without visits or implicit answers', t => {
  const device = accounts(t);
  assert.deepEqual(comicState(), empty());
  assert.equal(lastComicBookmark(), undefined);
  assert.equal(device.counts()[1], 0);
  for (const speaker of crew) {
    assert.equal(bookmarkComic(speaker, 49).bookmarks[speaker], 49);
    assert.equal(chooseComic(speaker, 50, 0).choices[speaker + '-50'], 0);
    assert.equal(chooseComic(speaker, 50, 1).choices[speaker + '-50'], 1);
    bookmarkComic(speaker, 50);
    chooseComic(speaker, 50, 1);
  }
  assert.equal(device.counts()[1], crew.length * 3);
  const saved = {
    choices:Object.fromEntries(crew.map(s => [s + '-50', 1])),
    bookmarks:Object.fromEntries(crew.map(s => [s, 50])), lastBook:crew.at(-1),
  };
  assert.deepEqual(device.profiles.get('first'), saved);
  assert.deepEqual(comicState(), saved);
  assert.deepEqual(lastComicBookmark(), {id:crew.at(-1),page:50});
  assert.deepEqual(bookmarkComic('nitza', 3), {...saved, bookmarks:{...saved.bookmarks,nitza:3},lastBook:'nitza'});
  assert.deepEqual(lastComicBookmark(), {id:'nitza',page:3});
  // Returning to a book at its unchanged page still changes the map shortcut.
  bookmarkComic('pip', 50);
  assert.deepEqual(lastComicBookmark(), {id:'pip',page:50});
});

test('bookmarks and choices only access the current verified account, including during cache upgrades', t => {
  const device = accounts(t);
  chooseComic('roni', 1, 1);
  const first = comicState();
  first.bookmarks.roni = 3;
  assert.equal(comicState().bookmarks.roni, 1);
  const before = device.counts();
  device.setProfile('guest');
  assert.deepEqual(bookmarkComic('pip', 1), empty());
  device.setProfile('second'); device.confirm(false);
  assert.deepEqual(chooseComic('pip', 1, 0), empty());
  device.confirm(true); device.compatible(false);
  assert.deepEqual(bookmarkComic('pip', 3), empty());
  assert.deepEqual(device.counts(), before);
  device.compatible(true);
  assert.deepEqual(comicState(), empty());
  chooseComic('roni', 1, 0);
  bookmarkComic('roni', 16);
  device.setProfile('first');
  assert.deepEqual(comicState(), {choices:{'roni-1':1}, bookmarks:{roni:1},lastBook:'roni'});
  device.setProfile('second');
  assert.deepEqual(comicState(), {choices:{'roni-1':0}, bookmarks:{roni:16},lastBook:'roni'});
});

test('legacy answers survive without manufacturing bookmarks from sign-in dates', t => {
  const device = accounts(t);
  const legacy = {days:['2024-02-29'], choices:{'roni-1':1,'pip-1':0}};
  device.profiles.set('first', legacy);
  assert.deepEqual(comicState(), {choices:legacy.choices, bookmarks:{}});
  assert.equal(device.counts()[1], 0);
  const updated = {choices:legacy.choices, bookmarks:{lyra:44},lastBook:'lyra'};
  assert.deepEqual(bookmarkComic('lyra', 44), updated);
  assert.deepEqual(device.profiles.get('first'), updated);
  assert.deepEqual(merge(legacy, updated, legacy), updated);
  assert.deepEqual(importGuestProgress({[comicKey]:legacy}, {[comicKey]:updated})[comicKey], updated);
  assert.equal(importGuestProgress({[comicKey]:updated}, {})[comicKey], undefined);
});

test('invalid bookmarks, pages and answers never become reading progress', t => {
  const device = accounts(t);
  const damaged = {lastBook:'other',bookmarks:{pip:12,roni:0,luma:51,lyra:'3',nitza:1.5,other:4},
    choices:{'pip-50':0,'nitza-51':1,'missing-1':1,'roni-1':'no','luma-00':1,'pip-05':1,'pip-1-2':1}};
  device.profiles.set('first', damaged);
  const state = {choices:{'pip-50':0}, bookmarks:{pip:12}};
  assert.deepEqual(comicState(), state);
  assert.deepEqual(merge({}, damaged, {}), state);
  assert.equal(lastComicBookmark(damaged), undefined);
  assert.equal(lastComicBookmark({...damaged,lastBook:'luma'}), undefined);
  assert.equal(lastComicBookmark({...damaged,lastBook:'kepler'}), undefined);
  for (const params of [['unknown',1], ['nitza',0], ['nitza','1'], ['nitza',51], ['nitza',3.2]]) {
    assert.deepEqual(bookmarkComic(...params), state);
    assert.deepEqual(chooseComic(...params,0), state);
  }
  for (const answer of [2,-1,null,undefined,'1']) assert.deepEqual(chooseComic('pip', 6, answer), state);
  assert.equal(device.counts()[1], 0);
});

test('two devices keep independent answers, conflicting bookmarks converge and rereading can move back', () => {
  const base = {lastBook:'roni',bookmarks:{roni:8}, choices:{'roni-1':1}};
  const left = {lastBook:'pip',bookmarks:{roni:4,pip:2,nitza:24}, choices:{'roni-1':0,'pip-2':1}};
  const right = {lastBook:'roni',bookmarks:{roni:8,lyra:2,nitza:31}, choices:{'roni-1':1,'lyra-2':0}};
  const expected = {lastBook:'pip',bookmarks:{roni:4,pip:2,lyra:2,nitza:31}, choices:{'roni-1':0,'pip-2':1,'lyra-2':0}};
  assert.deepEqual(merge(base, left, right), expected);
  assert.deepEqual(merge(base, right, left), expected);
  assert.deepEqual(merge(base, left, expected), expected);
  const competing = {...right, lastBook:'lyra',choices:{...right.choices,'pip-2':0}};
  const resolved = merge(base, left, competing);
  assert.deepEqual(merge(base, competing, left), resolved);
  const flipped = {...resolved, choices:{...resolved.choices,'pip-2':1-resolved.choices['pip-2']}};
  assert.deepEqual(merge(resolved, flipped, resolved), flipped);
});

test('two offline devices can fill all 300 pages in a single sitting', () => {
  const left = empty(), right = empty();
  for (const [i, speaker] of crew.entries()) {
    const device = i < 3 ? left : right;
    device.bookmarks[speaker] = 50;
    for (let page = 1; page <= 50; page++) device.choices[speaker + '-' + page] = (i + page) % 2;
  }
  const expected = {bookmarks:{...left.bookmarks,...right.bookmarks}, choices:{...left.choices,...right.choices}};
  assert.equal(Object.keys(expected.choices).length, crew.length * 50);
  assert.ok(validComicDocument(expected), 'Every listed book is supported in account storage');
  assert.deepEqual(merge({}, left, right), expected);
  assert.deepEqual(merge({}, right, left), expected);
  assert.deepEqual(merge({}, left, expected), expected);
});
