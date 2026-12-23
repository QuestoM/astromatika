import test from 'node:test';
import assert from 'node:assert/strict';
import { createClock } from '../arcade-time.js';

const menu = { rev: 0, day: '2026-03-26', remaining: 900_000, best: 0, reason: '' };
const grant = { ...menu, rev: 1, granted: 12_000, valid: 15_000, boundary: 'offline' };
const flush = () => new Promise(resolve => setImmediate(resolve));

function fixture(t) {
  const f = {
    calls: [], user: 'original-user', online: true, time: 0,
    inspect: () => menu, start: () => grant,
    renew: ({ spent }) => ({ ...grant, granted: spent + 12_000 }),
    pause: ({ spent, score }) => ({ ...menu, rev: 2, remaining: 900_000 - spent, best: score }),
  };
  globalThis.AstroAccounts = { scope: () => f.user, canPlay: () => !!f.user };
  t.after(() => { delete globalThis.AstroAccounts; });
  const navigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { get onLine() { return f.online; } } });
  t.after(() => {
    if (navigator) Object.defineProperty(globalThis, 'navigator', navigator);
    else delete globalThis.navigator;
  });
  t.mock.method(performance, 'now', () => f.time);
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body);
    f.calls.push({ url, ...options, body });
    const result = await f[body.op](body);
    return { ok: !!result, json: async () => result };
  });
  f.clock = createClock('sky');
  return f;
}

test('a menu or an interrupted start costs nothing and pause is a synchronous keepalive POST', async t => {
  const f = fixture(t), { clock } = f;
  assert.equal(clock.remaining, 900_000);
  assert.equal(clock.tick(100, 50), false);
  await Promise.all([clock.inspect(), clock.inspect()]);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].body.op, 'inspect');
  const pending = Promise.withResolvers();
  f.start = () => pending.promise;
  const first = clock.start();
  assert.equal(first, clock.start());
  const saved = clock.pause();
  assert.equal(f.calls.length, 3);
  const [, begin, cancel] = f.calls;
  assert.equal(begin.body.op, 'start');
  assert.deepEqual(cancel.body, { ...begin.body, op: 'pause', spent: 0, score: 0 });
  assert.equal(cancel.keepalive, true);
  for (const request of f.calls) {
    assert.equal(request.url, '/api/academy/arcade');
    assert.equal(request.method, 'POST');
    assert.equal(request.credentials, 'same-origin');
    assert.equal(request.cache, 'no-store');
    assert.equal(request.headers['X-Academy-User'], f.user);
  }
  await saved;
  pending.resolve(grant);
  assert.equal(await first, false);
  assert.equal(clock.tick(50, 70), false);
  assert.equal(clock.remaining, 900_000);
  assert.equal(clock.best, 0);
});

test('fractional frame times accumulate, and pausing while renewing ignores a late reply', async t => {
  const f = fixture(t), { clock } = f;
  const pending = Promise.withResolvers();
  f.renew = () => pending.promise;
  assert.ok(await clock.start());
  for (let i = 0; i < 559; i++) assert.ok(clock.tick(12.5, 93));
  assert.equal(f.calls.at(-1).body.op, 'start');
  assert.ok(clock.tick(12.5, 93));
  assert.equal(f.calls.at(-1).body.op, 'renew');
  assert.equal(f.calls.at(-1).body.spent, 7000);
  assert.ok(clock.tick(403.1, 63));
  assert.equal(clock.remaining, 892_596);
  await Promise.all([clock.pause(75), clock.pause(75)]);
  const saved = f.calls.at(-1);
  assert.equal(saved.body.op, 'pause');
  assert.equal(saved.body.spent, 7404);
  assert.equal(saved.body.score, 93);
  pending.resolve({ ...grant, granted: 19_000 });
  await flush();
  assert.equal(clock.tick(16, 120), false);
  assert.equal(clock.best, 93);
  assert.equal(clock.remaining, 892_596);
  assert.equal(f.calls.filter(r => r.body.op === 'pause').length, 1);
});

test('a resumed game waits for the previous close and never reuses its token', async t => {
  const f = fixture(t), { clock } = f;
  const pending = Promise.withResolvers();
  assert.ok(await clock.start());
  f.pause = () => pending.promise;
  f.start = () => ({ ...grant, rev: 3, remaining: 899_880, best: 42 });
  clock.tick(120, 42);
  clock.pause();
  const opened = clock.start();
  await flush();
  assert.equal(f.calls.at(-1).body.op, 'pause');
  pending.resolve({ ...menu, rev: 2, remaining: 899_880, best: 42 });
  assert.equal(await opened, true);
  assert.notEqual(f.calls[1].body.token, f.calls.at(-1).body.token);
  assert.equal(f.calls.at(-1).body.rev, 2);
  assert.equal(clock.remaining, 899_880);
  await clock.pause();
});

test('a stale menu retries once on the server day, while a busy or exhausted account stays paused', async t => {
  const f = fixture(t), { clock } = f;
  const next = { ...menu, day: '2026-03-27', rev: 12 };
  f.start = ({ day }) => day === menu.day
    ? { ...next, reason: 'day' }
    : { ...grant, day, rev: 13, remaining: 4, granted: 4 };
  assert.equal(await clock.start(), true);
  assert.equal(f.calls.at(-1).body.day, next.day);
  f.pause = () => ({ ...next, reason: 'limit', remaining: 0 });
  assert.equal(clock.tick(4, 0), false);
  await clock.pause();
  assert.equal(clock.reason, 'limit');
  assert.equal(clock.remaining, 0);
  for (const reason of ['busy', 'limit']) {
    f.inspect = f.start = () => ({ ...menu, reason, remaining: 0 });
    assert.equal(await clock.inspect(), true);
    assert.equal(await clock.start(), false);
    assert.equal(clock.reason, reason);
    assert.equal(clock.tick(1, 0), false);
  }
});

test('offline, missing session, invalid grants and dropped acknowledgments cannot enable play', async t => {
  const f = fixture(t), { clock } = f;
  f.online = false;
  assert.equal(await clock.start(), false);
  assert.equal(clock.reason, 'offline');
  f.online = true;
  f.user = null;
  assert.equal(await clock.inspect(), false);
  assert.equal(f.calls.length, 0);
  f.user = 'original-user';
  for (const failure of [null, {}, { ...grant, granted: 99_999 }, { ...grant, valid: 'infinite' }]) {
    f.start = () => failure;
    f.pause = () => menu;
    assert.equal(await clock.start(), false);
    await clock.pause();
    assert.equal(clock.reason, 'offline');
    assert.equal(clock.tick(20, 50), false);
  }
  assert.equal(f.calls.filter(r => r.body.op === 'start').length, 4);
});

test('a pause during a brief outage replays only its own checkpoint when connectivity returns', async t => {
  const f = fixture(t), { clock } = f;
  assert.ok(await clock.start());
  assert.ok(clock.tick(357, 60));
  f.online = false;
  f.pause = async () => { throw Error('unreachable'); };
  assert.equal(await clock.pause(61), false);
  const closing = f.calls.at(-1);
  assert.equal(await clock.start(), false);
  f.online = true;
  f.inspect = f.pause = () => ({ ...menu, rev: 2, best: 61, remaining: 899_643 });
  assert.ok(await clock.inspect());
  assert.deepEqual(f.calls.at(-2).body, closing.body);
  assert.equal(clock.remaining, 899_643);
  assert.equal(clock.best, 61);
  await clock.inspect();
  assert.equal(f.calls.filter(r => r.body.op === 'pause').length, 2);
});

test('a changed account never receives the previous player’s score or approval', async t => {
  const f = fixture(t), { clock } = f;
  assert.ok(await clock.start());
  assert.ok(clock.tick(200, 18));
  f.user = 'another-user';
  assert.equal(clock.tick(1, 40), false);
  assert.equal(clock.best, 0);
  assert.equal(f.calls.at(-1).headers['X-Academy-User'], 'original-user');
  assert.equal(await clock.start(), false);
  assert.equal(clock.reason, 'offline');
});

test('slow, failed, refused and expired renewals cannot extend the current reservation', async t => {
  for (const kind of ['slow', 'failed', 'refused', 'day']) {
    await t.test(kind, async t => {
      const f = fixture(t), { clock } = f;
      f.renew = () => ({ slow: new Promise(() => {}), failed: null, refused: { ...menu, reason: 'busy' } })[kind];
      if (kind === 'day') f.start = () => ({ ...grant, boundary: 'day', valid: 200 });
      assert.ok(await clock.start());
      if (kind === 'day') f.time = 201;
      else {
        assert.ok(clock.tick(9000, 100));
        await flush();
      }
      // A missing answer leaves her the seconds that were already granted. An
      // explicit refusal ends the round at once.
      if (kind === 'failed') assert.ok(clock.tick(2999, 110));
      assert.equal(clock.tick(kind === 'slow' ? 3100 : 1, 110), false);
      assert.equal(clock.reason, { day: 'day', refused: 'busy' }[kind] || 'offline');
      assert.equal(clock.tick(1, 120), false);
      await clock.pause();
      assert.equal(f.calls.at(-1).body.spent, { slow: 12000, failed: 12000, refused: 9000, day: 0 }[kind]);
      assert.equal(f.calls.at(-1).body.score, kind === 'day' ? 0 : 110 - 10 * (kind === 'refused'));
    });
  }
});

test('a renewal that gets lost is asked for again while the round goes on', async t => {
  const f = fixture(t), { clock } = f;
  const answers = [null, null];
  f.renew = ({ spent }) => answers.length ? answers.pop() : { ...grant, granted: spent + 12_000 };
  assert.ok(await clock.start());
  for (let i = 0; i < 1300; i++) {
    f.time += 10;
    assert.ok(clock.tick(10, i), 'stopped after ' + i * 10 + ' ms');
    await flush();
  }
  const asked = f.calls.filter(call => call.body.op === 'renew').map(call => call.body.spent);
  assert.deepEqual(asked, [7000, 7400, 7800]);
  assert.equal(clock.remaining, 887_000);
});

test('requests are given up in time also where AbortSignal.timeout is missing', async t => {
  const original = AbortSignal.timeout;
  AbortSignal.timeout = undefined;
  t.after(() => { AbortSignal.timeout = original; });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = fixture(t);
  assert.ok(await f.clock.start());
  const [{ signal }] = f.calls;
  t.mock.timers.tick(6999);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true);
});
