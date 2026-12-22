import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../src/handler.js';
import { validStationDocument } from '../src/station-document.js';

const origin = 'https://academy.test';
const error = status => Object.assign(new Error('table error'), {statusCode:status});
class MemoryTable {
  rows = new Map(); serial = 0;
  key(pk, rk) { return pk + '|' + rk; }
  async get(pk, rk) { return structuredClone(this.rows.get(this.key(pk, rk)) || null); }
  async list(pk, prefix = '') { return [...this.rows.values()].filter(row => row.partitionKey === pk && row.rowKey.startsWith(prefix)).map(row => ({...row})); }
  async transaction(actions) {
    const next = new Map(this.rows);
    for (const [type, row, mode, options] of actions) {
      const key = this.key(row.partitionKey, row.rowKey), previous = next.get(key);
      if (type === 'create' && previous) throw error(409);
      if ((type === 'update' || type === 'delete') && !previous) throw error(404);
      if (options?.etag && previous?.etag !== options.etag) throw error(412);
      if (type === 'delete') next.delete(key);
      else next.set(key, {...(mode === 'Merge' ? previous : null), ...structuredClone(row), etag:'etag' + (++this.serial)});
    }
    this.rows = next;
  }
}
async function account() {
  const db = new MemoryTable();
  const act = createHandler({store:async () => db, pepper:() => 'local-test-pepper', origin, now:Date.now});
  const call = (action, method, data, session) => {
    const [name, doc] = action.split('/');
    const headers = new Headers({'content-type':'application/json', 'x-azure-clientip':'192.0.2.10'});
    if (method !== 'GET') headers.set('origin', origin);
    if (session) { headers.set('cookie', session.cookie); headers.set('x-academy-user', session.id); }
    const request = new Request(origin + '/api/academy/' + action, {method, headers, body:data === undefined ? undefined : JSON.stringify(data)});
    request.params = {action:name, ...(doc ? {doc} : {})};
    return act(request);
  };
  const made = await call('register', 'POST', {username:'trail reader', password:'abc123'});
  assert.equal(made.status, 201);
  const session = {id:made.jsonBody.user.id, cookie:made.cookies[0].name + '=' + made.cookies[0].value};
  return {
    put:(base, value) => call('progress/station', 'PUT', {base, value}, session),
    stored:async () => (await call('progress', 'GET', undefined, session)).jsonBody.records.station,
  };
}

const trail = {day:'2026-12-22', at:1797933600000, stops:[
  {id:'mind', kind:'continue', from:2}, {id:'body', kind:'discover', from:0}, {id:'market', kind:'again', from:3}]};

test('a page of the previous release names only the last game, and the trail and the level stay in the account', async () => {
  const girl = await account();
  assert.deepEqual((await girl.put(null, {track:'mind', level:3, trail})).jsonBody, {rev:1, value:{track:'mind', level:3, trail}});
  // The page she left open before the update writes the whole document, and knows only the game.
  const old = await girl.put(1, {track:'typing'});
  assert.equal(old.status, 200);
  assert.deepEqual(old.jsonBody, {rev:2, value:{track:'typing', level:3, trail}});
  assert.deepEqual(await girl.stored(), {rev:2, value:{track:'typing', level:3, trail}});
  // The shape of an even earlier release.
  assert.deepEqual((await girl.put(2, {track:'morse', updatedAt:5})).jsonBody, {rev:3, value:{track:'morse', updatedAt:5, level:3, trail}});
  // A write that is behind still gets the whole stored document to merge with.
  const late = await girl.put(2, {track:'body'});
  assert.equal(late.status, 409);
  assert.deepEqual(late.jsonBody.record, {rev:3, value:{track:'morse', updatedAt:5, level:3, trail}});
});

test('each field is kept on its own, and a level is removed only by saying so', async () => {
  const girl = await account();
  await girl.put(null, {track:'mind', level:2, trail});
  // A page that lost its copy plans again. The level she chose is not its to remove.
  const again = {...trail, at:trail.at + 5, stops:[trail.stops[1], trail.stops[0], trail.stops[2]]};
  assert.deepEqual((await girl.put(1, {track:'mind', trail:again})).jsonBody.value, {track:'mind', level:2, trail:again});
  assert.deepEqual((await girl.put(2, {track:'rover', level:1})).jsonBody.value, {track:'rover', level:1, trail:again});
  // "A bit of everything" is a choice of its own, written as level 0.
  assert.deepEqual((await girl.put(3, {track:'rover', level:0, trail:again})).jsonBody.value, {track:'rover', level:0, trail:again});
  assert.deepEqual((await girl.put(4, {track:'mind'})).jsonBody.value, {track:'mind', level:0, trail:again});
  assert.deepEqual(await girl.stored(), {rev:5, value:{track:'mind', level:0, trail:again}});
});

test('an account without a trail keeps accepting the oldest shape', async () => {
  const girl = await account();
  assert.deepEqual((await girl.put(null, {track:'typing'})).jsonBody, {rev:1, value:{track:'typing'}});
  assert.deepEqual((await girl.put(1, {track:'math', updatedAt:7})).jsonBody, {rev:2, value:{track:'math', updatedAt:7}});
  assert.equal((await girl.put(2, {track:'math', trail:{...trail, streak:3}})).status, 400);
  assert.deepEqual(await girl.stored(), {rev:2, value:{track:'math', updatedAt:7}});
});

test('the mark of a trail she changed is saved, and nothing else can be added to a trail', async () => {
  const girl = await account();
  assert.equal((await girl.put(null, {track:'mind', trail:{...trail, kept:true}})).status, 200);
  for (const more of [{kept:false}, {kept:1}, {streak:3}, {days:[trail.day]}])
    assert.equal((await girl.put(1, {track:'mind', trail:{...trail, ...more}})).status, 400, JSON.stringify(more));
  assert.deepEqual((await girl.stored()).value.trail, {...trail, kept:true});
});

test('a finished stop is marked, and the mark is the only thing a stop can carry', async () => {
  const girl = await account();
  const marked = stops => ({...trail, kept:true, stops});
  const done = {...trail.stops[0], done:true};
  assert.equal((await girl.put(null, {track:'mind', trail:marked([done, ...trail.stops.slice(1)])})).status, 200);
  for (const more of [{done:false}, {done:1}, {days:2}, {at:5}])
    assert.equal((await girl.put(1, {track:'mind', trail:marked([{...trail.stops[0], ...more}, ...trail.stops.slice(1)])})).status, 400, JSON.stringify(more));
  assert.deepEqual((await girl.stored()).value.trail.stops[0], done);
});

test('the level is one of the three samples, or 0 for a bit of everything', () => {
  for (const level of [0, 1, 2, 3]) assert.equal(validStationDocument({track:'mind', level}), true, String(level));
  for (const level of [4, -1, 1.5, '2', null, true]) assert.equal(validStationDocument({track:'mind', level}), false, String(level));
});
