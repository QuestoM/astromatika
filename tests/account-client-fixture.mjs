// Runs accounts.js in Node against a small in-memory account server. Time is
// virtual, so a slow line or an hour of waiting costs a test nothing.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as merger from '../progress-merge.js';
import * as snapshots from '../progress-snapshot.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const client = read('accounts.js').replaceAll('import(', 'importModule(');
const vendor = { exports: {} };
new Function('module', 'exports', read('assets/vendor/fflate/fflate-0.8.2.min.js'))(vendor, vendor.exports);
export const fflate = vendor.exports;

export const keyOf = domain => 'astromatika.' + domain + '.v1';
const endpoint = '/api/academy/';
const turn = () => new Promise(resolve => setImmediate(resolve));
const never = () => new Promise(() => {});

export class Clock {
  now = 0;
  #serial = 0;
  #timers = new Map();
  set(fn, ms = 0, every = 0) {
    this.#timers.set(++this.#serial, { at: this.now + ms, fn, every });
    return this.#serial;
  }
  clear(id) { this.#timers.delete(id); }
  wait(ms) { return new Promise(resolve => this.set(resolve, ms)); }
  get pending() { return this.#timers.size; }
  // Runs everything that falls due, one timer at a time, as a browser would.
  async pass(ms) {
    const end = this.now + ms;
    for (;;) {
      await turn();
      const due = [...this.#timers].filter(([, timer]) => timer.at <= end)
        .sort(([a, x], [b, y]) => x.at - y.at || a - b)[0];
      if (!due) break;
      const [id, timer] = due;
      this.now = Math.max(this.now, timer.at);
      if (timer.every) timer.at += timer.every; else this.#timers.delete(id);
      timer.fn();
    }
    this.now = end;
    await turn();
  }
  async until(condition, limit = 600000) {
    const end = this.now + limit;
    while (!condition()) {
      if (this.now >= end) throw new Error('Nothing happened within ' + limit + ' ms.');
      await this.pass(10);
    }
    return this.now;
  }
}

// The same revision rules as the account service. Passwords are not checked.
export class Server {
  accounts = new Map();
  register(name, records = {}) {
    const account = { user: { id: 'account-' + name.padEnd(12, '0'), name }, records: new Map() };
    for (const [domain, value] of Object.entries(records)) account.records.set(domain, { rev: 1, value });
    this.accounts.set(name, account);
    return account;
  }
  refuse = {};
  reply(jar, method, action, headers, body) {
    const session = jar.session;
    if (action === 'session') return [200, { user: session?.user || null }];
    if (action === 'login') {
      if (!this.accounts.has(body.username)) return [401, { error: 'invalid_credentials' }];
      jar.session = this.accounts.get(body.username);
      return [200, { user: jar.session.user }];
    }
    if (!session) return [401, { error: 'not_authenticated' }];
    if (headers['X-Academy-User'] !== session.user.id) return [409, { error: 'scope_changed' }];
    if (action === 'logout') { jar.session = null; return [200, { ok: true, user: null }]; }
    if (action === 'account') {
      this.accounts.delete(session.user.name);
      jar.session = null;
      return [200, { ok: true, user: null }];
    }
    const { records } = session;
    if (action === 'progress') {
      const known = JSON.parse(headers['X-Academy-Versions'] || '{}');
      return [200, { records: Object.fromEntries([...records].filter(([domain, record]) => known[domain] !== record.rev)) }];
    }
    const domain = action.slice('progress/'.length), stored = records.get(domain);
    if (this.refuse[domain]) return [this.refuse[domain], { error: 'refused' }];
    if ((stored?.rev ?? null) !== body.base) return [409, { error: 'conflict', record: stored ?? { rev: null, value: {} } }];
    const record = { rev: (stored?.rev || 0) + 1, value: body.value };
    records.set(domain, record);
    return [200, record];
  }
}

// One browser profile: its storage, its session cookie and its open tabs.
export class Device {
  store = new Map();
  jar = { session: null };
  tabs = new Set();
  requests = [];
  online = true;
  latency = 100;
  uplink = Infinity;   // characters per millisecond
  downlink = Infinity;
  quota = Infinity;
  constructor(server, clock) { this.server = server; this.clock = clock; }

  signIn(account) {
    this.jar.session = account;
    this.store.set('astromatika.account.identity.v1', JSON.stringify(account.user));
  }
  // Puts work on the device that the account has not received yet.
  leaveUnsent(account, domain, base, local, rev) {
    this.store.set('astromatika.profile.' + account.user.id + '.' + keyOf(domain), JSON.stringify({ base, local, rev, dirty: true }));
  }
  stored(account, domain) {
    return JSON.parse(this.store.get('astromatika.profile.' + account.user.id + '.' + keyOf(domain)) ?? 'null');
  }
  uploads(domain) {
    return this.requests.filter(r => r.method === 'PUT' && (!domain || r.action === 'progress/' + domain));
  }

  async fetch(url, { method = 'GET', headers = {}, body, signal, keepalive = false } = {}) {
    const action = url.slice(endpoint.length);
    const request = { at: this.clock.now, method, action, keepalive, size: body?.length || 0, done: false };
    this.requests.push(request);
    const step = ms => new Promise((resolve, reject) => {
      const stop = () => { this.clock.clear(timer); reject(signal.reason); };
      const timer = this.clock.set(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
      if (signal?.aborted) stop();
      else signal?.addEventListener('abort', stop, { once: true });
    });
    await step(this.latency / 2 + request.size / this.uplink);
    await this.beforeReply?.(request, step);
    if (!this.online) throw new TypeError('Failed to fetch');
    const [status, data] = this.answer?.(request) ?? this.server.reply(this.jar, method, action, headers, body && JSON.parse(body));
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    await step(this.latency / 2);
    const bytes = new TextEncoder().encode(text), part = 16384;
    let sent = 0;
    return { ok: status < 400, status, body: { getReader: () => ({ read: async () => {
      const value = bytes.slice(sent, sent += part);
      await step(value.length / this.downlink);
      if (value.length) return { done: false, value };
      request.done = true;
      return { done: true };
    } }) } };
  }

  open(options) { return new Tab(this, options); }
}

export class Tab {
  events = [];
  constructor(device, { ready = true, gated = true, modules = {}, signals = true, compression = true } = {}) {
    const { clock } = device;
    this.device = device;
    device.tabs.add(this);
    const window = this.window = new EventTarget(), document = this.document = new EventTarget();
    Object.assign(window, { __astroLocalAccounts: true, fflate: compression ? fflate : undefined });
    Object.assign(document, { readyState: ready ? 'complete' : 'loading', visibilityState: 'visible', hidden: false,
      querySelector: () => null, documentElement: { dataset: {}, hasAttribute: () => gated } });
    const available = this.modules = { './progress-merge.js': merger, './progress-snapshot.js': snapshots, ...modules };
    const globals = {
      window, document,
      location: Object.assign(new URL('http://localhost/'), { replace() {}, assign() {} }),
      history: { replaceState() {} },
      navigator: { get onLine() { return device.online; } },
      performance: { now: () => clock.now, getEntriesByType: () => [] },
      localStorage: this.#storage(device.store, true),
      sessionStorage: this.#storage(new Map(), false),
      crypto: { subtle: { digest: async (_, bytes) => createHash('sha256').update(bytes).digest() } },
      // A frozen page hears no answers and runs no timers. A request that
      // outlives the page still reaches the service.
      fetch: (url, options) => this.frozen && !options?.keepalive ? never() :
        device.fetch(url, options).then(answer => this.frozen ? never() : answer, error => this.frozen ? never() : Promise.reject(error)),
      setTimeout: (fn, ms) => clock.set(() => this.frozen || fn(), ms),
      clearTimeout: id => clock.clear(id),
      setInterval: (fn, ms) => clock.set(() => this.frozen || fn(), ms, ms),
      requestAnimationFrame: fn => clock.set(() => this.frozen || fn(), 16),
      AbortSignal: signals ? { timeout: ms => {
        const request = new AbortController();
        clock.set(() => request.abort(new DOMException('timed out', 'TimeoutError')), ms);
        return request.signal;
      } } : {},
      importModule: async name => {
        const module = available[name];
        if (!module) throw new TypeError('Failed to fetch dynamically imported module: ' + name);
        return module;
      },
    };
    for (const name of ['academy-progress-updated', 'academy-account-status', 'academy-access-changed'])
      window.addEventListener(name, event => this.events.push([clock.now, name, event.detail]));
    new Function(...Object.keys(globals), client)(...Object.values(globals));
    this.accounts = window.AstroAccounts;
  }
  #storage(store, shared) {
    const { device } = this;
    const change = (key, newValue) => {
      const oldValue = store.get(key) ?? null;
      if (newValue === null) store.delete(key);
      else {
        const used = [...store].reduce((sum, [name, value]) => sum + (name === key ? 0 : name.length + value.length), 0);
        if (shared && used + key.length + newValue.length > device.quota) throw new DOMException('full', 'QuotaExceededError');
        store.set(key, newValue);
      }
      if (shared && oldValue !== newValue) for (const tab of device.tabs) if (tab !== this)
        device.clock.set(() => tab.window.dispatchEvent(Object.assign(new Event('storage'), { key, oldValue, newValue })));
    };
    return {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => change(key, String(value)),
      removeItem: key => change(key, null),
    };
  }
  get playing() { return this.accounts.readyToPlay(); }
  get sync() { return this.accounts.status().sync; }
  get access() { return this.document.documentElement.dataset.academyAccess; }
  // The documents the page was told to read again, in order.
  get news() { return this.events.filter(([, name]) => name === 'academy-progress-updated').flatMap(([, , { keys }]) => keys); }
  load(domain) { return this.accounts.load(keyOf(domain)); }
  save(domain, value) { this.accounts.save(keyOf(domain), value); }
  ready() {
    this.document.readyState = 'complete';
    this.document.dispatchEvent(new Event('DOMContentLoaded'));
  }
  // The browser tells the document, and the event travels on to the window.
  show(visible) {
    Object.assign(this.document, { visibilityState: visible ? 'visible' : 'hidden', hidden: !visible });
    for (const target of [this.document, this.window]) target.dispatchEvent(new Event('visibilitychange'));
  }
  // The browser stops running the page, as a phone does with an app in the background.
  freeze() { this.frozen = true; }
  // Leaves for another page. Its timers stop, and what it stored stays behind.
  close() {
    this.window.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }));
    this.device.tabs.delete(this);
  }
}
