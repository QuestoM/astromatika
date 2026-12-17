import { accountGuard, guardAction } from './accounts.js';
import { fail } from './protocol.js';
import { isRace } from './store.js';

const DAY = 900_000, RESERVE = 12_000, LEASE = 15_000;
const israel = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});
function israelDay(time) {
  const { year, month, day } = Object.fromEntries(israel.formatToParts(time).map(p => [p.type, p.value]));
  return [year, month, day].join('-');
}
const bounded = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

function validate(body) {
  const { op, game, day, rev, token, spent, score } = body;
  const keys = ['op', 'game'];
  if (!['sky', 'cat', 'reef'].includes(game) || !['inspect', 'start', 'renew', 'pause'].includes(op))
    fail(400, 'invalid_arcade');
  if (op !== 'inspect') {
    keys.push('day', 'rev', 'token');
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !bounded(rev, Number.MAX_SAFE_INTEGER) || typeof token !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(token))
      fail(400, 'invalid_arcade');
  }
  if (op === 'renew' || op === 'pause') {
    keys.push('spent', 'score');
    if (!bounded(spent, DAY) || !bounded(score, 999_999_999)) fail(400, 'invalid_arcade');
  }
  if (Object.keys(body).some(key => !keys.includes(key))) fail(400, 'invalid_arcade');
}

// One row per account, outside the client-writable progress documents. "used" is
// closed play, "grant" is the cumulative ceiling on this round, including "spent".
// Only its holder can return the unused tail. Abandoning it spends the whole grant.
function change(row, session, body, now) {
  const { game, op, token, spent, score } = body;
  const day = israelDay(now);
  if (row.day > day) fail(503, 'unavailable'); // never reopen a past day on server clock skew
  const holder = row.token === token && row.game === game && row.sid === session.rowKey &&
    row.rev === body.rev + 1 && row.day === body.day;
  if (holder && op !== 'start' && (spent < row.spent || spent > row.grant)) fail(400, 'invalid_arcade');
  if (row.day !== day) Object.assign(row, { day, used: 0, grant: 0, expires: 0 });
  const active = row.expires > now;
  const available = DAY - row.used - row.grant;
  const status = active ? 'busy' : available ? '' : 'limit';
  const reply = (reason, save = false, playing = false) => ({
    save,
    result: {
      day, rev: row.rev, best: row[game], reason,
      remaining: DAY - row.used - (playing ? 0 : row.grant),
      ...(playing ? { granted: row.grant, valid: row.expires - now, boundary: row.boundary } : {}),
    },
  });

  if (op === 'inspect') return reply(status);
  if (day !== body.day) {
    // A final checkpoint arriving just after midnight can still improve the record,
    // but can never return yesterday's reservation to today's allowance.
    if (holder && op === 'pause' && spent > 0) {
      row[game] = Math.max(row[game], score);
      row.rev++;
      return reply('day', true);
    }
    return reply('day');
  }
  if (op === 'start') {
    if (holder && active) return reply('', false, true); // retry after a lost reply
    if (status) return reply(status);
    if (body.rev !== row.rev) return reply('stale');
    row.used += row.grant;
    Object.assign(row, { rev: row.rev + 1, sid: session.rowKey, token, game, spent: 0 });
  } else if (holder) {
    if (spent) row[game] = Math.max(row[game], score);
    if (op === 'pause') {
      row.used += spent;
      Object.assign(row, { rev: row.rev + 1, grant: 0, expires: 0, token: '', sid: '' });
      return reply(row.used === DAY ? 'limit' : '', true);
    }
    if (!active) return reply('offline');
    if (spent === row.spent) return reply('', false, true);
    row.spent = spent;
  } else if (op === 'pause' && !spent && row.rev === body.rev && !active) {
    // pagehide may deliver a cancellation before the start POST. Consume its
    // revision so that a delayed start cannot reserve time after the page exits.
    row.rev++;
    return reply(status, true);
  } else {
    return reply(op === 'pause' ? status : 'busy');
  }

  row.grant = Math.min(DAY - row.used, row.spent + RESERVE);
  // Jerusalem midnight falls on a UTC minute boundary, also on DST change days.
  const midnight = israelDay(now + LEASE) !== day ? now + 60_000 - now % 60_000 : Infinity;
  row.expires = Math.min(now + LEASE, midnight, session.expires);
  row.boundary = row.expires === midnight ? 'day' : 'offline';
  return reply('', true, true);
}

export async function arcade(db, auth, body, now) {
  validate(body);
  const { partitionKey, id: owner } = auth.a;
  const rowKey = 'arcade';
  for (let i = 0; i < 10; i++) {
    const [account, previous, session] = await Promise.all([
      accountGuard(db, partitionKey, owner), db.get(partitionKey, rowKey),
      db.get(partitionKey, auth.session.rowKey),
    ]);
    const time = now();
    if (!session || session.owner !== owner || session.expires <= time ||
        (previous && previous.owner !== owner)) fail(401, 'not_authenticated');
    const { etag, timestamp, ...row } = previous ||
      { partitionKey, rowKey, owner, rev: 0, sky: 0, cat: 0, reef: 0 };
    const { result, save } = change(row, session, body, time);
    if (!save) return result;
    const write = previous ? ['update', row, 'Replace', { etag }] : ['create', row];
    try {
      await db.transaction([guardAction(account), write]);
      return result;
    } catch (error) {
      if (!isRace(error)) throw error;
    }
  }
  fail(503, 'busy', undefined, { 'Retry-After': '2' });
}
