import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createHandler } from '../src/handler.js';
import { createClock } from '../../arcade-time.js';

const origin = 'https://academy.test';
const error = statusCode => Object.assign(Error('test table'), { statusCode });
const key = (pk, rk) => pk + '|' + rk;

class Table {
  rows = new Map();
  serial = 0;
  async get(pk, rk) { return this.rows.get(key(pk, rk)); }
  async list(pk, prefix = '', limit = Infinity) {
    return [...this.rows.values()].filter(r => r.partitionKey === pk && r.rowKey.startsWith(prefix)).slice(0, limit);
  }
  async remove(pk, rk) { this.rows.delete(key(pk, rk)); }
  async transaction(actions) {
    const next = new Map(this.rows);
    for (const [op, row, mode, options] of actions) {
      const k = key(row.partitionKey, row.rowKey), prior = next.get(k);
      if (op === 'create' && prior) throw error(409);
      if (['delete', 'update'].includes(op) && !prior) throw error(404);
      if (options?.etag && options.etag !== prior?.etag) throw error(412);
      if (op === 'delete') next.delete(k);
      else next.set(k, { ...(mode === 'Merge' ? prior : {}), ...row, etag: String(++this.serial) });
    }
    this.rows = next;
  }
}

async function fixture(start = '2026-03-26T12:00:00Z', db = new Table()) {
  let time = Date.parse(start), credentials = {};
  const handle = createHandler({ origin, pepper: () => 'test', store: async () => db, now: () => time });
  const call = (body, headers = {}, action = 'arcade', method = 'POST') => {
    const request = new Request(origin + '/api/academy/' + action, {
      method, body: JSON.stringify(body),
      headers: { origin, 'content-type': 'application/json', ...credentials, ...headers },
    });
    const [name, doc] = action.split('/');
    request.params = { action: name, doc };
    return handle(request);
  };
  const profile = { username: 'player ' + randomUUID().slice(0, 12), password: '123456' };
  async function sign(action = 'register') {
    const { status, jsonBody, cookies } = await call(profile, {}, action);
    assert.equal(status, action === 'register' ? 201 : 200);
    return { cookie: cookies[0].name + '=' + cookies[0].value, 'x-academy-user': jsonBody.user.id };
  }
  credentials = await sign();
  async function post(body, headers) {
    const result = await call(body, headers);
    assert.equal(result.status, 200, JSON.stringify(result.jsonBody));
    return result.jsonBody;
  }
  async function lease(game = 'sky') {
    const { rev, day } = await post({ op: 'inspect', game });
    return { rev, day, game, token: randomUUID() };
  }
  const erase = () => call({ password: profile.password }, {}, 'account', 'DELETE');
  return { db, sign, call, credentials, post, lease, erase, advance: ms => time += ms };
}

const inspect = { op: 'inspect', game: 'sky' };
const start = lease => ({ op: 'start', ...lease });
const renew = (lease, spent, score = 0) => ({ op: 'renew', ...lease, spent, score });
const pause = (lease, spent, score = 0) => ({ op: 'pause', ...lease, spent, score });

test('only an authenticated owner can play, and a revoked session loses access', async () => {
  const f = await fixture();
  assert.equal((await f.call(inspect, { origin: 'https://foreign.test' })).status, 403);
  assert.equal((await f.call(inspect, { cookie: '' })).status, 401);
  assert.equal((await f.call(inspect, { 'x-academy-user': 'another' })).status, 409);
  assert.equal((await f.call(undefined, {}, 'arcade', 'GET')).status, 405);
  assert.equal((await f.call({}, {}, 'progress/arcade', 'PUT')).status, 404);
  const lease = await f.lease();
  for (const invalid of [
    { ...inspect, game: 'constructor' }, { ...inspect, game: ['sky'] }, { ...inspect, day: '2100-02-01' },
    { ...start(lease), used: 0 }, { ...start(lease), token: 'x' }, { ...start(lease), rev: -1 },
    renew(lease, -1), renew(lease, 1.2), pause(lease, 2, 1e10), pause(lease, 0, '99'),
  ]) assert.equal((await f.call(invalid)).status, 400, JSON.stringify(invalid));
  assert.equal((await f.call({ ...inspect, extra: 'x'.repeat(520) })).status, 413);
  await f.post(start(lease));
  const second = await f.sign('login');
  assert.equal((await f.post(pause(lease, 0), second)).reason, 'busy');
  assert.equal((await f.call({}, {}, 'logout')).status, 200);
  assert.equal((await f.call(renew(lease, 9000))).status, 401);
  assert.equal((await f.post(inspect, second)).remaining, 888_000);
  assert.equal((await f.call(undefined, second, 'progress', 'GET')).jsonBody.records.arcade, undefined);
});

test('racing starts, renewals and closes never allocate or refund time twice', async () => {
  const f = await fixture(), second = await f.sign('login');
  const leases = await Promise.all(['sky', 'reef', 'cat'].map(f.lease));
  const sessions = [{}, second, {}];
  const replies = await Promise.all(leases.map((l, i) => f.post(start(l), sessions[i])));
  assert.deepEqual(replies.map(r => r.reason).sort(), ['', 'busy', 'busy']);
  const index = replies.findIndex(r => r.granted), won = leases[index], session = sessions[index];
  const post = body => f.post(body, session);
  assert.equal((await post(start(won))).granted, 12_000);
  assert.equal((await f.post(inspect)).token, undefined);
  assert.equal((await f.call(renew(won, 12_001), session)).status, 400);
  f.advance(9000);
  for (const result of await Promise.all([post(renew(won, 9000, 23)), post(renew(won, 9000, 23))]))
    assert.equal(result.granted, 21_000);
  assert.equal((await f.call(pause(won, 8000), session)).status, 400);
  await Promise.all([post(renew(won, 9700)), post(pause(won, 9999, 46)), post(pause(won, 9999, 46))]);
  assert.equal((await post(renew(won, 9900))).granted, undefined);
  assert.equal((await post(start(won))).granted, undefined);
  for (const game of ['sky', 'cat', 'reef']) {
    const result = await f.post({ ...inspect, game });
    assert.equal(result.remaining, 890_001);
    assert.equal(result.best, game === won.game ? 46 : 0);
  }
  const canceled = await f.lease();
  await f.post(pause(canceled, 0));
  assert.equal((await f.post(start(canceled))).reason, 'stale');
  assert.equal((await f.post(inspect)).remaining, 890_001);
});

test('a vanished player loses a bounded reservation and can never refund it after replacement', async () => {
  const f = await fixture(), old = await f.lease();
  await f.post(start(old));
  f.advance(9000);
  await f.post(renew(old, 9000, 51));
  f.advance(14_999);
  assert.equal((await f.post(inspect)).reason, 'busy');
  f.advance(1);
  const next = await f.lease('cat');
  assert.equal((await f.post(start(next))).remaining, 879_000);
  await f.post(pause(old, 9000, 99));
  await f.post(pause(next, 2, 4));
  assert.equal((await f.post(inspect)).remaining, 878_998);
  assert.equal((await f.post(inspect)).best, 51);
});

test('the real clock shares exactly 900 seconds across games, devices and retries', async t => {
  const f = await fixture();
  const sessions = [f.credentials, await f.sign('login')];
  let device = 0;
  globalThis.AstroAccounts = { canPlay: () => true, scope: () => f.credentials['x-academy-user'] };
  t.after(() => { delete globalThis.AstroAccounts; });
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const { status, jsonBody } = await f.call(JSON.parse(options.body), sessions[device]);
    return { ok: status === 200, json: async () => jsonBody };
  });
  for (const [game, seconds, score] of [['sky', 308, 5], ['cat', 391, 22], ['reef', 201, 8]]) {
    device ^= 1;
    const clock = createClock(game);
    assert.ok(await clock.start());
    for (let i = 1; i <= seconds; i++) {
      f.advance(1000);
      assert.equal(clock.tick(1000, score), game !== 'reef' || i < seconds);
      await new Promise(resolve => setImmediate(resolve));
    }
    await clock.pause(score);
  }
  const locked = createClock('cat');
  assert.equal(await locked.inspect(), true);
  assert.equal(locked.remaining, 0);
  assert.equal(locked.best, 22);
  assert.equal(locked.reason, 'limit');
  assert.equal(await locked.start(), false);
  f.advance(86400_000);
  assert.ok(await locked.start());
  assert.equal(locked.remaining, 900_000);
  assert.equal(locked.best, 22);
  await locked.pause();
});

for (const [date, hours] of [['2026-03-26T21:59:59.500Z', 23], ['2026-10-24T20:59:59.500Z', 25]]) {
  test('Jerusalem midnight resets once on a ' + hours + '-hour day and preserves best scores', async () => {
    const f = await fixture(date), before = await f.lease();
    const first = await f.post(start(before));
    assert.equal(first.valid, 500);
    assert.equal(first.boundary, 'day');
    f.advance(500);
    const late = await f.post(pause(before, 450, 111));
    assert.equal(late.reason, 'day');
    assert.equal(late.best, 111);
    const today = await f.lease();
    assert.notEqual(today.day, before.day);
    assert.equal((await f.post(start(today))).remaining, 900_000);
    await f.post(pause(today, 9800, 12));
    await f.post(pause(before, 0));
    f.advance(hours * 3600_000 - 1);
    assert.equal((await f.post(inspect)).remaining, 890_200);
    f.advance(1);
    assert.equal((await f.post(inspect)).remaining, 900_000);
    assert.equal((await f.post(inspect)).best, 111);
  });
}

test('a delayed reservation cannot survive deletion or transfer to a reused username', async () => {
  const f = await fixture(), lease = await f.lease();
  await f.post(start(lease));
  const write = f.db.transaction.bind(f.db);
  let deleted;
  f.db.transaction = async actions => {
    if (!deleted && actions.some(([op, row]) => op === 'update' && row.rowKey === 'arcade'))
      deleted = await f.erase();
    return write(actions);
  };
  assert.equal((await f.call(pause(lease, 1234, 88))).status, 401);
  assert.equal(deleted.status, 200);
  assert.equal([...f.db.rows.values()].some(row => row.rowKey === 'arcade'), false);
  const next = await f.sign();
  assert.equal((await f.post(inspect, next)).best, 0);
  assert.equal((await f.post(inspect, next)).remaining, 900_000);
  assert.equal((await f.call(start(lease))).status, 401);
});

test('the local Azure Tables emulator enforces one reservation across simultaneous games',
  { skip: process.env.ACADEMY_AZURITE_TEST !== '1' }, async () => {
    const { TableClient } = await import('@azure/data-tables');
    const { AccountTable } = await import('../src/store.js');
    const client = TableClient.fromConnectionString('UseDevelopmentStorage=true', 'Arcade' + randomUUID().replaceAll('-', ''));
    await client.createTable();
    try {
      const f = await fixture(undefined, new AccountTable(client));
      const leases = await Promise.all(['cat', 'reef'].map(f.lease));
      const result = await Promise.all(leases.map(l => f.post(start(l))));
      assert.deepEqual(result.map(r => r.reason).sort(), ['', 'busy']);
      const won = leases[result.findIndex(r => r.granted)];
      f.advance(9300);
      assert.equal((await f.post(renew(won, 9300, 17))).granted, 21_300);
      f.advance(20);
      await f.post(pause(won, 9320, 20));
      const current = await f.post({ ...inspect, game: won.game });
      assert.equal(current.remaining, 890_680);
      assert.equal(current.best, 20);
      assert.equal((await f.erase()).status, 200);
    } finally {
      await client.deleteTable();
    }
  });
