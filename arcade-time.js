// The daily balance belongs to the account. Only a confirmed, unexpired
// reservation permits play. No local clock, storage or guest fallback sets it.
const DAY = 900_000, RESERVE = 12_000, LEASE = 15_000;
const bounded = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const points = value => bounded(value, 999_999_999) ? value : 0;
const account = () => globalThis.AstroAccounts?.canPlay() ? AstroAccounts.scope() : null;
const online = () => globalThis.navigator?.onLine !== false;
// Safari learned AbortSignal.timeout in version 16.
function deadline(ms) {
  if (AbortSignal.timeout) return AbortSignal.timeout(ms);
  const late = new AbortController();
  setTimeout(() => late.abort(), ms);
  return late.signal;
}

async function request(owner, game, op, args = {}) {
  try {
    const sent = performance.now();
    const response = await fetch('/api/academy/arcade', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      keepalive: op === 'pause',
      headers: { 'Content-Type': 'application/json', 'X-Academy-User': owner },
      body: JSON.stringify({ op, game, ...args }),
      signal: deadline(op === 'renew' ? 2400 : 7000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.day) || !bounded(data.rev, Number.MAX_SAFE_INTEGER) ||
        !bounded(data.best, 999_999_999) || !bounded(data.remaining, DAY) ||
        !['', 'stale', 'offline', 'busy', 'limit', 'day'].includes(data.reason)) return null;
    if (!data.reason && (op === 'start' || op === 'renew')) {
      if (!bounded(data.granted, data.remaining) || !data.granted ||
          !bounded(data.valid, LEASE) || !['day', 'offline'].includes(data.boundary)) return null;
      // Start the validity window at send time. A delayed response can only
      // shorten a lease, even if the device's calendar or time zone is wrong.
      data.expires = sent + data.valid;
    }
    return data;
  } catch {
    return null;
  }
}

export function createClock(game) {
  let owner = account(), snapshot, round, checking, saving, unsaved;
  let remaining = DAY, best = 0, reason = '';

  function connected() {
    owner ??= account();
    return !!owner && account() === owner && online();
  }
  function accept(data) {
    if (!data || !connected()) {
      reason = 'offline';
      return false;
    }
    snapshot = data;
    remaining = data.remaining;
    best = data.best;
    reason = data.reason === 'stale' ? 'busy' : data.reason;
    return true;
  }
  async function read() {
    if (saving) await saving;
    if (unsaved && connected()) {
      // Re-submit the exact same close after a dropped acknowledgement. The
      // owner and round are fixed, so a retry can never refund another round.
      if (!await request(owner, game, 'pause', unsaved)) return accept(null);
      unsaved = null;
    }
    return accept(connected() && await request(owner, game, 'inspect'));
  }
  function refresh() {
    return checking ??= read().finally(() => { checking = null; });
  }
  function inspect() {
    return round ? round.open : refresh();
  }

  function grant(play, data) {
    if (!data || !connected()) return 'offline';
    if (data.reason) return data.reason === 'stale' ? 'busy' : data.reason;
    if (data.day !== play.key.day || data.rev !== play.key.rev + 1 ||
        (play.granted && data.remaining !== play.balance) ||
        data.granted < play.granted || data.granted > Math.ceil(play.spent) + RESERVE) return 'offline';
    if (performance.now() >= data.expires) return data.boundary;
    play.granted = data.granted;
    play.expires = data.expires;
    play.boundary = data.boundary;
    play.balance = data.remaining;
    remaining = play.balance - Math.ceil(play.spent);
    best = Math.max(best, data.best);
    return '';
  }
  function stop(why) {
    reason = why;
    pause();
    return false;
  }
  async function begin(play) {
    if (saving) await saving;
    if (round !== play) return false;
    if (checking || unsaved || !snapshot || snapshot.reason === 'busy') {
      const ok = await refresh();
      if (round !== play) return false;
      if (!ok || reason === 'busy') return stop(reason);
    }
    // Another game may have closed since opening the menu. Retry once with
    // its current revision, also covering a menu left open across midnight.
    for (let i = 0; i < 2; i++) {
      if (round !== play) return false;
      if (!snapshot || !connected()) return stop('offline');
      reason = '';
      play.key = { day: snapshot.day, rev: snapshot.rev, token: crypto.randomUUID() };
      const data = await request(owner, game, 'start', play.key);
      if (round !== play) return false;
      if (!data || !connected()) return stop('offline');
      if (!data.reason) {
        const failure = grant(play, data);
        return failure ? stop(failure) : true;
      }
      play.key = null;
      accept(data);
      if (!['stale', 'day'].includes(data.reason)) break;
    }
    round = null;
    return false;
  }
  function start() {
    if (round) return round.open;
    const play = round = { spent: 0, score: 0, granted: 0 };
    play.open = begin(play).catch(() => round === play && stop('offline'));
    return play.open;
  }

  const checkpoint = play => ({ ...play.key, spent: Math.ceil(play.spent), score: play.score });
  async function renew(play) {
    play.renewing = true;
    const data = await request(owner, game, 'renew', checkpoint(play));
    if (round !== play) return;
    play.renewing = false;
    // The seconds already granted are hers even when an answer gets lost on
    // the way. Ask again until they run out. A clear refusal ends the round.
    if (data) play.failure = grant(play, data);
    else play.retry = performance.now() + 400;
  }
  function tick(elapsed, score) {
    const play = round;
    if (!play?.granted) return false;
    if (!Number.isFinite(elapsed) || elapsed < 0 || !connected()) return stop('offline');
    if (play.failure) return stop(play.failure);
    if (performance.now() >= play.expires) return stop(play.boundary);
    play.spent = Math.min(play.granted, play.spent + elapsed);
    remaining = play.balance - Math.ceil(play.spent);
    play.score = Math.max(play.score, points(score));
    best = Math.max(best, play.score);
    if (play.spent >= play.granted) return stop(remaining ? 'offline' : 'limit');
    if (!play.renewing && play.granted < play.balance && play.granted - play.spent <= 5000 &&
        performance.now() >= (play.retry || 0)) renew(play);
    return true;
  }

  function pause(score) {
    const play = round;
    round = null;
    if (!play?.key) return saving || Promise.resolve(true);
    play.score = Math.max(play.score, points(score));
    if (play.spent) best = Math.max(best, play.score);
    const stopped = reason;
    // Send immediately, including on pagehide while a start or renewal is
    // in flight. A late reply for that round cannot restart the clock.
    const body = checkpoint(play);
    saving = request(owner, game, 'pause', body).then(data => {
      if (!data && account() === owner) unsaved = body;
      const ok = accept(data);
      if (stopped) reason = stopped;
      saving = null;
      return ok;
    });
    return saving;
  }

  return {
    inspect, start, tick, pause,
    get remaining() { return owner && account() === owner ? remaining : DAY; },
    get best() { return owner && account() === owner ? best : 0; },
    get reason() { return reason; },
  };
}
