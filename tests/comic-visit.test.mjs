import assert from 'node:assert/strict';
import test from 'node:test';

test('the signed-in comic visit observer respects visibility, login changes, reentrancy and Jerusalem DST', async t => {
  const oldWindow = globalThis.window, oldDocument = globalThis.document;
  t.after(() => {
    if (oldWindow) globalThis.window = oldWindow; else delete globalThis.window;
    if (oldDocument) globalThis.document = oldDocument; else delete globalThis.document;
  });
  const win = globalThis.window = new EventTarget();
  const doc = globalThis.document = new EventTarget();
  const profiles = new Map(), events = [];
  let account, writes = 0;
  win.AstroAccounts = {
    scope: () => account ?? 'guest', canPlay: () => !!account,
    confirmedProgress: () => account ? {} : null,
    load: () => profiles.get(account) || {},
    save: (_, state) => {
      profiles.set(account, structuredClone(state)); writes++;
      win.dispatchEvent(new Event('academy-account-status'));
    },
  };
  win.addEventListener('academy-comic-day', e => events.push(e.detail));
  const hour = 3600000;
  t.mock.timers.enable({apis:['Date','setTimeout'], now:Date.parse('2024-03-28T22:00:00Z')});
  await import('../comic-visit.js');
  assert.equal(writes, 0);
  account = 'first';
  win.dispatchEvent(new Event('academy-access-changed'));
  win.dispatchEvent(new Event('academy-account-status'));
  win.dispatchEvent(new Event('pageshow'));
  assert.deepEqual(events, [{scope:'first',day:'2024-03-29'}]);
  t.mock.timers.tick(23 * hour - 1);
  assert.equal(writes, 1);
  t.mock.timers.tick(1);
  assert.deepEqual(events.at(-1), {scope:'first',day:'2024-03-30'});
  assert.equal(writes, 2);

  doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
  t.mock.timers.tick(72 * hour);
  assert.equal(writes, 2);
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(profiles.get('first').days, ['2024-03-29','2024-03-30','2024-04-02']);
  account = undefined; win.dispatchEvent(new Event('academy-account-changed'));
  account = 'second'; win.dispatchEvent(new Event('academy-account-changed'));
  assert.deepEqual(events.at(-1), {scope:'second',day:'2024-04-02'});
  account = 'first'; win.dispatchEvent(new Event('academy-account-changed'));
  assert.equal(writes, 4);
  assert.equal(events.length, 4);

  win.dispatchEvent(new Event('pagehide'));
  t.mock.timers.setTime(Date.parse('2024-10-26T21:00:00Z'));
  win.dispatchEvent(new Event('pageshow'));
  assert.equal(events.at(-1).day, '2024-10-27');
  t.mock.timers.tick(25 * hour - 1);
  assert.equal(events.at(-1).day, '2024-10-27');
  t.mock.timers.tick(1);
  assert.equal(events.at(-1).day, '2024-10-28');
  win.dispatchEvent(new Event('pagehide'));

  const timers = new Set();
  t.mock.method(globalThis, 'setTimeout', callback => { timers.add(callback); return callback; });
  t.mock.method(globalThis, 'clearTimeout', callback => timers.delete(callback));
  const days = Array.from({length:50}, (_, i) => new Date(Date.UTC(2024, 0, i+1)).toISOString().slice(0,10));
  account = 'graduating';
  profiles.set(account, { days:days.slice(0,49), choices:{} });
  doc.hidden = true;
  win.dispatchEvent(new Event('academy-account-changed'));
  assert.equal(profiles.get(account).days.length, 49);
  const before = writes;
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(events.at(-1), {scope:account,day:'2024-10-28'});
  assert.equal(profiles.get(account).days.length, 50);
  assert.equal(timers.size, 0, 'No new midnight timer after the final unlock');
  t.mock.timers.setTime(Date.parse('2024-12-01T12:00:00Z'));
  win.dispatchEvent(new Event('pageshow'));
  doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(writes, before + 1);
  assert.equal(timers.size, 0);

  account = 'second'; win.dispatchEvent(new Event('academy-account-changed'));
  assert.equal(timers.size, 1, 'The sibling still has pages to unlock');
  profiles.set(account, {days, choices:{'nitza-50':1}});
  win.dispatchEvent(new CustomEvent('academy-progress-updated', {
    detail:{scope:account, keys:['astromatika.comics.v1']},
  }));
  assert.equal(timers.size, 0, 'A completed sync cancels an existing midnight timer');
  assert.equal(writes, before + 2);
  assert.deepEqual(profiles.get(account), {days, choices:{'nitza-50':1}});
});
