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
  const fallback = new Map();
  // WebKit charges UTF-16 storage against its quota. A full vocabulary
  // notebook can coexist with a signed-in copy and an offline import queue.
  const packedCopies = new Map();
  const compressed = '~deflate1:';
  function pack(text) {
    const bytes = window.fflate.deflateSync(new TextEncoder().encode(text), { level: 1 });
    let binary = '';
    for (let start = 0; start < bytes.length; start += 8192)
      binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
    return compressed + btoa(binary);
  }
  function unpack(text) {
    const bytes = Uint8Array.from(atob(text.slice(compressed.length)), (ch) => ch.charCodeAt(0));
    return new TextDecoder().decode(window.fflate.inflateSync(bytes));
  }
  let durable = true;
  function read(k, def = null) {
    let v;
    if (durable)
      try {
        v = localStorage.getItem(k);
        if (v?.startsWith(compressed)) {
          if (packedCopies.get(k) === v) v = fallback.get(k);
          else {
            const packed = v;
            v = unpack(packed);
            packedCopies.set(k,packed);
          }
        } else packedCopies.delete(k);
        if (v !== null) fallback.set(k, v);
      } catch {
        durable = false;
        window.dispatchEvent(new Event('stationstorageerror'));
      }
    if (!durable) v = fallback.get(k);
    if (v == null) return def;
    try {
      return JSON.parse(v);
    } catch {
      return def;
    }
  }
  function write(k, value) {
    const serialized = JSON.stringify(value);
    fallback.set(k, serialized);
    if (durable)
      try {
        const vocabulary = k.endsWith('astromatika.vocabulary.v1') ||
          (k.endsWith('.awaitingImport') && value?.['astromatika.vocabulary.v1']);
        if (vocabulary && serialized.length > 180000 && window.fflate) {
          const packed = pack(serialized);
          localStorage.setItem(k,packed);
          packedCopies.set(k,packed);
        } else {
          localStorage.setItem(k,serialized);
          packedCopies.delete(k);
        }
      } catch {
        durable = false;
        window.dispatchEvent(new Event('stationstorageerror'));
      }
  }
  function remove(k) {
    fallback.delete(k);
    packedCopies.delete(k);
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
    inflight = null,
    streak = 0,
    authBusy = false,
    scopeEpoch = 0,
    leavingPage = false,
    pageHidden = false;
  const scope = () => user?.id || 'guest';
  const currentScope = (id, epoch) => !leavingPage && epoch === scopeEpoch && id === scope();
  const prefix = (id, k) => 'astromatika.profile.' + id + '.' + k;
  // Mark the first download durably. Reloading on a deep link during sign-in
  // must not let a new game checkpoint race the account's existing mission.
  let restoring = user && read(prefix(user.id, 'restoring'), false) ? user.id : null;
  const empty = () => ({ base: {}, local: {}, rev: null, dirty: false });
  const vocabKey = keyFor('vocabulary');
  const vocabMaps = new Set(['words', 'lists', 'parked', 'finished']);
  function envelope(id, k) {
    const doc = read(prefix(id, k), null) || empty();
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
  function writeEnvelope(id, k, doc) {
    if (k !== vocabKey) {
      write(prefix(id, k), doc);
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
    write(prefix(id, k), {
      base: doc.base,
      rev: doc.rev,
      dirty: doc.dirty,
      changes,
      ...(removedFields.length ? { removedFields } : {}),
    });
  }
  const json = (value) =>
    value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
      durable,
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
    window.dispatchEvent(
      new CustomEvent('academy-account-changing', {
        detail: { from: scope(), to: next?.id || 'guest' },
      }),
    );
    user = next;
    if (!next) verifiedId = null;
    lastSync = 0;
    restoring = next?.id || null;
    if (next) {
      write(prefix(next.id, 'restoring'), true);
      write(identityKey, next);
    } else remove(identityKey);
    accessChanged();
    window.dispatchEvent(new CustomEvent('academy-account-changed', { detail: status() }));
  }
  function load(k) {
    return user && allowed.has(k) ? json(envelope(user.id, k).local) : json(read(k, {}));
  }
  function save(k, value) {
    if (!user || !allowed.has(k)) {
      write(k, value);
      return;
    }
    const doc = envelope(user.id, k);
    if (same(doc.local, value)) return;
    doc.local = value;
    doc.dirty = !same(doc.base, value);
    writeEnvelope(user.id,k,doc);
    if (state !== 'reauth') announce('pending');
    if (!authBusy) schedule(1250);
  }
  function schedule(ms) {
    if (!onCloud || !user || timer || authBusy || state === 'reauth') return;
    timer = setTimeout(() => {
      timer = 0;
      // WebKit can run the timer after a navigation has hidden the document
      // but before pagehide. Foregrounding the page retries the durable queue.
      if (!leavingPage && !document.hidden) finishArrival().catch(() => {});
    }, ms);
  }
  const endpoint = '/api/academy/';
  async function api(action, { method = 'GET', body, expected, versions, signal } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (expected) headers['X-Academy-User'] = expected;
    if (versions) headers['X-Academy-Versions'] = JSON.stringify(versions);
    const res = await fetch(endpoint + action, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ?? AbortSignal.timeout(18000),
    });
    let data = {};
    try {
      data = await res.json();
    } catch (error) {
      // A progress request needs its complete revision/records before it can
      // acknowledge a save. A navigation or timeout can interrupt the body.
      if (res.ok && signal) throw error;
    }
    if (!res.ok) {
      const error = new Error(data.error || 'unavailable');
      error.code = data.error;
      error.http = res.status;
      error.record = data.record;
      throw error;
    }
    return data;
  }
  let progressRequest;
  async function progressApi(action, options) {
    // A sync has only one outstanding GET or PUT. The keepalive writes made
    // while leaving the page are independent and retain their existing lifetime.
    const request = new AbortController();
    progressRequest = request;
    const timeout = setTimeout(() => request.abort(), 18000);
    try {
      return await api(action, { ...options, signal: request.signal });
    } finally {
      clearTimeout(timeout);
      if (progressRequest === request) progressRequest = null;
    }
  }
  let mergeModule;
  const merger = () =>
    (mergeModule ??= import('./progress-merge.js?v=18').catch((err) => {
      mergeModule = null;
      throw err;
    }));
  async function acceptRemote(id, k, record, modified, acknowledged) {
    const epoch = scopeEpoch;
    if (!currentScope(id, epoch) || !record || !(record.rev > 0)) return;
    const helpers = await merger();
    if (!currentScope(id, epoch)) return;
    const e = envelope(id, k);
    if (e.rev !== null && e.rev >= record.rev) return;
    const remote = json(record.value);
    const edited = acknowledged ? !same(e.local, acknowledged) : e.dirty;
    const local = edited ? helpers.mergeProgressKey(k, acknowledged ?? e.base, e.local, remote) : remote;
    writeEnvelope(id,k,{ base: remote, local, rev: record.rev, dirty: !same(local, remote) });
    if (!same(e.local, local)) modified.push(k);
  }
  function hasPending(id = scope()) {
    return id !== 'guest' && keys.some((k) => envelope(id, k).dirty);
  }
  function clearProfile(id) {
    identity(null);
    for (const k of [...keys, 'awaitingImport', 'imports', 'expired', 'restoring']) remove(prefix(id, k));
    clearArrival();
    announce('guest');
  }
  function expiredCopy() {
    if (!user || state !== 'reauth') throw Error('scope_changed');
    window.dispatchEvent(new Event('academy-account-checkpoint'));
    return {
      id: user.id,
      name: user.name,
      pending: hasPending(user.id) || !!read(prefix(user.id, 'awaitingImport')),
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
      clearProfile(expectedId);
    } finally {
      authBusy = false;
    }
  }
  async function synchronize(id) {
    const epoch = scopeEpoch;
    const active = () => currentScope(id, epoch) && !authBusy;
    const modified = [];
    try {
      if (!active()) return;
      if (state !== 'saved' || hasPending(id)) announce('saving');
      const versions = Object.fromEntries(
        domains
          .map((d) => [d, envelope(id, keyFor(d)).rev])
          .filter(([, rev]) => Number.isInteger(rev)),
      );
      const data = await progressApi('progress', { expected: id, versions });
      if (!active()) return;
      for (const [d, record] of Object.entries(data.records || {})) {
        if (!active()) return;
        if (domains.includes(d)) await acceptRemote(id, keyFor(d), record, modified);
      }
      let deferred = false;
      for (const d of domains) {
        const k = keyFor(d);
        for (let i = 0; i < 4; i++) {
          if (!active()) return;
          const sent = envelope(id, k);
          if (!sent.dirty) break;
          try {
            const ack = await progressApi('progress/' + d, {
              method: 'PUT',
              expected: id,
              body: { base: sent.rev, value: sent.local },
            });
            if (!active()) return;
            // Pending saves from the former daily reader receive the account's
            // full set of choices and bookmarks in place of the old calendar.
            if (d === 'comics' && !sent.local.bookmarks && ack.value?.bookmarks) {
              await acceptRemote(id, k, ack, modified, sent.local);
              break;
            }
            const current = envelope(id, k);
            if (current.rev === null || current.rev <= ack.rev)
              writeEnvelope(id,k,{
                base: sent.local,
                local: current.local,
                rev: ack.rev,
                dirty: !same(sent.local, current.local),
              });
            break;
          } catch (e) {
            if (!active()) return;
            if (e.http === 409 && e.record) {
              await acceptRemote(id, k, e.record, modified);
              continue;
            }
            // Keep the local envelope dirty. A rejected or temporarily unavailable
            // document must not prevent later games from reaching this account.
            if ([400, 413, 500, 502, 503, 504].includes(e.http)) {
              deferred = true;
              break;
            }
            throw e;
          }
        }
      }
      if (active()) {
        if (deferred) {
          announce('partial');
          streak++;
          schedule(Math.min(60000, 2000 * 2 ** Math.min(streak, 5)));
        } else {
          streak = 0;
          lastSync = Date.now();
          announce(hasPending(id) ? 'pending' : 'saved');
          if (hasPending(id)) schedule(1200);
        }
      }
    } catch (e) {
      if (!active()) return;
      if (e.http === 401 || e.code === 'scope_changed') announce('reauth');
      else {
        announce('offline');
        streak++;
        schedule(Math.min(60000, 2000 * 2 ** Math.min(streak, 5)));
      }
      throw e;
    } finally {
      if (active()) changed(modified);
    }
  }
  function sync() {
    if (leavingPage || !user || user.id !== verifiedId || !onCloud || authBusy || state === 'reauth') return Promise.resolve();
    if (inflight) return inflight;
    const pending = synchronize(user.id).finally(() => {
      if (inflight === pending) inflight = null;
    });
    inflight = pending;
    return pending;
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
    try {
      await finishArrival();
    } catch {
      /* Account is active; the queued import and writes are retried on reconnection. */
    }
    return status();
  }
  async function finishArrival() {
    const id = scope(), epoch = scopeEpoch;
    if (leavingPage || id === 'guest' || id !== verifiedId || authBusy) return;
    await sync();
    if (!currentScope(id, epoch) || state === 'reauth') return;
    const guest = read(prefix(id, 'awaitingImport'), null);
    if (guest) {
      await importGuest(id, guest);
      if (!currentScope(id, epoch)) return;
      remove(prefix(id, 'awaitingImport'));
      await sync();
    }
    if (currentScope(id, epoch) && restoring === id && state !== 'reauth') {
      restoring = null;
      remove(prefix(id, 'restoring'));
      accessChanged();
      window.dispatchEvent(new CustomEvent('academy-account-changed', { detail: status() }));
    }
  }
  async function attachLocal() {
    if (!user || authBusy) return;
    const data = stagedGuest();
    if (!hasGameData(data)) return;
    write(prefix(user.id, 'awaitingImport'), data);
    await finishArrival();
    clearArrival();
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
      await finishArrival();
      // The first sync may have joined a request already past this game's
      // upload. Flush any checkpoint written after that request began.
      if (scope() === id && state === 'pending') await finishArrival();
      if (scope() !== id) throw Error('scope_changed');
      if (hasPending(id)) throw Error('pending');
    }
    authBusy = true;
    try {
      await api(erase ? 'account' : 'logout', {
        method: erase ? 'DELETE' : 'POST',
        body: erase ? { password } : {},
        expected: id,
      });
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
  function lastChance() {
    if (!onCloud || !user || user.id !== verifiedId || authBusy || !navigator.onLine || state === 'reauth') return;
    const id = user.id;
    let left = 55000;
    for (const d of domains) {
      const k = keyFor(d),
        doc = envelope(id, k);
      if (!doc.dirty) continue;
      const body = JSON.stringify({ base: doc.rev, value: doc.local }),
        size = new Blob([body]).size;
      if (size > left) continue;
      left -= size;
      fetch(endpoint + 'progress/' + d, {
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
    const ui = await import('./account-panel.js?v=8');
    await ui.openAccountPanel(options);
  }
  // Only the first-party account origin receives credentials.
  const service = {
    scope,
    status,
    canPlay,
    readyToPlay,
    // Expose a verified account snapshot only for supported progress keys.
    confirmedProgress: key => canPlay() && allowed.has(key) ? json(envelope(user.id, key).base) : null,
    load,
    save,
    available: () => durable,
    open,
    sync: finishArrival,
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
        let previous, next;
        try {
          previous = JSON.parse(e.oldValue)?.local;
          next = JSON.parse(e.newValue)?.local;
        } catch {}
        if (!same(previous, next)) changed([k]);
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
          restoring = next.id;
          write(prefix(next.id, 'restoring'), true);
          remove(prefix(next.id, 'expired'));
          identity(next);
          announce('checking');
          await finishArrival();
        } else {
          verifiedId = null;
          announce(user ? 'reauth' : 'guest');
        }
      } catch (err) {
        if (scopeEpoch !== epoch || authBusy) return;
        checkingSession = false;
        if (!verifiedId && user)
          announce(err.http === 401 || read(prefix(user.id, 'expired'), false) ? 'reauth' : 'offline');
        accessChanged();
      }
    })();
    verification = { epoch, promise: request };
    try { await request; }
    finally { if (verification?.promise === request) verification = null; }
  }
  function retry() {
    if (!onCloud || authBusy) return;
    if (!verifiedId) verifySession().catch(() => {});
    else if (state !== 'reauth') finishArrival().catch(() => {});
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
    if (user && state !== 'reauth') announce('offline');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') retry();
    else if (!pageHidden && user && hasPending()) lastChance();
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
    const boot = async () => {
      await verifySession();
      if (arrival && (!gated || (canPlay() && hasGameData(transferredGuest() || {})))) await open();
    };
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  } else if (onPages && gated && read(accountHostPreference, false) === true &&
      performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' && !hasGameData(guestSnapshot())) {
    // Only the host choice is remembered. Existing local work always gets its own transfer decision.
    location.replace(accountDestination());
    return;
  }
  accessChanged();
})();
