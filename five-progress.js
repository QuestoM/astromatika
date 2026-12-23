import { load, save } from './storage.js';
import { fiveGames as curriculum } from './five-curriculum.js';
import { mergePractice } from './practice-progress.js';

export const fiveKey = 'astromatika.five.v1';
const limits = Object.fromEntries(curriculum.map(game => [game.id, game.levels.length]));
const fiveGames = Object.keys(limits);
export const fiveTransferPoints = 2;
export const fiveLevelCount = curriculum.reduce((n, game) => n + game.levels.length, 0);
const modes = ['practice', 'placement', 'free', 'transfer'];
const validLevel = (n, game) => Number.isInteger(n) && n >= 0 && n < limits[game];
const validAttempt = id => typeof id === 'string' && /^\d{16}-[a-z\d-]{8,64}$/i.test(id) && Number.isSafeInteger(Number(id.slice(0,16))+1);
const scope = () => window.AstroAccounts?.scope() || 'guest';
const owners = new Map();

export function fiveTaskKey(gameId, level, mode) {
  if (!fiveGames.includes(gameId) || !validLevel(level, gameId) || !modes.includes(mode))
    throw new TypeError('Invalid five-unit challenge');
  return [gameId, level, mode].join('/');
}

const tasks = curriculum.flatMap(game => game.levels.flatMap((_, level) => modes.map(mode => fiveTaskKey(game.id, level, mode))));
const num = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const levels = (list, game) => Array.isArray(list) ? list.filter(n => validLevel(n, game)) : [];
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);

function later(a, b) {
  if (!a) return b;
  if (!b) return a;
  // A newer attempt owns the slot; revisiting an old tab cannot replace it.
  if (a.id !== b.id) return a.id > b.id ? a : b;
  if (a.closed !== b.closed) return a.closed ? a : b;
  if (a.closed) return a.at >= b.at ? a : b;
  // Different devices can answer the same checkpoint while offline. Preserve
  // one complete snapshot, never an instrument setting from another problem.
  const rank = step => [num(step.draft?.index), Array.isArray(step.draft?.answers) ? step.draft.answers.length : 0,
    num(step.rev), num(step.at)];
  const left = rank(a), right = rank(b);
  for (let i=0; i<left.length; i++) if (left[i] !== right[i]) return left[i] > right[i] ? a : b;
  return canon(a) >= canon(b) ? a : b;
}

export function mergeFive(...docs) {
  const snapshots = docs.filter(Boolean);
  const completed = {}, placement = {}, slots = {};
  for (const id of fiveGames) {
    const proofs = [...new Set(snapshots.flatMap(doc => levels(doc.completed?.[id], id)))].sort();
    if (proofs.length) completed[id] = proofs;
    const placed = Math.max(0, ...snapshots.map(doc => validLevel(doc.placement?.[id], id) ? doc.placement[id] : 0));
    if (placed) placement[id] = placed;
  }
  for (const key of tasks) {
    const current = snapshots.map(doc => doc.slots?.[key]).filter(slot => validAttempt(slot?.id) &&
      (slot.closed === true || (slot.draft && typeof slot.draft === 'object' && !Array.isArray(slot.draft))))
      .reduce(later, null);
    if (current) slots[key] = current;
  }
  const transfers = [...new Set(snapshots.flatMap(doc => Array.isArray(doc.transfers) ? doc.transfers : [])
    .filter(validTransfer))].sort();
  const merged = {completed, placement, slots, transfers};
  const workshop = snapshots.map(doc => doc.practice).filter(Boolean);
  if (workshop.length) merged.practice = mergePractice(...workshop);
  return merged;
}

function validTransfer(key) {
  if (typeof key !== 'string') return false;
  const match = /^([a-z]+)\/(\d)\/([01])$/.exec(key);
  return Boolean(match && fiveGames.includes(match[1]) && validLevel(Number(match[2]), match[1]));
}
export const fiveTransferCount = doc => new Set((Array.isArray(doc?.transfers) ? doc.transfers : []).filter(validTransfer)).size;

export async function recordFiveTransfer(game, level, index, attemptId) {
  const key = [game, level, index].join('/');
  if (!validLevel(level, game) || ![0,1].includes(index) || !validTransfer(key)) throw new TypeError('Invalid transfer challenge');
  const actor = scope();
  const persist = () => {
    if (scope() !== actor) return false;
    const doc = mergeFive(load(fiveKey));
    const task = fiveTaskKey(game, level, 'transfer');
    const slot = doc.slots[task];
    if (attemptId && (slot?.id !== attemptId || slot.closed || slot.draft?.index !== index)) return false;
    const earned = !doc.transfers.includes(key);
    if (earned) doc.transfers = [...doc.transfers, key].sort();
    if (attemptId) doc.slots[task] = {id:attemptId, at:Math.max(Date.now(),num(slot.at)+1), closed:true};
    if (earned || attemptId) save(fiveKey, doc);
    return earned;
  };
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(fiveKey + ':' + actor, persist) : persist();
}

export const fiveMasteredCount = doc => fiveGames.reduce((n, game) => n + new Set(levels(doc?.completed?.[game], game)).size, 0);

export function fiveSummary(raw = {}) {
  const {completed, placement, slots, transfers} = mergeFive(raw);
  const active = Object.entries(slots).filter(([, slot]) => !slot.closed)
    .sort(([ka, a], [kb, b]) => num(b.at) - num(a.at) || ka.localeCompare(kb));
  const drafts = Object.fromEntries(active.map(([key, s]) => [key, { ...structuredClone(s.draft), attemptId:s.id }]));
  return {completed, placement, drafts, transfers, last:active[0]?.[0] || null};
}

// The academy's shared notebook serializes writes with a Web Lock. A navigation
// can cancel a waiting lock, so keep unacknowledged edits in this tab as well.
// Replays merge the revision captured at interaction time, never a newer copy
// manufactured from the cloud record observed after a reload.
const unsavedRuns = new Map();
const journalName = actor => fiveKey + '.pending.' + actor;
function pendingRuns(actor) {
  try { return JSON.parse(window.sessionStorage?.getItem(journalName(actor)) || 'null') || unsavedRuns.get(actor) || {}; }
  catch { return unsavedRuns.get(actor) || {}; }
}
function setPending(actor, entries) {
  unsavedRuns.set(actor,entries);
  try {
    if (Object.keys(entries).length) window.sessionStorage?.setItem(journalName(actor),JSON.stringify(entries));
    else window.sessionStorage?.removeItem(journalName(actor));
  } catch { /* The shared account save still works while tab storage is unavailable. */ }
}
function overlayRuns(doc, entries) {
  const slots = {};
  for (const [key, entry] of Object.entries(entries)) {
    if (!tasks.includes(key) || !validAttempt(entry?.slot?.id)) continue;
    const [game,level,mode] = key.split('/');
    if (mode === 'practice' && !accessible(doc,game,Number(level))) continue;
    slots[key] = entry.slot;
  }
  return mergeFive(doc,{slots,practice:entries.practice?.workshop});
}

const flushes = new Map();
function flushRuns(actor) {
  if (flushes.has(actor)) return flushes.get(actor);
  function persist() {
    if (actor !== scope()) return;
    const entries = pendingRuns(actor);
    if (!Object.keys(entries).length) return;
    const before = mergeFive(load(fiveKey));
    const next = overlayRuns(before,entries);
    if (canon(before) !== canon(next)) save(fiveKey,next);
    // An acknowledged draft may have been superseded by a different attempt,
    // a completion tombstone, or a device further along in the same flight.
    const remaining = {...pendingRuns(actor)};
    for (const [key, entry] of Object.entries(entries)) {
      if (remaining[key]?.token === entry.token) delete remaining[key];
    }
    setPending(actor,remaining);
  }
  const locks = globalThis.navigator?.locks;
  const promise = locks ? locks.request(fiveKey + ':' + actor,persist) : Promise.resolve(persist());
  const tracked = promise.finally(() => flushes.delete(actor)).then(() => {
    // A new edit can arrive after the callback committed but before the
    // browser released its lock. Drain that revision without another gesture.
    if (actor === scope() && Object.keys(pendingRuns(actor)).length) return flushRuns(actor);
  });
  flushes.set(actor,tracked);
  return tracked;
}

export function recoverFiveRuns() {
  const actor = scope();
  return Object.keys(pendingRuns(actor)).length ? flushRuns(actor) : Promise.resolve();
}

export function fiveDraftWriter(game,level,mode,id) {
  const actor = scope(), key = fiveTaskKey(game,level,mode);
  if (!validAttempt(id)) throw new TypeError('Invalid five-unit attempt');
  let seen = overlayRuns(mergeFive(load(fiveKey)),pendingRuns(actor)).slots[key];
  return function stage(draft) {
    if (actor !== scope()) return Promise.resolve();
    const notebook = mergeFive(load(fiveKey)), current = notebook.slots[key];
    if (mode === 'practice' && !accessible(notebook,game,level)) return Promise.resolve();
    if (current?.id > id || current?.id === id && current.closed) return Promise.resolve();
    if (current?.id !== id && seen?.id !== id && owners.get(id) !== actor) return Promise.resolve();
    // A stale live tab cannot edit over a different device's newer checkpoint.
    if (seen?.id === id && current?.id === id && later(seen,current) === current && canon(seen) !== canon(current))
      return Promise.resolve();
    const snapshot = mode==='transfer' ? transferSnapshot(draft) : structuredClone(draft);
    delete snapshot.attemptId;
    if (seen?.id !== id || canon(seen.draft) !== canon(snapshot)) {
      const slot = {id,at:Math.max(Date.now(),num(seen?.at)+1),rev:(seen?.id === id ? num(seen.rev) : 0)+1,draft:snapshot};
      seen=slot;
      const token = id + '/' + slot.rev + '/' + slot.at;
      setPending(actor,{...pendingRuns(actor),[key]:{slot,token}});
    }
    return recoverFiveRuns();
  };
}

export function readFive() {
  return fiveSummary(overlayRuns(mergeFive(load(fiveKey)),pendingRuns(scope())));
}

let serial = 0;
function attemptId(highest) {
  serial = Math.max(Date.now(), highest + 1, serial + 1);
  const nonce = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2).padEnd(8, '0');
  return String(serial).padStart(16, '0') + '-' + nonce;
}
export function newFiveAttempt() {
  // Observe imported attempt clocks too, including when changing devices or
  // correcting the device clock. One compact tombstone per task is enough.
  const slots = Object.values(overlayRuns(mergeFive(load(fiveKey)),pendingRuns(scope())).slots);
  const highest = Math.max(0, ...slots.map(s => validAttempt(s?.id) ? Number(s.id.slice(0, 16)) : 0));
  const id = attemptId(highest);
  owners.set(id, scope());
  return id;
}

// Workshop checkpoints use the same account lock and recovery journal as the
// instruments. The result and the evidence it earned always travel together.
export function readFivePractice() {
  return mergePractice(load(fiveKey).practice,pendingRuns(scope()).practice?.workshop);
}

export async function updateFivePractice(change) {
  const actor = scope();
  if (actor === 'guest' || window.AstroAccounts?.canPlay?.() === false) return null;
  const workshop = readFivePractice();
  const highest = Number(workshop.run?.id.slice(0,16) || 0);
  if (change(workshop,() => attemptId(highest))) {
    const {id,index,results,hint} = workshop.run;
    const token = [id,index,results?.length,hint].join('/');
    setPending(actor,{...pendingRuns(actor),practice:{workshop,token}});
    await recoverFiveRuns();
  }
  if (scope() !== actor) return null;
  const current = readFivePractice().run;
  return current?.closed ? null : current;
}

const accessible = (doc, game, level) => level === 0 || level <= (doc.placement[game] || 0) ||
  levels(doc.completed[game], game).some(earned => earned + 1 >= level);

async function update(game, level, mode, id, change) {
  const key = fiveTaskKey(game, level, mode);
  if (!validAttempt(id)) throw new TypeError('Invalid five-unit attempt');
  const actor = scope();
  const persist = () => {
    const before = mergeFive(load(fiveKey));
    const current = before.slots[key];
    const denied = actor !== scope() || (owners.has(id) && owners.get(id) !== actor && current?.id !== id);
    if (denied || (mode === 'practice' && !accessible(before, game, level))) return { ...fiveSummary(before), awarded:0 };
    const next = { ...before, slots:{...before.slots} };
    const at = Math.max(Date.now(), ...Object.values(before.slots).map(slot => num(slot.at) + 1));
    let awarded = 0;
    if ('draft' in change) {
      // Stale timers may still fire after a result, a replay or a profile switch.
      if (current?.id > id || (current?.id === id && current.closed)) return { ...fiveSummary(before), awarded:0 };
      if (!current && owners.get(id) !== actor) return { ...fiveSummary(before), awarded:0 };
      const draft = structuredClone(change.draft);
      delete draft.attemptId;
      if (current?.id === id && canon(current.draft) === canon(draft)) return { ...fiveSummary(before), awarded:0 };
      const slot = {id, at, rev:(current?.id === id ? num(current.rev) : 0) + 1, draft};
      next.slots[key] = later(current, slot);
    } else {
      if (current?.id > id || (current?.id !== id && owners.get(id) !== actor)) return { ...fiveSummary(before), awarded:0 };
      // A finished or abandoned attempt is never scored a second time.
      if (current?.id === id && current.closed) return { ...fiveSummary(before), awarded:0 };
      const closed = {id, at, closed:true};
      next.slots[key] = later(current, closed);
      if (change.passed && mode === 'practice' && !levels(before.completed[game], game).includes(level)) {
        next.completed = {...before.completed, [game]:[...levels(before.completed[game], game), level].sort()};
        awarded = 3;
      }
      if (change.passed && mode === 'placement' && level + 1 < limits[game])
        next.placement = {...before.placement, [game]:Math.max(before.placement[game] || 0, level + 1)};
    }
    if (canon(next) !== canon(before)) save(fiveKey, next);
    return { ...fiveSummary(next), awarded };
  };
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(fiveKey + ':' + actor, persist) : persist();
}

function transferSnapshot(draft) {
  if (![0,1].includes(draft.index) || !['equation','answer'].includes(draft.step)) throw new TypeError('Invalid transfer checkpoint');
  const {index, step, dial, inEquation, answerText} = draft;
  const snapshot = {index, step};
  if (Number.isInteger(dial) && Math.abs(dial)<=1000) snapshot.dial=dial;
  if (inEquation === true && step==='equation') snapshot.inEquation=true;
  // Whatever the answer field can read has to survive a refresh, 1,200 and 25% too.
  if (typeof answerText==='string' && /^[+−–\d٠-٩۰-۹ ,٬%-]{1,14}$/.test(answerText)) snapshot.answerText=answerText;
  return snapshot;
}
export function saveFiveDraft(game, level, mode, attemptId, draft) {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) throw new TypeError('Invalid five-unit checkpoint');
  return update(game, level, mode, attemptId, {draft:mode === 'transfer' ? transferSnapshot(draft) : draft});
}
export const finishFive = (game, level, mode, attemptId, passed) => update(game, level, mode, attemptId, {passed:passed === true});
