import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseComic, comicKey, comicState, visitComics } from '../comic-progress.js';
import { importGuestProgress, mergeProgressKey } from '../progress-merge.js';

const empty = () => ({ days: [], choices: {} });
const crew = ['kepler', 'luma', 'roni', 'nitza', 'pip', 'lyra'];
const merge = (base, left, right) => mergeProgressKey(comicKey, base, left, right);

function accounts(t) {
  const previous = globalThis.window;
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const profiles = new Map(), receipts = new Map();
  let current = 'first', verified = true, supports = true, reads = 0, writes = 0;
  globalThis.window = {AstroAccounts:{
    canPlay: () => verified && current !== 'guest',
    confirmedProgress: key => supports && verified && current !== 'guest' && key === comicKey ? receipts.get(current) || {} : null,
    load(key) { assert.equal(key, comicKey); reads++; return structuredClone(profiles.get(current) ?? {}); },
    save(key, value) { assert.equal(key, comicKey); writes++; profiles.set(current, structuredClone(value)); },
  }};
  return {
    profiles, receipts, setProfile(id) { current = id; }, confirm(value) { verified = value; },
    compatible(value) { supports = value; }, counts: () => [reads, writes],
  };
}

test('Jerusalem login days unlock the six series together across gaps, refreshes and midnight', t => {
  const device = accounts(t);
  const first = Date.parse('2024-06-01T20:59:59.999Z');
  t.mock.timers.enable({apis:['Date'], now:first});
  assert.deepEqual(comicState(), empty());
  assert.deepEqual(chooseComic('nitza', 1, 1), empty());
  assert.deepEqual(visitComics().days, ['2024-06-01']);
  visitComics();
  assert.equal(device.counts()[1], 1);
  for (const speaker of crew) {
    assert.equal(chooseComic(speaker, 1, 0).choices[speaker + '-1'], 0);
    assert.equal(chooseComic(speaker, 2, 1).choices[speaker + '-2'], undefined);
  }
  t.mock.timers.tick(1);
  assert.deepEqual(visitComics().days, ['2024-06-01','2024-06-02']);
  assert.equal(chooseComic('nitza', 2, 1).choices['nitza-2'], 1);
  assert.equal(chooseComic('nitza', 2, 0).choices['nitza-2'], 0);
  t.mock.timers.setTime(Date.parse('2024-12-01T21:59:59.999Z'));
  assert.deepEqual(visitComics().days, ['2024-06-01','2024-06-02','2024-12-01']);
  t.mock.timers.tick(1);
  assert.equal(visitComics().days.at(-1), '2024-12-02');
  assert.equal(comicState().choices['nitza-2'], 0);
  const writes = device.counts()[1];
  for (const params of [['unknown',1,1], ['nitza',0,0], ['nitza','1',1], ['nitza',1,2], ['nitza',3.2,0]]) {
    chooseComic(...params);
  }
  assert.equal(device.counts()[1], writes);
});

test('visits and choices only access the current verified account, including during cache upgrades', t => {
  const device = accounts(t);
  visitComics(); chooseComic('roni', 1, 1);
  const first = comicState();
  first.days.length = 0;
  assert.equal(comicState().days.length, 1);
  const before = device.counts();
  device.setProfile('guest');
  assert.deepEqual(visitComics(), empty());
  device.setProfile('second'); device.confirm(false);
  assert.deepEqual(chooseComic('pip', 1, 0), empty());
  device.confirm(true); device.compatible(false);
  assert.deepEqual(visitComics(), empty());
  assert.deepEqual(device.counts(), before);
  device.compatible(true);
  assert.deepEqual(comicState(), empty());
  visitComics(); chooseComic('roni', 1, 0);
  device.setProfile('first');
  assert.equal(comicState().choices['roni-1'], 1);
  device.setProfile('second');
  assert.equal(comicState().choices['roni-1'], 0);
});

test('valid login dates survive two-device merges; independent answers and a later reversal are preserved', () => {
  const base = {days:['2024-02-01'], choices:{'roni-1':1}};
  const left = {days:[...base.days,'2024-02-06'], choices:{'roni-1':0,'pip-2':1}};
  const right = {days:[...base.days,'2024-02-07'], choices:{'roni-1':1,'lyra-2':0}};
  const expected = {days:['2024-02-01','2024-02-06','2024-02-07'], choices:{'roni-1':0,'pip-2':1,'lyra-2':0}};
  assert.deepEqual(merge(base, left, right), expected);
  assert.deepEqual(merge(base, right, left), expected);
  assert.deepEqual(merge(base, left, expected), expected);
  const competing = {...right, choices:{...right.choices,'pip-2':0}};
  const resolved = merge(base, left, competing);
  assert.deepEqual(merge(base, competing, left), resolved);
  const flipped = {...resolved, choices:{...resolved.choices,'pip-2':1-resolved.choices['pip-2']}};
  assert.deepEqual(merge(resolved, flipped, resolved), flipped);
  assert.deepEqual(importGuestProgress({[comicKey]:left}, {[comicKey]:right})[comicKey], right);
  assert.equal(importGuestProgress({[comicKey]:left}, {})[comicKey], undefined);
});

test('legacy or malformed records cannot unlock fake dates, unknown characters, or page 51', t => {
  const device = accounts(t);
  const current = Date.parse('2024-12-01T12:00:00Z');
  t.mock.timers.enable({apis:['Date'], now:current});
  const dates = Array.from({length:51}, (_, i) => new Date(Date.UTC(2024, 0, i+1)).toISOString().slice(0,10));
  const damaged = {days:[...dates.reverse(),dates[0],null,'2023-02-29','2030-01-01','not a day'],
    choices:{'pip-50':0,'nitza-51':1,'missing-1':1,'roni-1':'no','luma-00':1}};
  device.profiles.set('first', damaged);
  const state = comicState();
  assert.deepEqual(state.days, [...new Set(dates)].sort().slice(0, 50));
  assert.deepEqual(state.choices, {'pip-50':0});
  assert.deepEqual(merge({}, damaged, {}), state);
  assert.equal(chooseComic('nitza', 51, 1).choices['nitza-51'], undefined);
  assert.deepEqual(visitComics(), state);
  assert.deepEqual(device.profiles.get('first'), state, 'Oversized pending records are compacted on first visit');
  const writes = device.counts()[1];
  t.mock.timers.tick(7 * 86400000);
  assert.deepEqual(visitComics(), state);
  assert.equal(device.counts()[1], writes, 'Later visits have nothing to save');
  assert.equal(chooseComic('nitza', 50, 1).choices['nitza-50'], 1);
});

test('offline devices retain the earliest 50 days and all 300 answers regardless of sync order', () => {
  const days = Array.from({length:52}, (_, i) => new Date(Date.UTC(2024, 0, i+1)).toISOString().slice(0,10));
  const base = {days:days.slice(0, 48), choices:{}};
  const left = {days:[...base.days, days[48], days[51]], choices:{}};
  const right = {days:[...base.days, days[49], days[50]], choices:{}};
  for (let page = 1; page <= 50; page++) {
    for (const [i, speaker] of crew.entries())
      (i < 3 ? left : right).choices[speaker + '-' + page] = (i + page) % 2;
  }
  const expected = {days:days.slice(0,50), choices:{...left.choices,...right.choices}};
  assert.equal(Object.keys(expected.choices).length, 300);
  assert.deepEqual(merge(base, left, right), expected);
  assert.deepEqual(merge(base, right, left), expected);
  assert.deepEqual(merge(base, left, expected), expected);
});

test('an account-confirmed date survives sync and a visit from a device whose clock is behind', t => {
  const device = accounts(t);
  t.mock.timers.enable({apis:['Date'], now:Date.parse('2024-06-03T12:00:00Z')});
  const base = {days:['2024-06-01'], choices:{}};
  const local = {days:[...base.days,'2024-06-03'], choices:{'pip-2':1}};
  const remote = {days:[...base.days,'2024-06-05'], choices:{'lyra-2':0}};
  const merged = merge(base, local, remote);
  assert.deepEqual(merged.days, ['2024-06-01','2024-06-03','2024-06-05']);
  assert.deepEqual(merged.choices, {'pip-2':1,'lyra-2':0});
  device.receipts.set('first',remote);
  device.profiles.set('first',remote);
  assert.deepEqual(visitComics().days, merged.days);
  assert.equal(comicState().choices['lyra-2'], 0);
});
