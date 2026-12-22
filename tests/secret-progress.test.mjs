// How a discovery stays when several tabs of one browser add at the same
// moment. Each tab runs the module with its own view of the stored record. A
// change reaches the other tabs a little later, as in Chromium, and the lock
// manager is shared at once. Times are virtual milliseconds.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Clock } from './account-client-fixture.mjs';

const key = 'astromatika.secrets.v1';
const module = new Function('load', 'save', 'window', 'navigator', 'setTimeout',
  readFileSync(new URL('../secret-progress.js', import.meta.url), 'utf8')
    .replace(/^import .*$/m, '').replaceAll('export ', '').replaceAll('globalThis.navigator', 'navigator') +
  '\nreturn { rememberSecret, loadFound };');

class Browser {
  clock = new Clock();
  tabs = [];
  held = [];
  waiting = [];
  constructor(seed) { this.seed = seed * 7919 + 17; }
  random(n) { return (this.seed = (this.seed * 48271) % 2147483647) % n; }
  open(options) { return new Tab(this, options); }
  // The lock manager of the browser. A callback runs in a later task of its tab.
  request(tab, name, options, callback) {
    if (typeof options === 'function') [options, callback] = [{}, options];
    return new Promise((resolve, reject) => {
      this.waiting.push({ tab, name, mode: options.mode || 'exclusive', callback, resolve, reject });
      this.grant();
    });
  }
  grant() {
    for (const entry of [...this.waiting]) {
      const taken = this.held.filter(lock => lock.name === entry.name);
      const behind = this.waiting.slice(0, this.waiting.indexOf(entry)).some(other => other.name === entry.name);
      if (behind || (entry.mode === 'shared' ? taken.some(lock => lock.mode !== 'shared') : taken.length)) continue;
      this.waiting.splice(this.waiting.indexOf(entry), 1);
      this.held.push(entry);
      this.clock.set(async () => {
        try { entry.resolve(await entry.callback({ name: entry.name, mode: entry.mode })); }
        catch (error) { entry.reject(error); }
        this.held.splice(this.held.indexOf(entry), 1);
        this.grant();
      }, this.random(3));
    }
  }
  query() {
    return new Promise(resolve => this.clock.set(() => resolve({
      held: this.held.map(({ name, mode, tab }) => ({ name, mode, clientId: tab.id })),
    }), this.random(3)));
  }
  // A write reaches the browser a moment after the tab made it. The writes of
  // one tab arrive in their order, and each tab hears of all writes in the
  // order in which the browser took them.
  write(tab, name, value) {
    const write = { tab, name, value };
    tab.unconfirmed.set(name, write);
    tab.outbox = Math.max(tab.outbox, this.clock.now + this.random(6));
    this.clock.set(() => {
      for (const other of this.tabs) {
        other.inbox = Math.max(other.inbox, this.clock.now + other.lag());
        this.clock.set(() => other.hear(write), other.inbox - this.clock.now);
      }
    }, tab.outbox - this.clock.now);
  }
}

class Tab {
  view = new Map();
  unconfirmed = new Map();
  inbox = 0;
  outbox = 0;
  window = new EventTarget();
  constructor(browser, { earlier = false, slow = 30 } = {}) {
    this.browser = browser;
    this.id = 'tab-' + browser.tabs.push(this);
    this.lag = () => 1 + browser.random(slow);
    const load = name => JSON.parse(this.read(name) ?? '{}'), save = (name, data) => browser.write(this, name, JSON.stringify(data));
    const locks = { request: (...request) => browser.request(this, ...request), query: () => browser.query() };
    const current = module(load, save, this.window, { locks }, (fn, ms) => browser.clock.set(fn, ms));
    this.found = () => [...current.loadFound()];
    // What a tab that was opened before this change does.
    this.remember = !earlier ? current.rememberSecret : id => locks.request(key + ':guest', () => {
      const record = load(key), found = record.found || [];
      if (found.includes(id)) return false;
      save(key, { ...record, found: [...found, id].sort() });
      return true;
    });
  }
  read(name) { return (this.unconfirmed.get(name) ?? this.view.get(name))?.value; }
  hear(write) {
    const shown = this.read(write.name);
    this.view.set(write.name, write);
    if (this.unconfirmed.get(write.name) === write) this.unconfirmed.delete(write.name);
    if (write.tab !== this && this.read(write.name) !== shown)
      this.window.dispatchEvent(Object.assign(new Event('storage'), { key: write.name, newValue: write.value }));
  }
}

test('tabs that find different things at the same moment keep them all', async () => {
  for (let round = 1; round <= 300; round++) {
    const browser = new Browser(round), tabs = [browser.open(), browser.open(), ...(round % 3 ? [] : [browser.open()])];
    const wanted = [], greeted = [];
    for (let burst = 0; burst < 3; burst++) {
      for (const tab of tabs) {
        const id = 'clue-' + wanted.length;
        wanted.push(id);
        browser.clock.set(() => tab.remember(id).then(fresh => greeted.push([id, fresh])), browser.random(4));
      }
      await browser.clock.pass([0, 15, 400][browser.random(3)]);
    }
    await browser.clock.pass(10000);
    for (const tab of tabs) assert.deepEqual(tab.found(), wanted.sort(), 'round ' + round + ', ' + tab.id);
    assert.deepEqual(greeted.sort(), wanted.map(id => [id, true]), 'round ' + round);
  }
});

test('one clue that two tabs find at the same moment is greeted once', async () => {
  for (let round = 1; round <= 300; round++) {
    const browser = new Browser(round), tabs = [browser.open(), browser.open()];
    const greeted = [];
    for (const tab of tabs) browser.clock.set(() => tab.remember('shared').then(fresh => greeted.push(fresh)), browser.random(3));
    await browser.clock.pass(10000);
    assert.deepEqual(greeted.sort(), [false, true], 'round ' + round);
    const [again] = await Promise.all([Promise.all(tabs.map(tab => tab.remember('shared'))), browser.clock.pass(100)]);
    assert.deepEqual(again, [false, false], 'a replay is not greeted');
  }
});

test('a discovery that a tab from before this release writes over is added again', async () => {
  for (let round = 1; round <= 100; round++) {
    const browser = new Browser(round), tab = browser.open(), old = browser.open({ earlier: true });
    tab.remember('map-clue');
    // The older tab takes the lock next, reads the record as it was and writes it back with its own clue.
    old.remember('math-clue');
    await browser.clock.pass(10000);
    for (const page of [tab, old]) assert.ok(page.found().includes('map-clue'), 'round ' + round);
  }
});

test('what was added to one profile is not written into the next one', async () => {
  const browser = new Browser(1), tab = browser.open(), other = browser.open();
  await Promise.all([tab.remember('map-clue'), browser.clock.pass(100)]);
  // She signs out, and the page shows the record of the guest.
  tab.window.dispatchEvent(new Event('academy-account-changing'));
  browser.write(other, key, '{}');
  await browser.clock.pass(10000);
  assert.deepEqual([tab.found(), other.found()], [[], []]);
  await Promise.all([other.remember('math-clue'), browser.clock.pass(100)]);
  await browser.clock.pass(10000);
  assert.deepEqual(tab.found(), ['math-clue']);
});
