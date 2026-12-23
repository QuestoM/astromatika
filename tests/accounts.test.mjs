// How the account client saves and synchronises when the line, the browser, the
// service or another tab does not cooperate. Times are virtual milliseconds.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import * as merger from '../progress-merge.js';
import { Clock, Device, Server, fflate, keyOf } from './account-client-fixture.mjs';

const minute = 60000;
const book = (words, size) => ({ words: Object.fromEntries(
  Array.from({ length: words }, (_, i) => ['word-' + i, { stage: i % 6, note: String(i).padEnd(size, 'x') }])) });

function world(records) {
  const clock = new Clock(), server = new Server(), account = server.register('noa', records), device = new Device(server, clock);
  device.signIn(account);
  return { clock, server, account, device, saved: domain => account.records.get(domain)?.value };
}
async function playing(records, options) {
  const all = world(records), tab = all.device.open(options);
  await all.clock.until(() => tab.playing && tab.sync === 'saved');
  await all.clock.pass(5000);
  all.device.requests.length = tab.events.length = 0;
  return { ...all, tab };
}

test('on a weak line she plays at once, small documents go first and a large one gets the time it needs', async () => {
  const { clock, device, account, saved } = world({ morse: { completed: [1] } });
  device.uplink = 20;
  device.leaveUnsent(account, 'vocabulary', {}, book(1500, 280), null);
  device.leaveUnsent(account, 'five', {}, { completed: { linear: [0] } }, null);
  const tab = device.open();
  assert.ok(await clock.until(() => tab.playing) < 1000, 'uploads do not hold the entrance');
  assert.ok(await clock.until(() => saved('five')) < 2000);
  await clock.until(() => saved('vocabulary'), minute);
  assert.equal(device.uploads('vocabulary').length, 1);
  await clock.until(() => tab.sync === 'saved');
});

test('a large first download has time to finish', async () => {
  const { clock, device } = world({ vocabulary: book(1500, 600), typing: { completed: 1 } });
  device.downlink = 40;
  const tab = device.open();
  await clock.until(() => tab.playing, minute);
  assert.equal(device.requests.filter(r => r.action === 'progress').length, 1);
  assert.equal(tab.load('typing').completed, 1);
});

test('a line that goes silent is given up and tried again', async () => {
  for (const silence of [{ latency: 1e9 }, { downlink: 1e-9 }]) {
    const { clock, device } = world({ typing: { completed: 1 } });
    Object.assign(device, silence);
    const tab = device.open();
    await clock.until(() => tab.sync === 'offline', 40000);
    Object.assign(device, { latency: 100, downlink: Infinity });
    await clock.until(() => tab.playing, 10000);
  }
});

test('a request that was under way when the line went away does not hold up the next one', async () => {
  const { clock, device } = world();
  device.beforeReply = (request, step) => request.action === 'progress' && step(1e9);
  const tab = device.open();
  await clock.pass(2000);
  device.online = false;
  tab.window.dispatchEvent(new Event('offline'));
  await clock.pass(1000);
  assert.equal(tab.sync, 'offline');
  device.online = true;
  device.beforeReply = null;
  tab.window.dispatchEvent(new Event('online'));
  await clock.until(() => tab.playing, 1000);
});

test('signing in on a weak line lets her play while a large guest notebook is on its way', async () => {
  const { clock, device, saved } = world({ typing: { completed: 1 } });
  device.store.clear();
  device.jar.session = null;
  device.store.set(keyOf('vocabulary'), JSON.stringify(book(1500, 280)));
  device.uplink = 20;
  const tab = device.open();
  await clock.until(() => tab.access === 'locked');
  let ready = false;
  tab.accounts.authenticate('login', 'noa', 'secret', true).then(() => { ready = true; });
  await clock.until(() => ready, 10000);
  assert.ok(tab.playing && !saved('vocabulary'));
  assert.equal(Object.keys(tab.load('vocabulary').words).length, 1500);
  await clock.until(() => saved('vocabulary'), minute);
});

test('a game hears about progress from another device before it can save over it', async () => {
  const { clock, device, account, tab, saved } = await playing({ typing: { passed: [0], completed: 1 } });
  // The typing room keeps its state in memory and reads it again when told.
  let state = tab.load('typing');
  tab.window.addEventListener('academy-progress-updated', e => { if (e.detail.keys.includes(keyOf('typing'))) state = tab.load('typing'); });
  account.records.set('typing', { rev: 2, value: { passed: [0, 1, 2], completed: 3 } });
  device.latency = 1500;
  tab.save('station', { track: 'typing' });
  tab.accounts.sync();
  await clock.until(() => device.uploads('station').length);
  tab.save('typing', state = { ...state, best: 31 });
  await clock.until(() => tab.sync === 'saved');
  assert.deepEqual(saved('typing'), { passed: [0, 1, 2], completed: 3, best: 31 });
});

test('a refused document is sent once, until it changes, the page reloads or she asks', async () => {
  const { clock, server, device, tab, saved } = await playing();
  server.refuse.research = 413;
  tab.save('research', { answers: 1 });
  for (let i = 1; i <= 20; i++) { tab.save('typing', { completed: i }); await clock.pass(10000); }
  assert.equal(saved('typing').completed, 20);
  assert.equal(device.uploads('research').length, 1);
  assert.equal(tab.sync, 'partial', 'the account shows that something is still waiting');
  tab.save('research', { answers: 2 });
  await clock.pass(5000);
  assert.equal(device.uploads('research').length, 2);
  await Promise.all([tab.accounts.sync(), clock.pass(5000)]);
  assert.equal(device.uploads('research').length, 3);
  server.refuse = {};
  tab.close();
  const next = device.open();
  await clock.until(() => next.sync === 'saved');
  assert.equal(saved('research').answers, 2);
});

test('a document unknown to an older service does not hold up the documents behind it', async () => {
  const { clock, server, device, account, saved } = world();
  server.refuse.mind = 404;
  device.leaveUnsent(account, 'mind', {}, { slots: { 'fold/1': { seed: 1 } } }, null);
  device.leaveUnsent(account, 'rover', {}, { slots: { 1: { seed: 1, at: 1 } } }, null);
  const tab = device.open();
  await clock.until(() => tab.sync === 'partial');
  assert.ok(tab.playing && saved('rover'));
});

// Signs out and in again on the same device, and tells what stayed on it.
async function comeBack({ clock, device, account, tab }) {
  let left = false;
  tab.accounts.leave().then(() => { left = true; });
  await clock.pass(10000);
  assert.ok(left, 'signed out');
  assert.deepEqual([tab.accounts.scope(), tab.load('morse')], ['guest', {}]);
  const own = 'astromatika.profile.' + account.user.id + '.';
  const kept = [...device.store.keys()].filter(key => key.startsWith(own)).map(key => key.slice(own.length)).sort();
  tab.close();
  const next = device.open();
  await clock.pass(1000);
  next.accounts.authenticate('login', 'noa', 'secret', false);
  await clock.until(() => next.playing && next.sync === 'saved');
  return { kept, tab: next };
}

// A tab from before a release clears the account's own records as soon as it hears that she signed out.
function clearedByEarlierTab({ device, account }) {
  const own = 'astromatika.profile.' + account.user.id + '.';
  for (const key of [...device.store.keys()]) if (key.startsWith(own)) device.store.delete(key);
}
const second = ({ device, account }) => JSON.parse(device.store.get('astromatika.kept.' + account.user.id) ?? 'null');
async function signedOut(visit) {
  let left = false;
  visit.tab.accounts.leave().then(() => { left = true; });
  await visit.clock.until(() => left, 20000);
}
async function signedIn({ clock, device }, options) {
  const tab = device.open(options);
  await clock.pass(1000);
  tab.accounts.authenticate('login', 'noa', 'secret', false);
  await clock.until(() => tab.playing && tab.sync !== 'syncing');
  return tab;
}

test('what stays here after a sign-out survives a tab from before the release', async () => {
  const visit = await playing({ morse: { completed: [1] }, vocabulary: book(1200, 200) }), { clock, server, device, account, tab, saved } = visit;
  server.refuse = { morse: 400, vocabulary: 400 };
  tab.save('morse', { completed: [0, 1] });
  tab.save('vocabulary', { ...tab.load('vocabulary'), draft: 'שלום' });
  tab.save('typing', { completed: 4 });
  await signedOut(visit);
  clearedByEarlierTab(visit);
  tab.close();
  server.refuse = {};
  const next = await signedIn(visit);
  await clock.until(() => next.sync === 'saved');
  assert.deepEqual([saved('typing').completed, saved('morse').completed, saved('vocabulary').draft], [4, [0, 1], 'שלום']);
  assert.equal(Object.keys(saved('vocabulary').words).length, 1200);
  assert.equal(second(visit), null, 'nothing is kept twice once she is back');
});

test('she may also come back through the earlier tab, and nothing of the second copy is lost', async () => {
  const visit = await playing({ morse: { completed: [1] }, five: { completed: { linear: [0] } } });
  const { clock, server, device, account, saved } = visit;
  server.refuse = { morse: 400, five: 400 };
  visit.tab.save('morse', { completed: [0, 1] });
  visit.tab.save('five', { completed: { linear: [0, 1] } });
  await signedOut(visit);
  clearedByEarlierTab(visit);
  visit.tab.close();
  server.refuse = {};
  // The earlier tab read the account, which has moved on, and she went on playing one of the two games there.
  const own = 'astromatika.profile.' + account.user.id + '.';
  account.records.set('morse', { rev: 2, value: { completed: [1, 2] } });
  device.signIn(account);
  device.store.set(own + keyOf('morse'), JSON.stringify({ base: { completed: [1, 2] }, local: { completed: [1, 2] }, rev: 2, dirty: false }));
  device.leaveUnsent(account, 'five', { completed: { linear: [0] } }, { completed: { linear: [0], graph: [1] } }, 1);
  const page = visit.tab = device.open();
  await clock.until(() => page.playing && page.sync === 'saved');
  assert.deepEqual([...saved('morse').completed].sort(), [0, 1, 2]);
  assert.deepEqual(saved('five').completed, { linear: [0], graph: [1] });
  assert.deepEqual(Object.keys(second(visit)), [keyOf('five')], 'the unsent record went first');
  // Something waits again when she signs out. The copy now holds both.
  server.refuse = { morse: 400 };
  page.save('morse', { completed: [0, 1, 2, 3] });
  await signedOut(visit);
  assert.deepEqual(Object.keys(second(visit)).sort(), [keyOf('five'), keyOf('morse')]);
  clearedByEarlierTab(visit);
  page.close();
  server.refuse = {};
  const next = await signedIn(visit);
  await clock.until(() => next.sync === 'saved');
  assert.deepEqual([...saved('morse').completed].sort(), [0, 1, 2, 3]);
  assert.deepEqual(saved('five').completed, { linear: [0, 1], graph: [1] });
  assert.equal(second(visit), null);
});

test('a guest import that waits survives a tab from before the release as well', async () => {
  const visit = world(), { clock, device, account, saved } = visit;
  device.store.clear();
  device.jar.session = null;
  const tab = visit.tab = device.open({ modules: { './progress-merge.js': null } });
  device.store.set(keyOf('five'), JSON.stringify({ completed: { linear: [0] } }));
  await clock.pass(1000);
  tab.accounts.authenticate('login', 'noa', 'secret', true);
  await clock.until(() => tab.playing && tab.sync === 'partial');
  device.store.delete(keyOf('five'));
  await signedOut(visit);
  clearedByEarlierTab(visit);
  tab.close();
  const next = await signedIn(visit);
  await clock.until(() => next.sync === 'saved');
  assert.deepEqual(saved('five').completed, { linear: [0] });
  assert.equal(second(visit), null);
});

test('a device without room for the second copy keeps the records themselves', async () => {
  const visit = await playing(), { clock, server, device, account, tab, saved } = visit;
  server.refuse.research = 400;
  tab.save('research', { answers: 'x'.repeat(5000) });
  await clock.pass(3000);
  device.quota = [...device.store].reduce((sum, [name, value]) => sum + name.length + value.length, 0) + 300;
  await signedOut(visit);
  assert.equal(second(visit), null);
  assert.ok(tab.accounts.available(), 'no word of a full device');
  assert.equal(device.stored(account, 'research').local.answers.length, 5000);
  tab.close();
  server.refuse = {};
  device.quota = Infinity;
  const next = await signedIn(visit);
  await clock.until(() => next.sync === 'saved');
  assert.equal(saved('research').answers.length, 5000);
});

test('she can sign out with a refused document, and it goes out at her next sign-in here', async () => {
  const visit = await playing(), { clock, server, device, tab, saved } = visit;
  const other = device.open();
  await clock.until(() => other.playing);
  other.show(false);
  server.refuse.morse = 400;
  device.beforeReply = request => {
    if (request.action !== 'logout') return;
    tab.save('five', { completed: { linear: [0] } }); // A game still open behind the panel.
    server.refuse = {};
  };
  tab.save('morse', { completed: [0] });
  tab.save('typing', { completed: 4 });
  const again = await comeBack(visit);
  assert.deepEqual(again.kept, [keyOf('five'), keyOf('morse'), 'kept']);
  assert.deepEqual([saved('typing').completed, saved('morse').completed, saved('five').completed], [4, [0], { linear: [0] }]);
  assert.deepEqual((await comeBack({ ...visit, ...again })).kept, []);
});

test('a guest import that could not finish waits for her next sign-in here', async () => {
  const { clock, device, account, saved } = world();
  device.store.clear();
  device.jar.session = null;
  const tab = device.open({ modules: { './progress-merge.js': null } });
  device.store.set(keyOf('five'), JSON.stringify({ completed: { linear: [0] } }));
  await clock.pass(1000);
  tab.accounts.authenticate('login', 'noa', 'secret', true);
  await clock.until(() => tab.playing && tab.sync === 'partial');
  device.store.delete(keyOf('five'));
  const again = await comeBack({ clock, device, account, tab });
  assert.deepEqual(again.kept, ['awaitingImport', 'kept']);
  assert.deepEqual(saved('five').completed, { linear: [0] });
});

test('another account opens at once in a tab that was still sending for the former one', async () => {
  const { clock, server, device, tab } = await playing();
  server.register('dana', { typing: { completed: 7 } });
  const other = device.open();
  await clock.until(() => other.playing && other.sync === 'saved');
  let held;
  device.beforeReply = (request, step) => {
    if (request.method === 'PUT' && !held) return step(1e9, held = request);
  };
  tab.save('typing', { completed: 1 });
  await clock.until(() => held);
  other.accounts.leave();
  await clock.until(() => tab.access === 'locked', 2000);
  other.accounts.authenticate('login', 'dana', 'secret', false);
  await clock.until(() => tab.playing, 2000);
  assert.equal(tab.load('typing').completed, 7);
});

test('a document that cannot be merged does not stop the others', async () => {
  const failing = { mergeProgressKey() { throw new TypeError('unexpected document'); } };
  for (const module of [null, failing]) {
    const { clock, device, account, saved } = world({ five: { completed: { linear: [0] } } });
    device.leaveUnsent(account, 'five', {}, { completed: { graph: [1] } }, null);
    device.leaveUnsent(account, 'typing', {}, { completed: 1 }, null);
    const tab = device.open({ modules: { './progress-merge.js': module } });
    await clock.until(() => tab.sync === 'partial');
    assert.ok(tab.playing && saved('typing'));
    assert.deepEqual(tab.load('five').completed, { graph: [1] }, 'her own copy stays');
    assert.ok(device.requests.length < 10);
  }
});

test('the first sign-in on a device needs no merge rules', async () => {
  const { clock, device } = world({ five: { completed: { linear: [0] } } });
  const tab = device.open({ modules: { './progress-merge.js': null } });
  await clock.until(() => tab.playing && tab.sync === 'saved');
  assert.deepEqual(tab.load('five').completed, { linear: [0] });
});

test('a tab that stays open through a release can still merge', async () => {
  const { clock, account, tab, saved } = await playing({ typing: { passed: [0], completed: 1 } });
  await clock.pass(minute);
  tab.modules['./progress-merge.js'] = null; // The new release has other file names.
  account.records.set('typing', { rev: 2, value: { passed: [0, 3], completed: 2 } });
  tab.save('typing', { passed: [0, 1], completed: 2 });
  await clock.pass(5000);
  assert.equal(tab.sync, 'saved');
  assert.deepEqual(saved('typing').passed, [0, 1, 3]);
});

test('an account that went back to an older copy merges with the device instead of refusing it for ever', async () => {
  const { clock, device, account, tab, saved } = await playing({ typing: { passed: [0], completed: 1 }, morse: { completed: [0] } });
  for (const domain of ['typing', 'morse']) account.records.get(domain).rev = 9;
  await Promise.all([tab.accounts.sync(), clock.pass(1000)]);
  account.records.set('typing', { rev: 2, value: { passed: [3], completed: 1 } });
  account.records.delete('morse');
  device.requests.length = 0;
  tab.save('typing', { ...tab.load('typing'), passed: [0, 1], completed: 2 });
  tab.save('morse', { completed: [0, 1] });
  await clock.pass(minute);
  assert.equal(tab.sync, 'saved');
  assert.deepEqual(saved('typing').passed, [0, 1, 3]);
  assert.deepEqual(saved('morse').completed, [0, 1]);
  assert.ok(device.uploads().length <= 5, device.uploads().length + ' uploads');
});

test('one save is one request, and changes from another device arrive within a minute or two', async () => {
  const { clock, device, account, tab } = await playing();
  account.records.set('morse', { rev: 1, value: { completed: [2] } });
  for (let i = 1; i <= 5; i++) { tab.save('typing', { completed: i }); await clock.pass(3000); }
  assert.equal(device.uploads('typing').length, 5);
  assert.ok(device.requests.length <= 6, device.requests.length + ' requests for five saves');
  await clock.until(() => tab.load('morse').completed, 2 * minute);
  assert.deepEqual(tab.news, [keyOf('morse')]);
  account.records.set('morse', { rev: 2, value: { completed: [2, 3] } });
  await Promise.all([tab.accounts.sync(), clock.pass(3000)]);
  assert.deepEqual(tab.load('morse').completed, [2, 3], 'asking brings the account up to date');
});

test('typing in a large notebook does not send the whole notebook every second', async () => {
  const { clock, device, tab, saved } = await playing({ vocabulary: book(1000, 300) });
  for (let i = 1; i <= 120; i++) { tab.save('vocabulary', { ...tab.load('vocabulary'), draft: i }); await clock.pass(500); }
  const sent = device.uploads().reduce((sum, request) => sum + request.size, 0);
  assert.ok(sent < 2e6, sent + ' characters in a minute');
  await clock.until(() => tab.sync === 'saved', 30000);
  assert.equal(saved('vocabulary').draft, 120);
});

test('a large notebook leaves the device when she puts the phone away', async () => {
  const { clock, device, tab, saved } = await playing({ vocabulary: book(1000, 300) });
  const type = draft => tab.save('vocabulary', { ...tab.load('vocabulary'), draft });
  type(1);
  await clock.until(() => tab.sync === 'saved');
  type(2);
  tab.show(false);
  await clock.pass(1000);
  assert.equal(saved('vocabulary').draft, 2);
  tab.show(true);
  await clock.pass(minute);
  device.uplink = 100;
  type(3);
  await clock.until(() => device.uploads().at(-1).done === false);
  type(4);
  tab.show(false);
  await clock.pass(10000);
  assert.equal(saved('vocabulary').draft, 4, 'also what she did while the former pass was on its way');
});

test('coming back to the tab neither saves again nor disturbs the open game', async () => {
  const { clock, device, tab, saved } = await playing({ morse: { xp: 0, completed: [] } });
  tab.save('morse', { xp: 40, completed: [1], channel: 'audio' });
  tab.show(false);
  await clock.pass(5000);
  assert.equal(saved('morse').xp, 40, 'the hidden page sent it');
  tab.show(true);
  await clock.pass(5000);
  assert.equal(device.uploads().length, 1);
  assert.deepEqual(tab.news, []);
  assert.equal(tab.sync, 'saved');
});

test('a browser without AbortSignal.timeout can sign in and save', async () => {
  const { clock, tab, saved } = await playing({}, { signals: false });
  tab.save('typing', { completed: 1 });
  await clock.until(() => saved('typing'), 5000);
});

test('a session check that fails is tried again, without claiming that the session ended', async () => {
  for (const answer of [null, [503, { error: 'unavailable' }], [200, '<title>Sign in to this network</title>']]) {
    const { clock, device, account } = world();
    device.online = !!answer;
    device.answer = r => r.action === 'session' ? answer : null;
    const tab = device.open();
    await clock.pass(1000);
    // The entry screen says that it waits for a connection, and offers to try again.
    assert.deepEqual([tab.access, tab.sync, tab.accounts.status().restoring], ['checking', 'offline', true]);
    assert.ok(!device.store.has('astromatika.profile.' + account.user.id + '.expired'));
    device.online = true;
    device.answer = null;
    await clock.until(() => tab.playing, 5000);
  }
});

test('the retry button on the entry screen checks the session at once', async () => {
  const { clock, device } = world();
  device.online = false;
  const tab = device.open();
  await clock.pass(1000);
  device.online = true;
  tab.accounts.sync();
  assert.equal(tab.sync, 'checking');
  await clock.until(() => tab.playing, 1000);
});

test('a session that did end asks her to sign in again and keeps her work', async () => {
  const { clock, device, tab, account } = await playing();
  device.jar.session = null;
  tab.save('typing', { completed: 3 });
  await clock.until(() => tab.sync === 'reauth', 10000);
  assert.equal(tab.access, 'locked');
  device.online = false;
  const next = device.open();
  await clock.pass(1000);
  assert.deepEqual([next.sync, next.access], ['reauth', 'locked'], 'also without a line');
  device.online = true;
  next.accounts.authenticate('login', 'noa', 'secret', false);
  await clock.until(() => next.playing && next.sync === 'saved');
  assert.equal(account.records.get('typing').value.completed, 3);
});

test('the account loads while the scripts still arrive, and the page opens when it can draw', async () => {
  const { clock, device } = world({ typing: { completed: 1 } });
  const tab = device.open({ ready: false });
  clock.set(() => tab.ready(), 4000);
  await clock.pass(3900);
  assert.deepEqual(device.requests.map(r => r.action), ['session', 'progress']);
  assert.equal(tab.access, 'checking', 'the entry screen stays until there is something behind it');
  assert.equal(await clock.until(() => tab.playing), 4000);
});

test('a document that does not fit in storage leaves the other games on the device', async () => {
  const { clock, device, tab } = await playing();
  device.quota = 60000;
  device.online = false;
  tab.save('research', { answers: 1, taught: { long: 'x'.repeat(80000) } });
  assert.equal(tab.accounts.available(), false);
  assert.equal(tab.load('research').answers, 1);
  tab.save('typing', { completed: 1 });
  tab.close();
  const next = device.open();
  assert.equal(next.load('typing').completed, 1);
  device.online = true;
  await clock.until(() => next.sync === 'saved');
  next.save('research', { answers: 2 });
  assert.equal(next.accounts.available(), true);
});

test('a change in one tab reaches the other, and its acknowledgement does not', async () => {
  const { clock, device, tab } = await playing({ vocabulary: book(700, 400) });
  const other = device.open();
  await clock.until(() => other.playing && other.sync === 'saved');
  await clock.pass(5000);
  other.events.length = 0;
  for (const domain of ['typing', 'vocabulary']) {
    const next = { ...tab.load(domain), stats: { rounds: 1 } };
    tab.save(domain, next);
    await clock.pass(10);
    assert.deepEqual(other.load(domain), next);
  }
  await clock.until(() => tab.sync === 'saved');
  await clock.pass(1000);
  assert.deepEqual(other.news, [keyOf('typing'), keyOf('vocabulary')]);
});

// What a tab opened before this release does with a stored notebook.
function olderReading(text) {
  if (text.startsWith('~deflate1:')) text = inflateRawSync(Buffer.from(text.slice(10), 'base64')).toString();
  const doc = JSON.parse(text), local = { ...doc.base };
  for (const field of doc.removedFields || []) delete local[field];
  for (const [field, patch] of Object.entries(doc.changes)) {
    if (!['words', 'lists', 'parked', 'finished'].includes(field)) { local[field] = patch; continue; }
    local[field] = { ...local[field] };
    for (const [key, value] of Object.entries(patch)) if (value === null) delete local[field][key]; else local[field][key] = value;
  }
  return { ...doc, local };
}

test('a notebook reads back exactly, in this page, the next one and an older tab', async () => {
  let seed = 11;
  const random = n => (seed = (seed * 48271) % 2147483647) % n;
  for (const size of [3, 200, 900, 5000]) {
    const { clock, device, account, tab, saved } = await playing({ vocabulary: { version: 1, ...book(size, 180), lists: { a: { name: 'המילים שלי', entries: [] } }, stats: { rounds: 1 } } });
    for (let round = 0; round < 8; round++) {
      const next = tab.load('vocabulary');
      const edits = round === 6 ? size : 1 + random(4);
      for (let i = 0; i < edits; i++) next.words['word-' + random(size + 5)] = { stage: random(6), note: 'שלום ' + '⭐'.repeat(random(40)), at: random(1e9) };
      delete next.words['word-' + random(size)];
      if (round % 3 === 1) delete next.stats; else next.stats = { rounds: round };
      next.run = round % 2 ? { id: 'round-' + round, order: [3, 1, 2] } : null;
      const expected = structuredClone(next);
      tab.save('vocabulary', next);
      next.words = {}; // Games go on changing the object they saved.
      assert.deepEqual(tab.load('vocabulary'), expected);
      const text = device.store.get('astromatika.profile.' + account.user.id + '.' + keyOf('vocabulary'));
      const older = olderReading(text);
      assert.deepEqual(older.local, expected);
      assert.equal(older.dirty, true);
      assert.deepEqual(device.open().load('vocabulary'), expected);
      if (round % 3 === 2) {
        await clock.until(() => tab.sync === 'saved');
        assert.deepEqual(saved('vocabulary'), expected);
      }
    }
  }
});

test('one answer in a full notebook does not encode the whole notebook again', async () => {
  const { tab } = await playing({ vocabulary: book(5000, 200) });
  const answer = i => { const state = tab.load('vocabulary'); state.words['word-' + i].stage = 9; return state; };
  tab.save('vocabulary', answer(1));
  const state = answer(2), size = JSON.stringify(state).length;
  const { stringify, parse } = JSON, { deflateSync } = fflate;
  let work = 0;
  const count = (fn, length) => (...args) => { const result = fn(...args); work += length(args, result); return result; };
  JSON.stringify = count(stringify, (_, text) => text?.length || 0);
  JSON.parse = count(parse, ([text]) => text?.length || 0);
  fflate.deflateSync = count(deflateSync, ([bytes]) => bytes.length);
  try { tab.save('vocabulary', state); }
  finally { Object.assign(JSON, { stringify, parse }); fflate.deflateSync = deflateSync; }
  assert.ok(work < size / 100, work + ' characters for one word in a notebook of ' + size);
});

test('a stored notebook that cannot be read stays untouched', async () => {
  const { clock, device, account, tab } = await playing();
  device.online = false;
  tab.save('vocabulary', book(1500, 200));
  tab.close();
  const name = 'astromatika.profile.' + account.user.id + '.' + keyOf('vocabulary'), text = device.store.get(name);
  assert.ok(text.startsWith('~deflate1:'));
  device.online = true;
  account.records.set('vocabulary', { rev: 1, value: book(1, 5) });
  // The page arrived without its compression script.
  const broken = device.open({ compression: false });
  await clock.until(() => broken.playing);
  broken.save('vocabulary', book(2, 5));
  await clock.pass(5000);
  assert.equal(device.store.get(name), text);
  const again = await comeBack({ clock, device, account, tab: broken });
  assert.deepEqual(again.kept, [keyOf('vocabulary'), 'kept'], 'also after signing out');
  assert.equal(Object.keys(again.tab.load('vocabulary').words).length, 1500);
});

// Everything that this device holds of the account, and who it thinks is signed in.
const kept = ({ device, account }) => [...device.store.keys()]
  .filter(key => key.includes(account.user.id) || key === 'astromatika.account.identity.v1').sort();
const statuses = tab => tab.events.filter(([, name]) => name === 'academy-account-status').map(([, , detail]) => detail.sync);

test('a save made while the same game is still on its way leaves a phone that is put away', async () => {
  for (const latency of [300, 3000]) {
    const { clock, device, tab, saved } = await playing({ typing: { passed: [0], completed: 1 } });
    device.latency = latency;
    tab.save('typing', { passed: [0, 1], completed: 2 });
    await clock.until(() => device.uploads('typing').length);
    tab.save('typing', { passed: [0, 1, 2], completed: 3 });
    tab.show(false);
    await clock.pass(4 * latency + 2000);
    assert.deepEqual(saved('typing').passed, [0, 1, 2], 'with ' + latency + ' ms to the service');
    assert.equal(tab.sync, 'saved');
    assert.ok(device.uploads().length <= 3, device.uploads().length + ' uploads');
  }
});

test('what a game saves when the page is hidden leaves in a request that outlives the page', async () => {
  const place = { passed: [0], completed: 1, run: { line: 2, pos: 14 } };
  // The typing room saves her place when the page is hidden. The phone stops the page right after.
  const frozen = await playing({ typing: { passed: [0], completed: 1 } });
  frozen.tab.document.addEventListener('visibilitychange', () => { if (frozen.tab.document.hidden) frozen.tab.save('typing', place); });
  frozen.tab.show(false);
  frozen.tab.freeze();
  await frozen.clock.pass(minute);
  assert.deepEqual(frozen.saved('typing'), place);
  assert.deepEqual(frozen.device.uploads().map(request => request.keepalive), [true]);

  // A browser whose event does not travel on from the document to the window.
  const { clock, device, tab, saved } = await playing({ typing: { passed: [0], completed: 1 } });
  tab.document.addEventListener('visibilitychange', () => { if (tab.document.hidden) tab.save('typing', place); });
  tab.save('morse', { completed: [0] });
  Object.assign(tab.document, { visibilityState: 'hidden', hidden: true });
  tab.document.dispatchEvent(new Event('visibilitychange'));
  await clock.pass(20);
  assert.deepEqual(device.uploads().map(request => request.keepalive), [true, true], 'both documents left at once');
  await clock.pass(1000);
  assert.deepEqual([saved('typing'), saved('morse').completed, tab.sync], [place, [0], 'saved']);
});

test('closing a page that was just hidden does not send the same save twice', async () => {
  const { clock, device, tab, saved } = await playing({ morse: { completed: [] } });
  tab.save('morse', { completed: [0] });
  tab.show(false);
  tab.close();
  await clock.pass(5000);
  assert.deepEqual(saved('morse').completed, [0]);
  assert.equal(device.uploads().length, 1);
});

test('an answer that says nothing about the document does not set it aside', async () => {
  for (const status of [403, 404, 405, 408, 415, 429, 502]) {
    const { clock, device, tab, saved } = await playing();
    let passing = 1;
    device.answer = request => request.method === 'PUT' && passing-- > 0 ? [status, { error: 'not_now' }] : null;
    tab.save('typing', { completed: 1 });
    await clock.pass(30000);
    assert.equal(saved('typing')?.completed, 1, 'after one ' + status);
    assert.equal(tab.sync, 'saved');
    assert.equal(device.uploads().length, 2);
  }
});

test('a document that the service keeps failing on does not slow the saves of other games', async () => {
  const { clock, server, device, tab, saved } = await playing();
  server.refuse.typing = 500;
  tab.save('typing', { completed: 1 });
  for (let i = 1; i <= 20; i++) {
    tab.save('morse', { completed: [i] });
    const start = clock.now;
    await clock.until(() => saved('morse')?.completed[0] === i);
    assert.ok(clock.now - start < 2000, 'save ' + i + ' took ' + (clock.now - start) + ' ms');
    await clock.pass(7000);
  }
  assert.equal(tab.sync, 'partial', 'the account shows that something is still waiting');
  assert.ok(device.uploads('typing').length <= 8, device.uploads('typing').length + ' tries in three minutes');
  server.refuse = {};
  await clock.until(() => tab.sync === 'saved', 2 * minute);
  assert.equal(saved('typing').completed, 1);
});

test('the button that loads her progress answers as soon as the games open', async () => {
  const opened = [];
  for (const press of [false, true]) {
    const { clock, device } = world({ vocabulary: book(1500, 300), typing: { completed: 1 } });
    device.store.clear();
    device.jar.session = null;
    device.store.set(keyOf('research'), JSON.stringify({ taught: Object.fromEntries(Array.from({ length: 9000 }, (_, i) => ['topic-' + i + '-' + 'x'.repeat(20), true])) }));
    Object.assign(device, { uplink: 20, downlink: 40 });
    const tab = device.open();
    await clock.until(() => tab.access === 'locked');
    const start = clock.now;
    let back = false, answered = 0;
    tab.accounts.authenticate('login', 'noa', 'secret', true).then(() => { back = true; });
    await clock.until(() => back);
    assert.ok(!tab.accounts.canPlay(), 'the panel came back while the account was still loading');
    if (press) tab.accounts.sync().then(() => { answered = clock.now; });
    await clock.until(() => tab.accounts.canPlay(), 5 * minute);
    opened.push(clock.now - start);
    if (!press) continue;
    await clock.pass(100);
    assert.ok(answered, 'the button is free again when the games open');
  }
  assert.ok(opened[1] <= opened[0] + 100, 'pressing took ' + opened[1] + ' ms, waiting ' + opened[0]);
});

test('an account that went back to an older copy gets back every document of this device, also what she does not touch again', async () => {
  const { clock, device, account, tab, saved } = await playing({ typing: { passed: [0], completed: 1 }, morse: { completed: [0] }, five: { completed: { linear: [0] } } });
  const backup = new Map([...account.records].map(([domain, record]) => [domain, structuredClone(record)]));
  tab.save('typing', { passed: [0, 1], completed: 2 });
  tab.save('morse', { completed: [0, 1] });
  tab.save('rover', { slots: { 1: { seed: 1, at: 1 } } }); // A game she opened for the first time after the backup.
  await clock.until(() => tab.sync === 'saved');
  // Another device went on from the restored copy before this one noticed.
  backup.set('typing', { rev: 2, value: { passed: [0, 3], completed: 2 } });
  account.records = backup;
  tab.events.length = device.requests.length = 0;
  await clock.pass(3 * minute);
  assert.deepEqual(saved('typing').passed, [0, 1, 3]);
  assert.deepEqual(saved('morse').completed, [0, 1]);
  assert.deepEqual(saved('rover').slots, { 1: { seed: 1, at: 1 } });
  assert.deepEqual(saved('five').completed, { linear: [0] });
  assert.equal(tab.sync, 'saved');
  assert.deepEqual([tab.load('typing').passed, tab.load('morse').completed], [[0, 1, 3], [0, 1]]);
  assert.ok(tab.news.includes(keyOf('typing')) && !tab.news.includes(keyOf('rover')), 'the open game hears of what changed for it');
  assert.ok(device.uploads().length <= 4, device.uploads().length + ' uploads');
});

test('a document that the older copy never had is sent again, although nothing else went back', async () => {
  const { clock, device, account, tab, saved } = await playing({ typing: { completed: 1 } });
  tab.save('rover', { slots: { 1: { seed: 1, at: 1 } } });
  await clock.until(() => tab.sync === 'saved');
  account.records.delete('rover');
  await clock.pass(3 * minute);
  assert.deepEqual(saved('rover').slots, { 1: { seed: 1, at: 1 } });
  // The next page finds it there, and asks about it only once.
  tab.close();
  device.requests.length = 0;
  const next = device.open();
  await clock.pass(5 * minute);
  assert.equal(device.uploads().length, 0);
  assert.equal(next.sync, 'saved');
});

test('looking for an older copy does not download a large notebook', async () => {
  const { clock, server, tab } = await playing({ vocabulary: book(1500, 300), typing: { completed: 1 }, morse: { completed: [0] } });
  const named = [], reply = server.reply.bind(server);
  server.reply = (jar, method, action, headers, body) => {
    if (action === 'progress') named.push(Object.keys(JSON.parse(headers['X-Academy-Versions'])).sort());
    return reply(jar, method, action, headers, body);
  };
  await clock.pass(6 * minute);
  assert.ok(named.length >= 3 && named.every(names => names.includes('vocabulary')), JSON.stringify(named));
  assert.equal(named.filter(names => !names.includes('typing') && !names.includes('morse')).length, 1, 'the small documents are looked at once on a page');
  assert.equal(tab.sync, 'saved');
});

test('she can sign out with a document that cannot be merged, and it is merged at her next sign-in here', async () => {
  const failing = { ...merger, mergeProgressKey() { throw new TypeError('unexpected document'); } };
  for (const module of [null, failing]) {
    const visit = world({ five: { completed: { linear: [0] } } }), { clock, device, account, saved } = visit;
    device.leaveUnsent(account, 'five', {}, { completed: { graph: [1] } }, null);
    const tab = device.open({ modules: { './progress-merge.js': module } });
    await clock.until(() => tab.playing && tab.sync === 'partial');
    const again = await comeBack({ ...visit, tab });
    assert.deepEqual(again.kept, [keyOf('five'), 'kept']);
    assert.deepEqual(saved('five').completed, { linear: [0], graph: [1] });
  }
});

test('signing out gives a document that the service did not take one more try, and keeps it here when that fails too', async () => {
  const once = await playing();
  let passing = 1;
  once.device.answer = request => request.method === 'PUT' && passing-- > 0 ? [503, { error: 'busy' }] : null;
  once.tab.save('typing', { completed: 4 });
  assert.deepEqual((await comeBack(once)).kept, []);
  assert.equal(once.saved('typing').completed, 4);

  const visit = await playing(), { server, device, tab, saved } = visit;
  server.refuse.typing = 503;
  device.beforeReply = request => { if (request.action === 'logout') server.refuse = {}; };
  tab.save('typing', { completed: 4 });
  assert.deepEqual((await comeBack(visit)).kept, [keyOf('typing'), 'kept']);
  assert.equal(saved('typing').completed, 4);
});

test('signing out sends a large notebook that changed again while it was on its way', async () => {
  const visit = await playing({ vocabulary: book(1000, 300) }), { device, tab, saved } = visit;
  const type = draft => tab.save('vocabulary', { ...tab.load('vocabulary'), draft });
  type(1);
  let open = true;
  device.beforeReply = request => {
    if (request.action !== 'progress/vocabulary' || !open) return;
    open = false;
    type(2); // The game behind the panel saves once more.
  };
  assert.deepEqual((await comeBack(visit)).kept, []);
  assert.equal(saved('vocabulary').draft, 2);
});

test('a waiting guest import that this page cannot unpack stays on the device when she signs out', async () => {
  const visit = world({ typing: { completed: 1 } }), { clock, device, account, saved } = visit;
  device.store.clear();
  device.jar.session = null;
  let tab = device.open({ modules: { './progress-merge.js': null } });
  await clock.pass(1000);
  device.store.set(keyOf('vocabulary'), JSON.stringify(book(1500, 200)));
  tab.accounts.authenticate('login', 'noa', 'secret', true);
  await clock.until(() => tab.playing && tab.sync === 'partial');
  // The guest's notebook came with her from the other address. Only the import holds it.
  device.store.delete(keyOf('vocabulary'));
  assert.ok(device.store.get('astromatika.profile.' + account.user.id + '.awaitingImport').startsWith('~deflate1:'));
  tab.close();
  tab = device.open({ compression: false }); // The next page arrived without its compression script.
  await clock.until(() => tab.playing, minute);
  assert.equal(tab.sync, 'partial', 'the account shows that something is still waiting');
  const again = await comeBack({ ...visit, tab });
  assert.deepEqual(again.kept, ['awaitingImport', 'kept']);
  assert.equal(Object.keys(saved('vocabulary').words).length, 1500);
});

test('attaching local progress tells whether it was attached, and keeps it for another try', async () => {
  const { clock, device, account, saved } = world({ typing: { passed: [0], completed: 1 } });
  device.store.set(keyOf('morse'), JSON.stringify({ completed: [0, 1] }));
  const tab = device.open({ modules: { './progress-merge.js': null } });
  await clock.until(() => tab.playing);
  await clock.pass(3000);
  const attach = async () => {
    let answer;
    tab.accounts.attachLocal().then(value => { answer = [value]; }, error => { answer = [error.message]; });
    await clock.until(() => answer, 20000);
    return answer[0];
  };
  assert.equal(await attach(), 'import_waiting');
  assert.ok(!saved('morse') && device.store.has('astromatika.profile.' + account.user.id + '.awaitingImport'));
  assert.equal(tab.sync, 'partial');
  tab.modules['./progress-merge.js'] = merger; // The line is back, and she tries again.
  assert.equal(await attach(), true);
  assert.deepEqual(saved('morse').completed, [0, 1]);
  await clock.until(() => tab.sync === 'saved');
  device.store.delete(keyOf('morse'));
  assert.equal(await attach(), false, 'nothing on this device to attach');
});

test('deleting the account leaves nothing of it on this device', async () => {
  const visit = await playing({ typing: { completed: 1 } }, { modules: { './progress-merge.js': null } });
  const { clock, server, device, account, tab } = visit, own = 'astromatika.profile.' + account.user.id + '.';
  const other = device.open();
  await clock.until(() => other.playing);
  // An earlier sign-out left a document here. Since then one was refused, one is unsent and a guest import waits.
  device.store.set(own + 'kept', JSON.stringify([keyOf('five'), 'awaitingImport']));
  device.store.set('astromatika.kept.' + account.user.id, JSON.stringify({ awaitingImport: '{"other":1}' }));
  device.store.set(own + 'awaitingImport', JSON.stringify({ [keyOf('rover')]: { slots: { 1: { seed: 1, at: 1 } } } }));
  server.refuse.morse = 400;
  tab.save('morse', { completed: [0] });
  await clock.until(() => tab.sync === 'partial');
  device.online = false;
  tab.save('five', { completed: { linear: [0] } });
  device.online = true;
  let deleted = false;
  tab.accounts.leave('secret', true).then(() => { deleted = true; });
  await clock.until(() => deleted, 10000);
  await clock.pass(1000);
  assert.deepEqual(kept(visit), []);
  assert.ok(!server.accounts.has('noa'));
  assert.deepEqual([tab.accounts.scope(), tab.sync, other.accounts.scope(), other.load('morse')], ['guest', 'guest', 'guest', {}]);
  const next = device.open();
  await clock.pass(1000);
  assert.deepEqual([next.sync, next.access, kept(visit)], ['guest', 'locked', []]);
});

test('choosing to discard what waits after a session ended leaves nothing on this device', async () => {
  const visit = await playing({ typing: { completed: 1 } }), { clock, device, account, tab } = visit;
  const own = 'astromatika.profile.' + account.user.id + '.';
  const other = device.open();
  await clock.until(() => other.playing);
  device.store.set(own + 'kept', JSON.stringify([keyOf('five'), keyOf('typing'), 'awaitingImport']));
  device.store.set('astromatika.kept.' + account.user.id, JSON.stringify({ awaitingImport: '{"other":1}' }));
  device.store.set(own + 'awaitingImport', JSON.stringify({ [keyOf('rover')]: { slots: { 1: { seed: 1, at: 1 } } } }));
  device.jar.session = null;
  tab.save('five', { completed: { linear: [0] } });
  await clock.until(() => tab.sync === 'reauth', 10000);
  const copy = tab.accounts.expiredCopy();
  assert.deepEqual(copy, { id: account.user.id, name: 'noa', pending: true });
  tab.accounts.discardExpiredCopy(copy.id);
  await clock.pass(1000);
  assert.deepEqual(kept(visit), []);
  assert.deepEqual([tab.accounts.scope(), tab.sync, other.accounts.scope(), other.load('five')], ['guest', 'guest', 'guest', {}]);
  const next = device.open();
  await clock.pass(1000);
  assert.deepEqual([next.sync, next.access, kept(visit)], ['guest', 'locked', []], 'also on the next page');
});

test('an account that the service has just finished deleting is cleared from this device, with no word of a session', async () => {
  const visit = world({ typing: { completed: 1 } }), { clock, device, account } = visit;
  const own = 'astromatika.profile.' + account.user.id + '.';
  device.leaveUnsent(account, 'morse', {}, { completed: [0] }, null);
  device.store.set(own + 'kept', JSON.stringify([keyOf('morse'), 'awaitingImport']));
  device.store.set('astromatika.kept.' + account.user.id, JSON.stringify({ awaitingImport: '{"other":1}' }));
  device.store.set(own + 'awaitingImport', JSON.stringify({ [keyOf('rover')]: { slots: { 1: { seed: 1, at: 1 } } } }));
  // The service clears the cookie together with this answer.
  device.answer = request => {
    if (request.action !== 'session' || !device.jar.session) return null;
    device.jar.session = null;
    return [401, { error: 'account_deleted' }];
  };
  const tab = device.open(), other = device.open();
  await clock.pass(2000);
  assert.deepEqual(kept(visit), []);
  for (const page of [tab, other]) {
    assert.deepEqual([page.accounts.scope(), page.sync, page.access, page.load('morse')], ['guest', 'guest', 'locked', {}]);
    assert.ok(!statuses(page).includes('reauth'), statuses(page).join());
    assert.throws(() => page.accounts.expiredCopy());
  }
  const next = device.open();
  await clock.pass(2000);
  assert.deepEqual([next.sync, next.access, statuses(next).includes('reauth')], ['guest', 'locked', false]);

  // Any other answer of that kind still means that the session ended, and her work stays.
  const ended = world({ typing: { completed: 1 } });
  ended.device.leaveUnsent(ended.account, 'morse', {}, { completed: [0] }, null);
  ended.device.answer = request => request.action === 'session' ? [401, { error: 'not_authenticated' }] : null;
  const page = ended.device.open();
  await ended.clock.pass(2000);
  assert.deepEqual([page.sync, page.access], ['reauth', 'locked']);
  assert.deepEqual(ended.device.stored(ended.account, 'morse').local, { completed: [0] });
});

test('a large notebook that just went out does not hold up the saves of other games', async () => {
  const { clock, device, tab, saved } = await playing({ vocabulary: book(1000, 300), typing: { completed: 0 } });
  const type = draft => tab.save('vocabulary', { ...tab.load('vocabulary'), draft });
  type(1);
  await clock.until(() => saved('vocabulary').draft === 1);
  const [notebook] = device.uploads('vocabulary'), sent = clock.now;
  await clock.pass(200);
  type(2);
  tab.save('typing', { completed: 1 });
  const start = clock.now;
  await clock.until(() => saved('typing').completed === 1);
  assert.ok(clock.now - start < 2000, 'the typing room waited ' + (clock.now - start) + ' ms behind a notebook of ' + notebook.size + ' characters');
  // The notebook itself still rests in proportion to its size.
  await clock.until(() => saved('vocabulary').draft === 2, minute);
  assert.ok(device.uploads('vocabulary')[1].at - sent >= notebook.size / 20, 'the notebook went again after ' + (device.uploads('vocabulary')[1].at - sent) + ' ms');
  await clock.until(() => tab.sync === 'saved');
});
