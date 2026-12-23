// Synchronous, scope-aware saves for all game engines. Authentication is available on the first-party
// account host, which keeps its session in an HttpOnly cookie. No credential is stored by the games.
(() => {
  'use strict';
  const CLOUD = 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
  const onPages =
    location.origin === 'https://questom.github.io' &&
    location.pathname.startsWith('/astromatika/');
  const onCloud =
    location.origin === CLOUD ||
    (['localhost', '127.0.0.1'].includes(location.hostname) &&
      window.__astroLocalAccounts === true);
  const domains = ['progress', 'morse', 'typing', 'research', 'physics', 'astronomy', 'vocabulary', 'station', 'secrets', 'knowledge', 'five', 'times', 'comics', 'dialogue', 'mind', 'body', 'market', 'rover'];
  const gated = document.documentElement.hasAttribute('data-academy-entry');
  let verifiedId = null;
  let checkingSession = onCloud;
  const keyFor = (d) => 'astromatika.' + d + '.v1',
    keys = domains.map(keyFor),
    allowed = new Set(keys);
  const identityKey = 'astromatika.account.identity.v1';
  const accountHostPreference = 'astromatika.account.use-cloud.v1';
  const manualLogin = 'astromatika.account.explicit-login.v1';
  // What the browser has no room for, or cannot read back, stays in memory.
  // The other documents go on saving to the device.
  const fallback = new Map();
  const unreadable = new Set();
  // WebKit charges UTF-16 storage against its quota. A full vocabulary
  // notebook can coexist with a signed-in copy and an offline import queue.
  const compressed = '~deflate1:';
  const packFrom = 180000; // characters
  function base64(bytes) {
    let binary = '';
    for (let start = 0; start < bytes.length; start += 8192)
      binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
    return btoa(binary);
  }
  function pack(text) {
    if (text.length <= packFrom || !window.fflate) return text;
    return compressed + base64(window.fflate.deflateSync(new TextEncoder().encode(text), { level: 1 }));
  }
  function unpack(text) {
    const bytes = Uint8Array.from(atob(text.slice(compressed.length)), (ch) => ch.charCodeAt(0));
    return new TextDecoder().decode(window.fflate.inflateSync(bytes));
  }
  const durable = () => !fallback.size;
  function keepInMemory(k, text) {
    const first = durable();
    fallback.set(k, text);
    if (first) window.dispatchEvent(new Event('stationstorageerror'));
  }
  function stored(k) {
    if (fallback.has(k)) return fallback.get(k);
    try {
      return localStorage.getItem(k);
    } catch {
      keepInMemory(k, null);
      return null;
    }
  }
  function store(k, text) {
    if (!unreadable.has(k))
      try {
        localStorage.setItem(k, text);
        fallback.delete(k);
        return;
      } catch {}
    keepInMemory(k, text);
  }
  function decode(k, text) {
    if (text?.startsWith(compressed))
      try {
        text = unpack(text);
      } catch {
        // The compression script did not arrive. The stored copy may hold
        // unsent work, so it waits untouched for the next visit.
        unreadable.add(k);
        keepInMemory(k, null);
        return null;
      }
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
  const read = (k, def = null) => decode(k, stored(k)) ?? def;
  function write(k, value) {
    const text = JSON.stringify(value);
    const vocabulary = k === vocabKey || (k.endsWith('.awaitingImport') && value?.[vocabKey]);
    store(k, vocabulary ? pack(text) : text);
  }
  function remove(k) {
    fallback.delete(k);
    unreadable.delete(k);
    opened.delete(k);
    try {
      localStorage.removeItem(k);
    } catch {}
  }
  const safeUser = (value) =>
    value &&
    typeof value.id === 'string' &&
    /^[a-zA-Z0-9-]{12,70}$/.test(value.id) &&
    typeof value.name === 'string'
      ? { id: value.id, name: value.name }
      : null;
  let user = onCloud ? safeUser(read(identityKey)) : null,
    state = user ? 'checking' : 'guest',
    lastSync = 0;
  let timer = 0,
    timerAt = 0, // on the clock of performance.now(), like the other times here
    inflight = null,
    landing = null, // Settles when the pass under way has opened the games, or has ended.
    quietUntil = 0, // The line did not answer. Nothing is tried before this time.
    streak = 0,
    stale = true, // The account may hold changes that this page has not asked for.
    whole = false, // The next request for changes asks about every document.
    wholeAt = -Infinity,
    looked = false, // This page has checked that the account still holds the small documents.
    importTries = 0,
    authBusy = false,
    scopeEpoch = 0,
    leavingPage = false,
    pageHidden = false;
  // The stored text of each document that the service would not take. It waits
  // for a change, for the next page or for her request, instead of going out
  // again with every save of another game.
  const refused = new Map();
  // A document that just went out rests in proportion to its size, so that a
  // notebook that changes with every letter takes about 20 KB a second each
  // way. One that was not taken waits longer after each try. Every document
  // keeps its own time, and the others go on at their usual pace.
  const paced = new Map(); // key → time
  const failed = new Map(); // key → { tries, until }
  // Documents whose copy in the account could not be merged with the one here.
  // The next try has to ask for that copy again.
  const unmerged = new Set();
  // Requests that outlive the page, by document. A browser lets about 64 KB of
  // them be on their way at a time.
  const leaving = new Map(); // key → { doc, size, done }
  const tooLarge = new Map(); // key → stored text that does not fit in such a request
  function forgetWaits() {
    for (const list of [refused, paced, failed, unmerged, tooLarge]) list.clear();
  }
  const scope = () => user?.id || 'guest';
  const currentScope = (id, epoch) => !leavingPage && epoch === scopeEpoch && id === scope();
  const prefix = (id, k) => 'astromatika.profile.' + id + '.' + k;
  // What stays on the device after a sign-out has a second copy here. A tab
  // that was opened before a release may clear the account's own records when
  // it hears of the sign-out, and it does not know this name.
  const spare = (id) => 'astromatika.kept.' + id;
  // Until this page has the account's records, a new game checkpoint must not
  // race the account's existing mission.
  let restoring = user?.id || null;
  const empty = () => ({ base: {}, local: {}, rev: null, dirty: false });
  const vocabKey = keyFor('vocabulary');
  const vocabMaps = new Set(['words', 'lists', 'parked', 'finished']);
  // Envelopes as this page last read or wrote them, next to their stored text.
  // Nobody edits these objects: games get copies, and a save writes a new one.
  const opened = new Map();
  // Documents that another tab changed. This page may read the new text before
  // the storage event arrives.
  const outside = new Set();
  function envelope(id, k) {
    const key = prefix(id, k),
      text = stored(key),
      known = opened.get(key);
    if (known?.text === text) return known.doc;
    const doc = unfold(k, decode(key, text) || empty());
    opened.set(key, { text, doc });
    if (known && !same(known.doc.local, doc.local)) outside.add(k);
    return doc;
  }
  function unfold(k, doc) {
    // An old tab could cache only its calendar and first few choices under
    // the full book's revision. Fetch the canonical record once on upgrade.
    if (k === keyFor('comics') && doc.base?.days) return { ...doc, rev: null };
    if (k !== vocabKey || Object.hasOwn(doc, 'local')) return doc;
    const local = { ...doc.base };
    for (const field of doc.removedFields || []) delete local[field];
    for (const [field, patch] of Object.entries(doc.changes || {})) {
      if (vocabMaps.has(field) && patch && typeof patch === 'object') {
        local[field] = { ...local[field] };
        for (const [key, value] of Object.entries(patch)) {
          if (value === null) delete local[field][key];
          else local[field][key] = value;
        }
      } else local[field] = patch;
    }
    return { ...doc, local };
  }
  // An answer changes a few words of a notebook that can hold thousands. The
  // acknowledged part is encoded once, and the pending part goes in front.
  const encodedBases = new WeakMap();
  function notebookText(base, pending) {
    const head = pending.slice(0, -1) + ',"base":';
    let tail = encodedBases.get(base);
    if (!tail) encodedBases.set(base, (tail = pack(JSON.stringify(base) + '}')));
    if (!tail.startsWith(compressed)) return pack(head + tail);
    // A deflate stream may begin with a block of plain bytes. Spaces fill the
    // block up to a multiple of three, which lets the two base64 texts join.
    const bytes = new TextEncoder().encode(head),
      gap = (4 - (bytes.length % 3)) % 3,
      size = gap + bytes.length;
    if (size > 65535) return pack(head + JSON.stringify(base) + '}');
    const block = new Uint8Array(5 + size).fill(32);
    block.set([0, size & 255, size >> 8, ~size & 255, (~size >> 8) & 255]);
    block.set(bytes, 5 + gap);
    return compressed + base64(block) + tail.slice(compressed.length);
  }
  function writeEnvelope(id, k, doc) {
    const key = prefix(id, k);
    if (k !== vocabKey) {
      const text = JSON.stringify(doc);
      store(key, text);
      opened.set(key, { text, doc: JSON.parse(text) });
      return;
    }
    // A full library has thousands of review records. Keep the acknowledged
    // snapshot once, plus only the pending changes, within localStorage quota.
    const changes = {};
    if (doc.dirty) {
      for (const [field, value] of Object.entries(doc.local)) {
        const base = doc.base[field];
        if (vocabMaps.has(field) && value) {
          const patch = {};
          for (const key of new Set([...Object.keys(base || {}), ...Object.keys(value)]))
            if (!same(base?.[key], value[key])) patch[key] = value[key] ?? null;
          if (Object.keys(patch).length || base === undefined) changes[field] = patch;
        } else if (!same(base, value)) changes[field] = value;
      }
    }
    const removedFields = doc.dirty
      ? Object.keys(doc.base).filter((field) => !Object.hasOwn(doc.local, field))
      : [];
    const pending = JSON.stringify({
      rev: doc.rev,
      dirty: doc.dirty,
      changes,
      ...(removedFields.length ? { removedFields } : {}),
    });
    const text = notebookText(doc.base, pending);
    store(key, text);
    opened.set(key, { text, doc: unfold(k, { base: doc.base, ...JSON.parse(pending) }) });
  }
  const json = (value) =>
    value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  // Two devices can list the same fields in a different order.
  function same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
      return false;
    let extra = 0;
    for (const key in a)
      if (a[key] !== undefined) {
        if (!same(a[key], b[key])) return false;
        extra++;
      }
    for (const key in b) if (b[key] !== undefined) extra--;
    return !extra;
  }
  function copy(value) {
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(copy);
    const result = {};
    for (const key in value) result[key] = copy(value[key]);
    return result;
  }
  const canPlay = () => onCloud && !!verifiedId && verifiedId === user?.id && !restoring && state !== 'reauth';
  const readyToPlay = () => canPlay() && !document.querySelector('.aa-dialog[data-entry-required][open]');
  function accessChanged() {
    if (!gated) return;
    const authenticated = !!verifiedId && verifiedId === user?.id;
    let access = 'locked';
    if (readyToPlay()) access = 'open';
    else if (checkingSession || authenticated) access = 'checking';
    if (document.documentElement.dataset.academyAccess === access) return;
    document.documentElement.dataset.academyAccess = access;
    window.dispatchEvent(new CustomEvent('academy-access-changed', { detail: { access } }));
  }
  function status() {
    return {
      user: user && { ...user },
      scope: scope(),
      sync: state,
      at: lastSync,
      cloud: onCloud,
      restoring: restoring !== null,
      canPlay: canPlay(),
      durable: durable(),
    };
  }
  // A confirmed expiry remains actionable even after reloading without a network.
  if (user && read(prefix(user.id, 'expired'), false)) state = 'reauth';
  function announce(next) {
    if (next === 'reauth') verifiedId = null;
    if (next === 'reauth' && user) write(prefix(user.id, 'expired'), true);
    if (state === next) { accessChanged(); return; }
    state = next;
    accessChanged();
    window.dispatchEvent(new CustomEvent('academy-account-status', { detail: status() }));
  }
  function changed(list) {
    for (const k of list) outside.delete(k);
    if (list.length)
      window.dispatchEvent(
        new CustomEvent('academy-progress-updated', {
          detail: { keys: [...new Set(list)], scope: scope() },
        }),
      );
  }
  function identity(next) {
    if (scope() === (next?.id || 'guest')) return;
    scopeEpoch++;
    // A pass of the former account must not hold up the next one.
    progressRequest?.abort();
    inflight = landing = null;
    outside.clear();
    // What this page remembers about the former account's documents goes with it.
    forgetWaits();
    leaving.clear();
    importTries = 0;
    whole = looked = false;
    window.dispatchEvent(
      new CustomEvent('academy-account-changing', {
        detail: { from: scope(), to: next?.id || 'guest' },
      }),
    );
    if (next) bringBack(next.id);
    user = next;
    if (!next) verifiedId = null;
    lastSync = 0;
    restoring = next?.id || null;
    if (next) write(identityKey, next);
    else remove(identityKey);
    accessChanged();
    window.dispatchEvent(new CustomEvent('academy-account-changed', { detail: status() }));
  }
  function load(k) {
    return user && allowed.has(k) ? copy(json(envelope(user.id, k).local)) : json(read(k, {}));
  }
  function save(k, value) {
    if (!user || !allowed.has(k)) {
      write(k, value);
      return;
    }
    const doc = envelope(user.id, k);
    if (same(doc.local, value)) return;
    writeEnvelope(user.id, k, { ...doc, local: value, dirty: !same(doc.base, value) });
    if (state !== 'reauth') announce('pending');
    if (authBusy) return;
    schedule(1250);
    // A page that is hidden or on its way out may not live to see that timer.
    if (document.hidden || pageHidden) soon();
  }
  // Sets the next try, or moves it up. A later time never replaces an earlier
  // one, so a document that has to wait does not hold up the others.
  function schedule(ms) {
    if (!onCloud || !user || authBusy || state === 'reauth') return;
    const at = Math.max(performance.now() + ms, quietUntil);
    if (timer && timerAt <= at) return;
    clearTimeout(timer);
    timerAt = at;
    timer = setTimeout(() => {
      timer = 0;
      if (leavingPage) return;
      // WebKit can run the timer after a navigation has hidden the document
      // but before pagehide, and rejects ordinary requests by then.
      if (document.hidden) verifiedId && carry(false);
      else (verifiedId ? sync() : verifySession()).catch(() => {});
    }, at - performance.now());
  }
  const wait = (tries) => Math.min(60000, 2000 * 2 ** Math.min(tries, 5));
  const backoff = () => wait(++streak);
  // The line or the service did not answer. Everything waits, a little longer
  // after each failure in a row, also the saves she makes meanwhile.
  function lineTrouble() {
    announce('offline');
    if (quietUntil <= performance.now()) quietUntil = performance.now() + backoff();
    clearTimeout(timer);
    timer = 0;
    schedule(0);
  }
  const due = (k) => {
    const now = performance.now();
    // The pause after a large document is for a page she is typing in.
    return !(failed.get(k)?.until > now) && (document.hidden || !(paced.get(k) > now));
  };
  function postpone(k) {
    const tries = (failed.get(k)?.tries || 0) + 1;
    failed.set(k, { tries, until: performance.now() + wait(tries) });
  }
  const endpoint = '/api/academy/';
  async function api(
    action,
    {
      method = 'GET',
      body,
      text = body === undefined ? undefined : JSON.stringify(body),
      expected,
      versions,
      keepalive = false,
      request = new AbortController(),
    } = {},
  ) {
    const headers = { Accept: 'application/json' };
    if (text !== undefined) headers['Content-Type'] = 'application/json';
    if (expected) headers['X-Academy-User'] = expected;
    if (versions) headers['X-Academy-Versions'] = JSON.stringify(versions);
    // A weak line gets time in proportion to what it sends, and an answer that
    // is still arriving is never cut off. Old iPhones have no
    // AbortSignal.timeout.
    let limit;
    function allow(ms) {
      clearTimeout(limit);
      limit = setTimeout(() => request.abort(), ms);
    }
    try {
      allow(18000 + (text?.length || 0) / 20);
      const res = await fetch(endpoint + action, {
        method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        body: text,
        signal: request.signal,
        ...(keepalive ? { keepalive } : {}),
      });
      let data = {};
      try {
        const reader = res.body.getReader(),
          decoder = new TextDecoder();
        let answer = '';
        for (let done = false; !done; ) {
          allow(18000);
          const part = await reader.read();
          done = part.done;
          answer += decoder.decode(part.value, { stream: !done });
        }
        data = JSON.parse(answer);
      } catch (error) {
        // Only a complete answer of the service can confirm a session or a
        // save. A navigation can interrupt it, and a network that asks for a
        // sign-in of its own answers with a page.
        if (res.ok) throw error;
      }
      if (!res.ok) {
        const error = new Error(data.error || 'unavailable');
        error.code = data.error;
        error.http = res.status;
        error.record = data.record;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(limit);
    }
  }
  let progressRequest;
  async function progressApi(action, options) {
    // A sync has only one outstanding GET or PUT. The keepalive writes made
    // while leaving the page are independent and retain their existing lifetime.
    const request = new AbortController();
    progressRequest = request;
    try {
      return await api(action, { ...options, request });
    } finally {
      if (progressRequest === request) progressRequest = null;
    }
  }
  let mergeModule;
  const merger = () =>
    (mergeModule ??= import('./progress-merge.js').catch((err) => {
      mergeModule = null;
      throw err;
    }));
  // Takes in records of the account. All of them change in one step, and the
  // game on screen hears about it before it can save again. Resolves to the
  // documents that could not be merged.
  async function acceptRemote(id, records, acknowledged) {
    const epoch = scopeEpoch;
    const differs = ([k, record]) => {
      const e = envelope(id, k);
      return (acknowledged ? !same(e.local, acknowledged) : e.dirty) && !same(e.local, json(record.value));
    };
    // A tab from before a release may no longer find the merge rules, so they
    // are loaded only for a real difference.
    const rules = records.some(differs) ? await merger().catch(() => null) : null;
    if (!currentScope(id, epoch)) return [];
    const modified = [],
      waiting = [];
    for (const [k, record] of records) {
      const e = envelope(id, k),
        remote = json(record.value);
      if (!(record.rev > 0) || (e.rev !== null && e.rev >= record.rev)) continue;
      let local = remote;
      try {
        if (differs([k, record])) local = rules.mergeProgressKey(k, acknowledged ?? e.base, e.local, remote);
      } catch {
        waiting.push(k);
        continue;
      }
      writeEnvelope(id, k, { base: remote, local, rev: record.rev, dirty: !same(local, remote) });
      if (!same(e.local, local)) modified.push(k);
    }
    changed(modified);
    return waiting;
  }
  const dirtyKeys = (id) => keys.filter((k) => envelope(id, k).dirty);
  function hasPending(id = scope()) {
    return id !== 'guest' && dirtyKeys(id).length > 0;
  }
  const isRefused = (id, k) => refused.get(k) === stored(prefix(id, k));
  // About how many characters a document takes on the line. Only a large one
  // is stored compressed.
  function weight(id, k) {
    const text = opened.get(prefix(id, k))?.text || '';
    return text.startsWith(compressed) ? 1e9 : text.length;
  }
  // Small documents come first, so that a large one holds up nothing else.
  const unsent = (id) =>
    dirtyKeys(id)
      .filter((k) => !isRefused(id, k))
      .sort((a, b) => weight(id, a) - weight(id, b));
  // A guest import that has not been merged yet, also one that this page
  // cannot unpack.
  const importWaits = (id) =>
    stored(prefix(id, 'awaitingImport')) !== null || unreadable.has(prefix(id, 'awaitingImport'));
  // What the status line says when nothing is on its way.
  function standing(id) {
    if (unsent(id).some((k) => !failed.has(k))) return 'pending';
    return hasPending(id) || importWaits(id) ? 'partial' : 'saved';
  }
  // Sets the next try for what still waits on this device: soon for a new
  // save, later for a document that rests or that was not taken.
  function plan(id) {
    const now = performance.now(),
      hidden = document.hidden;
    let next = Infinity;
    for (const k of unsent(id))
      if (!leaving.has(k))
        next = Math.min(
          next,
          Math.max(hidden ? 0 : 1200, (failed.get(k)?.until || 0) - now, hidden ? 0 : (paced.get(k) || 0) - now),
        );
    if (importTries && stored(prefix(id, 'awaitingImport')) !== null) next = Math.min(next, wait(importTries));
    if (whole) next = Math.min(next, Math.max(1200, wholeAt + 60000 - now));
    if (next < Infinity) schedule(next);
  }
  // The second copy of what stays on the device. A full device keeps the
  // records alone.
  function setAside(id, list) {
    if (!list.length) return;
    const texts = Object.fromEntries(list.map((k) => [k, stored(prefix(id, k))]));
    try {
      localStorage.setItem(spare(id), JSON.stringify({ ...read(spare(id)), ...texts }));
    } catch {}
  }
  // At her next sign-in the second copy fills in what was cleared. A record
  // that has nothing unsent gives way too: the account has all of it, and the
  // two are merged there. One that is still unsent goes first, and the copy
  // waits for the next page.
  function bringBack(id) {
    const left = read(spare(id));
    if (!left) return;
    for (const [k, text] of Object.entries(left)) {
      const here = stored(prefix(id, k));
      if (text && here !== text) {
        if (here !== null && !(allowed.has(k) && !envelope(id, k).dirty)) continue;
        store(prefix(id, k), text);
      }
      delete left[k];
    }
    if (Object.keys(left).length) store(spare(id), JSON.stringify(left));
    else remove(spare(id));
  }
  function forgetKept(id) {
    remove(prefix(id, 'kept'));
    remove(spare(id));
  }
  function clearProfile(id) {
    identity(null);
    const kept = read(prefix(id, 'kept'), []);
    for (const k of [...keys, 'awaitingImport', 'imports', 'expired', 'restoring'])
      if (!kept.includes(k)) remove(prefix(id, k));
    clearArrival();
    announce('guest');
  }
  function expiredCopy() {
    if (!user || state !== 'reauth') throw Error('scope_changed');
    window.dispatchEvent(new Event('academy-account-checkpoint'));
    const id = user.id;
    return {
      id,
      name: user.name,
      pending: hasPending(id) || importWaits(id) || keys.some((k) => unreadable.has(prefix(id, k))),
    };
  }
  function discardExpiredCopy(expectedId) {
    if (
      authBusy ||
      !expectedId ||
      user?.id !== expectedId ||
      safeUser(read(identityKey))?.id !== expectedId ||
      state !== 'reauth'
    )
      throw Error('scope_changed');
    // User explicitly chose to discard any unsent work. Keep this decision
    // across reloads even if a stale cookie is later visible again.
    authBusy = true;
    clearTimeout(timer);
    timer = 0;
    try {
      write(manualLogin, true);
      forgetKept(expectedId);
      clearProfile(expectedId);
    } finally {
      authBusy = false;
    }
  }
  // Deferred scripts have run by then. Until there is a page to show, the
  // entrance keeps its own screen.
  const ready = new Promise((resolve) => {
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', resolve, { once: true });
    else resolve();
  });
  // Asking about every document downloads them all. It is kept for an account
  // that was seen to have gone back to an older copy, and to once a minute.
  const wholeDue = () => whole && performance.now() - wholeAt > 60000;
  // The documents that cost little to download, about 20 KB between them.
  // The stored text holds each of them twice.
  function small(id) {
    const size = (d) => weight(id, keyFor(d));
    let left = 40000;
    return domains
      .filter((d) => Number.isInteger(envelope(id, keyFor(d)).rev))
      .sort((a, b) => size(a) - size(b))
      .filter((d) => (left -= size(d)) >= 0);
  }
  // Asks the account what changed and takes it in. Resolves to false when the
  // page has moved on meanwhile.
  //
  // An account that went back to an older copy (a restored backup) no longer
  // knows the revisions this device holds. The device then meets it like one
  // that never synchronised, and its copy is merged into the account's. This
  // goes for every document, also one she does not touch again and one that
  // the older copy does not have at all. The request for changes names a
  // document only when its revision differs, so a missing one shows only when
  // the device asks without naming its revision. Once on each page, behind
  // the open games, it asks so about the small documents, and about all of
  // them when one of them shows that the account went back.
  async function refresh(id, active) {
    for (;;) {
      const all = wholeDue(),
        look = !all && !looked && restoring !== id;
      const held = domains
        .map((d) => [d, envelope(id, keyFor(d)).rev])
        .filter(([, rev]) => Number.isInteger(rev));
      const unnamed = new Set(all ? held.map(([d]) => d) : look ? small(id) : []);
      const { records = {} } = await progressApi('progress', {
        expected: id,
        versions: Object.fromEntries(held.filter(([d]) => !unnamed.has(d))),
      });
      if (!active()) return false;
      stale = false;
      if (look) looked = true;
      if (all) {
        whole = false;
        wholeAt = performance.now();
      }
      let back = false;
      for (const [d, rev] of held) {
        const k = keyFor(d),
          doc = envelope(id, k),
          record = records[d];
        // Another tab has dealt with this document meanwhile.
        if (doc.rev !== rev) continue;
        if (
          record
            ? record.rev < rev || (all && record.rev === rev && !same(doc.base, json(record.value)))
            : unnamed.has(d)
        ) {
          writeEnvelope(id, k, { ...doc, base: {}, rev: null, dirty: !same(doc.local, {}) });
          back = true;
        }
      }
      const taken = domains.filter((d) => records[d]).map((d) => [keyFor(d), records[d]]);
      const waiting = await acceptRemote(id, taken);
      if (!active()) return false;
      for (const [k] of taken)
        if (waiting.includes(k)) {
          unmerged.add(k);
          postpone(k);
        } else if (unmerged.delete(k)) failed.delete(k);
      if (all || !back) return true;
      whole = true;
      if (!wholeDue()) return true;
    }
  }
  async function synchronize(id, land) {
    const epoch = scopeEpoch;
    const active = () => currentScope(id, epoch) && !authBusy;
    try {
      if (!active()) return;
      if ([...unmerged].some(due)) stale = true;
      const asks = stale || wholeDue();
      // A try that finds every document still resting leaves the status line alone.
      const work = asks || importWaits(id) || unsent(id).some((k) => due(k) && !leaving.has(k));
      if (work && (state !== 'saved' || hasPending(id))) announce('saving');
      // A save that meets a newer record gets that record back, so the saves
      // of one sitting do not each have to ask for changes first.
      if (asks && !(await refresh(id, active))) return;
      const guest = read(prefix(id, 'awaitingImport'));
      if (guest)
        try {
          await importGuest(id, guest);
          if (active()) remove(prefix(id, 'awaitingImport'));
          importTries = 0;
        } catch {
          importTries++;
        }
      await ready;
      if (!active()) return;
      // The games open here. Sending what waits on this device can take minutes
      // on a weak line, and she can play meanwhile.
      if (restoring === id) {
        restoring = null;
        accessChanged();
        window.dispatchEvent(new CustomEvent('academy-account-changed', { detail: status() }));
        // A tab can stay open through a release, which takes this file away.
        setTimeout(() => merger().catch(() => {}), 15000);
      }
      land();
      for (const k of unsent(id).filter(due)) {
        // A request that outlives the page is already carrying this one.
        if (leaving.has(k)) continue;
        if (!(await upload(id, k, active))) postpone(k);
        if (!active()) return;
      }
      streak = quietUntil = 0;
      if (!importTries && !unsent(id).some((k) => failed.has(k))) lastSync = Date.now();
      announce(standing(id));
      plan(id);
    } catch (e) {
      if (!active()) return;
      if (e.http === 401 || e.code === 'scope_changed') announce('reauth');
      else lineTrouble();
      throw e;
    }
  }
  // Sends one document. Resolves to false when it has to go out again later.
  async function upload(id, k, active, keepalive = false) {
    for (let i = 0; i < 4; i++) {
      const sent = envelope(id, k);
      if (!active() || !sent.dirty) return true;
      const onDevice = opened.get(prefix(id, k)).text,
        text = JSON.stringify({ base: sent.rev, value: sent.local });
      let ack;
      try {
        ack = await (keepalive ? api : progressApi)('progress/' + k.split('.')[1], {
          method: 'PUT',
          expected: id,
          text,
          keepalive,
        });
      } catch (e) {
        if (!active()) return true;
        if (e.http === 409 && e.record) {
          if ((await acceptRemote(id, [[k, e.record]])).length) return false;
          // The account went back to an older copy and does not know this
          // revision. Meet it like a device that never synchronised, and look
          // at the other documents too.
          if (active() && envelope(id, k) === sent) {
            writeEnvelope(id, k, { ...sent, base: {}, rev: null });
            whole = stale = true;
          }
          continue;
        }
        if (!e.http || e.http === 401 || e.code === 'scope_changed') throw e;
        // Only these two answers are about the document itself. Any other one
        // can come from a gateway or a deployment that is under way, so the
        // document goes out again later, and the others do not wait for it.
        if (e.http !== 400 && e.http !== 413) return false;
        refused.set(k, onDevice);
        return true;
      } finally {
        paced.set(k, performance.now() + text.length / 20);
      }
      if (!active()) return true;
      failed.delete(k);
      unmerged.delete(k);
      // Pending saves from the former daily reader receive the account's
      // full set of choices and bookmarks in place of the old calendar.
      if (k === keyFor('comics') && !sent.local.bookmarks && ack.value?.bookmarks)
        return !(await acceptRemote(id, [[k, ack]], sent.local)).length;
      const current = envelope(id, k);
      if (current.rev === null || current.rev <= ack.rev)
        writeEnvelope(id, k, {
          base: sent.local,
          local: current.local,
          rev: ack.rev,
          dirty: !same(sent.local, current.local),
        });
      return true;
    }
    return false;
  }
  function sync() {
    if (leavingPage || !user || user.id !== verifiedId || !onCloud || authBusy || state === 'reauth') return Promise.resolve();
    if (inflight) return inflight;
    let land;
    const landed = new Promise((resolve) => {
      land = resolve;
    });
    const pending = synchronize(user.id, land).finally(() => {
      if (inflight === pending) inflight = null;
    });
    inflight = pending;
    landing = Promise.race([landed, pending]);
    // Callers that only start a pass are not asked to handle its failure.
    landing.catch(() => {});
    pending.catch(() => {});
    return pending;
  }
  // Starts a pass unless one is under way. Resolves when it has read the
  // account and opened the games: what this device still has to send can take
  // minutes on a weak line, and goes on behind her.
  function arrive() {
    const pass = sync();
    return pass === inflight ? landing : pass;
  }
  const ableToSend = () =>
    onCloud && !!user && user.id === verifiedId && !authBusy && navigator.onLine && state !== 'reauth';
  const room = () => [...leaving.values()].reduce((left, { size }) => left - size, 55000);
  // While the page is hidden nobody knows how long it has. Every document that
  // waits goes out at once, in a request that outlives the page. When the page
  // does live to see the answer, what changed meanwhile follows. When she has
  // just put the phone away, a document that was resting goes as well.
  function carry(all) {
    if (leavingPage || !ableToSend()) return;
    const id = user.id,
      epoch = scopeEpoch;
    const active = () => currentScope(id, epoch) && !authBusy;
    let ordinary = false;
    for (const k of unsent(id)) {
      if (leaving.has(k) || !(all || due(k))) continue;
      const onDevice = opened.get(prefix(id, k)).text;
      let size = Infinity;
      if (!unmerged.has(k) && tooLarge.get(k) !== onDevice) {
        const doc = envelope(id, k);
        size = new Blob([JSON.stringify({ base: doc.rev, value: doc.local })]).size;
        if (size > 55000) tooLarge.set(k, onDevice);
      }
      // A large document, and one whose copy in the account has to be read
      // first, need a pass of the usual kind.
      if (size > 55000) ordinary = true;
      else if (size <= room()) {
        const mark = { doc: envelope(id, k), size };
        leaving.set(k, mark);
        mark.done = carried(id, k, active, mark);
      }
    }
    if (leaving.size) announce('saving');
    if (ordinary) sync().catch(() => {});
  }
  async function carried(id, k, active, mark) {
    let answered = true;
    try {
      if (!(await upload(id, k, active, true)) && active()) postpone(k);
    } catch (e) {
      answered = false;
      if (active()) {
        if (e.http === 401 || e.code === 'scope_changed') announce('reauth');
        else lineTrouble();
      }
    }
    if (leaving.get(k) === mark) leaving.delete(k);
    if (!answered || !active() || inflight) return;
    streak = quietUntil = 0;
    if (!leaving.size) announce(standing(id));
    plan(id);
  }
  let queued = false;
  // A game may save several documents, or one of them twice, while the page is
  // being hidden. What it wrote last goes out, once it is done.
  function soon() {
    if (queued) return;
    queued = true;
    Promise.resolve().then(() => {
      queued = false;
      if (pageHidden) lastChance();
      else if (document.hidden) carry(false);
    });
  }
  // A new session and her own request look at everything again, including what
  // was refused or has to wait.
  function startOver() {
    forgetWaits();
    stale = true;
    quietUntil = 0;
  }
  async function syncNow() {
    if (user && !verifiedId) {
      if (state === 'offline') announce('checking');
      return verifySession();
    }
    // The account is still being read. Her request is to get in, and the pass
    // under way does just that.
    if (restoring) {
      if (!inflight) startOver();
      return arrive();
    }
    await inflight?.catch(() => {});
    await Promise.all([...leaving.values()].map((mark) => mark.done));
    startOver();
    return sync();
  }
  const guestSnapshot = () =>
    Object.fromEntries(
      keys.filter(k => k !== keyFor('comics')).map((k) => [k, json(read(k, {}))]).filter(([, v]) => Object.keys(v).length),
    );
  function transferredGuest() {
    try {
      const raw = sessionStorage.getItem('astromatika.arrival.v1');
      if (raw !== null) return json(JSON.parse(raw.startsWith(compressed) ? unpack(raw) : raw));
    } catch {}
    return null;
  }
  const stagedGuest = () => transferredGuest() ?? guestSnapshot();
  const hasGameData = (g) =>
    Object.keys(g).some(
      (k) => allowed.has(k) && k !== keyFor('station') && k !== keyFor('comics') && Object.keys(json(g[k])).length > 0,
    );
  function clearArrival() {
    try {
      sessionStorage.removeItem('astromatika.arrival.v1');
    } catch {}
  }
  async function fingerprint(data) {
    const canonical = (x) =>
      x && typeof x === 'object'
        ? Array.isArray(x)
          ? x.map(canonical)
          : Object.fromEntries(
              Object.keys(x)
                .sort()
                .map((k) => [k, canonical(x[k])]),
            )
        : x;
    const bytes = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify(canonical(data))),
    );
    return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
  }
  async function importGuest(id, guest) {
    const epoch = scopeEpoch;
    if (!currentScope(id, epoch) || !hasGameData(guest)) return;
    const marker = prefix(id, 'imports'),
      hash = await fingerprint(guest);
    if (!currentScope(id, epoch)) return;
    if ((read(marker, []) || []).includes(hash)) return;
    const helpers = await merger();
    if (!currentScope(id, epoch)) return;
    const local = Object.fromEntries(keys.map((k) => [k, load(k)]));
    const merged = helpers.importGuestProgress(guest, local),
      touched = [];
    for (const k of keys)
      if (merged[k] && !same(local[k], merged[k])) {
        save(k, merged[k]);
        touched.push(k);
      }
    write(marker, [...(read(marker, []) || []).slice(-19), hash]);
    changed(touched);
  }
  async function authenticate(mode, name, password, attach) {
    if (!onCloud) throw Error('host');
    if (authBusy) throw Error('busy');
    if (inflight) await inflight.catch(() => {});
    scopeEpoch++;
    authBusy = true;
    clearTimeout(timer);
    timer = 0;
    try {
      // Checkpoint the currently active guest game before taking its import snapshot.
      window.dispatchEvent(new Event('academy-account-checkpoint'));
      const guest = scope() === 'guest' ? stagedGuest() : {};
      const reply = await api(mode, { method: 'POST', body: { username: name, password } });
      const next = safeUser(reply.user);
      if (!next) throw Error('invalid_session');
      verifiedId = next.id;
      startOver();
      checkingSession = false;
      // Store the optional import durably before reading remote progress. A lost connection cannot discard it.
      if (attach && hasGameData(guest)) write(prefix(next.id, 'awaitingImport'), guest);
      remove(manualLogin);
      remove(prefix(next.id, 'expired'));
      identity(next);
      announce('pending');
      clearArrival();
    } finally {
      authBusy = false;
    }
    // The account is active, and the queued import and writes are retried on
    // reconnection. The panel waits until the games are open, and on a weak
    // line lets her go on before that.
    await Promise.race([arrive().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 8000))]);
    return status();
  }
  // Resolves to whether there was progress to attach. Rejects when it could
  // not be merged now. It then waits on this device for another try.
  async function attachLocal() {
    if (!user) throw Error('scope_changed');
    if (authBusy) throw Error('busy');
    const id = user.id,
      data = stagedGuest();
    if (!hasGameData(data)) return false;
    write(prefix(id, 'awaitingImport'), data);
    await syncNow();
    if (scope() !== id) throw Error('scope_changed');
    if (importWaits(id)) throw Error('import_waiting');
    clearArrival();
    return true;
  }
  async function canImport() {
    if (!user || !hasGameData(stagedGuest())) return false;
    return !(read(prefix(user.id, 'imports'), []) || []).includes(await fingerprint(stagedGuest()));
  }
  async function leave(password, erase = false) {
    if (!user) return;
    window.dispatchEvent(new Event('academy-account-checkpoint'));
    const id = user.id;
    if (!erase && state === 'reauth') {
      throw Error('expired_copy');
    }
    if (!erase) {
      await syncNow();
      const notTaken = () => scope() === id && unsent(id).some((k) => failed.has(k));
      if (notTaken()) {
        // The service may have been busy for a moment. Everything gets one
        // more try before she leaves.
        await new Promise((resolve) => setTimeout(resolve, 2000));
        if (notTaken()) failed.clear();
      }
      // Flush any checkpoint written after that pass had read its game. She is
      // leaving, so a document that just went out does not rest first.
      paced.clear();
      if (scope() === id && unsent(id).length) await sync();
      if (scope() !== id) throw Error('scope_changed');
      // A document that the account does not take, or that cannot be merged
      // here, stays on this device like a refused one. Only a save that has
      // not had its turn yet asks her to wait a moment.
      if (unsent(id).some((k) => !failed.has(k))) throw Error('pending');
    }
    authBusy = true;
    try {
      await api(erase ? 'account' : 'logout', {
        method: erase ? 'DELETE' : 'POST',
        body: erase ? { password } : {},
        expected: id,
      });
      // What has not reached the account exists only here. It stays on the
      // device and goes out at her next sign-in.
      const kept = keys.filter((k) => envelope(id, k).dirty || unreadable.has(prefix(id, k)));
      if (importWaits(id)) kept.push('awaitingImport');
      if (erase) forgetKept(id);
      else {
        if (kept.length) write(prefix(id, 'kept'), kept);
        else remove(prefix(id, 'kept'));
        setAside(id, kept);
      }
      clearProfile(id);
    } finally {
      authBusy = false;
    }
  }
  function routeOnCloud() {
    const leaf = location.pathname.split('/').at(-1);
    const file = ['index.html', 'math.html', 'brand.html'].includes(leaf) ? leaf : '';
    const params = new URLSearchParams(location.search),
      w = params.get('world'),
      m = params.get('mode');
    const search =
      file === 'math.html' && /^[0-3]$/.test(w || '')
        ? '?world=' + w
        : file === 'math.html' && ['resume', 'daily', 'exam', 'badges', 'pilot'].includes(m)
          ? '?mode=' + m
          : '';
    return (
      '/' + file + search + (/^#[a-zA-Z0-9/_-]{1,160}$/.test(location.hash) ? location.hash : '')
    );
  }
  function accountDestination() {
    const destination = new URL(routeOnCloud(), CLOUD);
    destination.searchParams.set('account', '1');
    destination.searchParams.set('take', 'none');
    destination.searchParams.set('from', 'academy');
    return destination.href;
  }
  function handoff(attach) {
    if (onPages) write(accountHostPreference, true);
    if (!attach) {
      location.assign(accountDestination());
      return;
    }
    const target = routeOnCloud();
    window.dispatchEvent(new Event('academy-account-checkpoint'));
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = CLOUD + endpoint + 'handoff';
    for (const [name, value] of Object.entries({ target, save: JSON.stringify(guestSnapshot()) })) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      form.append(field);
    }
    document.body.append(form);
    form.submit();
  }
  // Sends what still may leave while the page closes. Nobody will read the
  // answers, so a save that is already on its way is not sent again.
  function lastChance() {
    if (!ableToSend()) return;
    const id = user.id;
    for (const k of unsent(id)) {
      const doc = envelope(id, k),
        earlier = leaving.get(k),
        onDevice = opened.get(prefix(id, k)).text;
      if (earlier?.doc === doc || tooLarge.get(k) === onDevice) continue;
      const body = JSON.stringify({ base: doc.rev, value: doc.local }),
        size = new Blob([body]).size;
      if (size > 55000) tooLarge.set(k, onDevice);
      if (size > room()) continue;
      leaving.set(k, { doc, size: size + (earlier?.size || 0) });
      fetch(endpoint + 'progress/' + k.split('.')[1], {
        method: 'PUT',
        keepalive: true,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'X-Academy-User': id },
        body,
      }).catch(() => {});
    }
  }
  async function open(options) {
    const ui = await import('./account-panel.js');
    await ui.openAccountPanel(options);
  }
  // Only the first-party account origin receives credentials.
  const service = {
    scope,
    status,
    canPlay,
    readyToPlay,
    // Expose a verified account snapshot only for supported progress keys.
    confirmedProgress: key => canPlay() && allowed.has(key) ? copy(json(envelope(user.id, key).base)) : null,
    load,
    save,
    available: durable,
    open,
    sync: syncNow,
    authenticate,
    leave,
    expiredCopy,
    discardExpiredCopy,
    handoff,
    attachLocal,
    canImport,
    requestedGuestTransfer: () => hasGameData(transferredGuest() || {}),
    hasGuest: () => hasGameData(onCloud ? stagedGuest() : guestSnapshot()),
    onCloud,
    onPages,
    cloudOrigin: CLOUD,
  };
  window.AstroAccounts = Object.freeze(service);
  window.addEventListener('storage', (e) => {
    if (!user && ['secrets','knowledge','five','times'].some(d=>e.key===keyFor(d))) changed([e.key]);
    if (!onCloud) return;
    if (e.key === identityKey) {
      const next = safeUser(read(identityKey));
      verifiedId = null;
      checkingSession = !!next;
      accessChanged();
      if (!next && user) {
        clearProfile(user.id);
        return;
      }
      identity(next);
      announce(next ? 'checking' : 'guest');
      if (next) verifySession().catch(() => {});
    } else if (user && e.key?.startsWith(prefix(user.id, ''))) {
      const k = e.key.slice(prefix(user.id, '').length);
      if (k === 'expired') {
        if (read(e.key, false)) announce('reauth');
        else if (state === 'reauth') {
          announce('checking');
          verifySession().catch(() => {});
        }
      } else if (allowed.has(k)) {
        // A server acknowledgement changes only envelope metadata. Interrupting
        // a live game here could discard input or pause another tab's exercise.
        envelope(user.id, k);
        if (outside.has(k)) changed([k]);
      }
    }
  });
  let verification;
  async function verifySession() {
    if (leavingPage || !onCloud || authBusy) return;
    if (!user && read(manualLogin, false)) {
      checkingSession = false;
      accessChanged();
      return;
    }
    const epoch = scopeEpoch;
    if (verification?.epoch === epoch) return verification.promise;
    const request = (async () => {
      try {
        const next = safeUser((await api('session')).user);
        if (scopeEpoch !== epoch || authBusy) return;
        checkingSession = false;
        if (next) {
          verifiedId = next.id;
          startOver();
          restoring = next.id;
          remove(prefix(next.id, 'expired'));
          identity(next);
          announce('checking');
          await arrive();
        } else {
          verifiedId = null;
          // Another tab has just cleared this device, after a sign-out or a
          // deletion. This one follows it, and says nothing of a session.
          if (user && !safeUser(read(identityKey))) clearProfile(user.id);
          else announce(user ? 'reauth' : 'guest');
        }
      } catch (err) {
        if (scopeEpoch !== epoch || authBusy) return;
        if (user && err.http === 401 && err.code === 'account_deleted') {
          // The service has just finished deleting this account. This device
          // is cleared as after a deletion from here, and the entrance asks
          // for a sign-in without saying that a session ended.
          checkingSession = false;
          forgetKept(user.id);
          clearProfile(user.id);
          return;
        }
        const ended = err.http === 401 || (user && read(prefix(user.id, 'expired'), false));
        if (user && !verifiedId && !ended) {
          // Nothing says that the session ended. The entrance waits for the
          // line instead of asking her to sign in.
          lineTrouble();
          return;
        }
        checkingSession = false;
        if (!verifiedId && user) announce('reauth');
        accessChanged();
      }
    })();
    verification = { epoch, promise: request };
    try { await request; }
    finally { if (verification?.promise === request) verification = null; }
  }
  function retry() {
    if (!onCloud || authBusy) return;
    quietUntil = 0;
    if (!verifiedId) verifySession().catch(() => {});
    else {
      stale = true;
      sync().catch(() => {});
    }
  }
  window.addEventListener('academy-panel-closed', accessChanged);
  window.addEventListener('beforeunload', () => {
    if (!onCloud || leavingPage) return;
    // While a replacement document loads, WebKit still runs this document's
    // timers but already rejects new foreground requests. Dirty envelopes
    // remain available to pagehide and to the next authenticated document.
    leavingPage = true;
    progressRequest?.abort();
    requestAnimationFrame(() => {
      // A canceled navigation (including a download) lets this document paint
      // again. A document that actually left must reverify on pageshow instead.
      if (pageHidden || !leavingPage) return;
      leavingPage = false;
      retry();
    });
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted || !onCloud) return;
    pageHidden = false;
    leavingPage = false;
    // Nothing was heard of the requests that left with the former page.
    leaving.clear();
    verifiedId = null;
    checkingSession = true;
    accessChanged();
    verifySession().catch(() => {});
  });
  window.addEventListener('online', retry);
  window.addEventListener('pagehide', () => {
    // WebKit can resume a pending GET while unloading. Its continuation must
    // leave dirty records to the keepalive flush and the next verified page.
    pageHidden = true;
    leavingPage = true;
    scopeEpoch++;
    progressRequest?.abort();
    clearTimeout(timer);
    timer = 0;
    inflight = null;
    verification = null;
    lastChance();
  });
  window.addEventListener('offline', () => {
    // What was under way will not be answered. A new pass starts with the line.
    progressRequest?.abort();
    if (user && state !== 'reauth') announce('offline');
  });
  let unheard = false;
  function visibility() {
    unheard = false;
    if (document.visibilityState === 'visible') retry();
    else if (!pageHidden) carry(true);
  }
  // The games save their own state when the page is hidden, in listeners on
  // the document. The window hears the event after all of them, so what they
  // save leaves with everything else.
  window.addEventListener('visibilitychange', visibility);
  // An event that does not travel on to the window is handled a moment later.
  document.addEventListener('visibilitychange', () => {
    unheard = true;
    setTimeout(() => {
      if (unheard) visibility();
    }, 0);
  });
  if (onCloud) {
    setInterval(() => {
      if (document.visibilityState === 'visible') retry();
    }, 75000);
    const query = new URL(location.href),
      arrival = query.searchParams.get('account') === '1';
    const fromPages = query.searchParams.get('from') === 'academy';
    if (arrival || fromPages) {
      query.searchParams.delete('from');
      if (query.searchParams.get('take') === 'none') {
        clearArrival();
        try {
          sessionStorage.setItem('astromatika.arrival.v1', '{}');
        } catch {}
      }
      query.searchParams.delete('account');
      query.searchParams.delete('take');
      history.replaceState(null, '', query.href);
    }
    if (user) bringBack(user.id);
    const boot = async () => {
      await verifySession();
      await ready;
      if (arrival && (!gated || (canPlay() && hasGameData(transferredGuest() || {})))) await open();
    };
    boot();
  } else if (onPages && gated && read(accountHostPreference, false) === true &&
      performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' && !hasGameData(guestSnapshot())) {
    // Only the host choice is remembered. Existing local work always gets its own transfer decision.
    location.replace(accountDestination());
    return;
  }
  accessChanged();
})();
