import assert from 'node:assert/strict';
import test from 'node:test';

// The trail is saved through the shared save interface. This stand-in is the account of one girl.
const docs = {};
globalThis.window = {
  AstroAccounts:{
    scope:() => 'girl', available:() => true,
    load:key => structuredClone(docs[key] || {}),
    save:(key, value) => { docs[key] = structuredClone(value); },
  },
  addEventListener() {}, dispatchEvent() {},
};
const { stationKey } = await import('../daily-trail.js');
const { chooseLevel, todaysTrail } = await import('../trail-store.js');
const now = +new Date(2026, 11, 10, 16);
const start = () => { for (const key of Object.keys(docs)) delete docs[key]; };

test('a bit of everything is a choice that is written down', () => {
  start();
  chooseLevel(3, undefined, now);
  assert.equal(docs[stationKey].level, 3);
  assert.equal(todaysTrail(undefined, now + 1000).level, 3);
  chooseLevel(undefined, undefined, now + 2000);
  assert.equal(docs[stationKey].level, 0, 'a missing level would mean "this page knows no level"');
  assert.ok(!todaysTrail(undefined, now + 3000).level);
  assert.equal(todaysTrail(undefined, now + 3000).stops.length, 3);
});
