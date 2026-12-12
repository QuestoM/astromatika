import { load, save } from './storage.js';
import { advanceTimes, mergeTimes, timesOutcome, timesPeaks, timesSummary as fluencySummary } from './times-engine.js';

export const timesKey = 'astromatika.times.v1';
const runLimit = 12;
const roundLength = 6;
const scope = () => window.AstroAccounts?.scope() || 'guest';
const owners = new Map();
const isTime = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const isRun = s => typeof s === 'string' && /^\d{16}-[\da-z-]{8,64}$/i.test(s) && Number.isSafeInteger(Number(s.slice(0,16)) + 1);
const isPrompt = s => typeof s === 'string' && /^[a-z\d_-]{1,72}$/i.test(s);
const isFact = s => typeof s === 'string' && /^(?:[1-9]|10)x(?:[1-9]|10)$/.test(s);
const modeRow = s => s?.mode === 'daily' ? s.row === 0 :
  s?.mode === 'row' && Number.isInteger(s.row) && s.row >= 1 && s.row <= 10;
const score = n => Number.isInteger(n) && n >= 0 && n <= roundLength;
const canonical = x => JSON.stringify(x);
const validAllowance = n => Number.isInteger(n) && n >= 0 && n <= 3000;

const validAnswer = a => isFact(a?.id) && typeof a.correct === 'boolean' && typeof a.fast === 'boolean' && typeof a.assisted === 'boolean';
const cleanAnswers = answers => answers.map(({id, correct, fast, assisted}) => ({id, correct, fast, assisted}));

function checkpoint(s) {
  if (!modeRow(s) || !isFact(s.current) || !isPrompt(s.promptId) || !isTime(s.startedAt) ||
      !['question','feedback'].includes(s.phase) || !Array.isArray(s.answers) || s.answers.length > roundLength ||
      !s.answers.every(validAnswer)) return null;
  return {mode:s.mode, row:s.row, current:s.current, promptId:s.promptId, phase:s.phase,
    answers:cleanAnswers(s.answers),
    helped:s.helped === true, startedAt:s.startedAt};
}

function report(s) {
  if (!modeRow(s) || s.total !== roundLength || !score(s.correct) || !score(s.fast) || s.fast > s.correct || !isTime(s.at)) return null;
  const result = {mode:s.mode, row:s.row, correct:s.correct, fast:s.fast, total:s.total, at:s.at};
  if (Array.isArray(s.answers) && s.answers.length === roundLength && s.answers.every(validAnswer) &&
      s.answers.filter(a=>a.correct).length === s.correct && s.answers.filter(a=>a.fast).length === s.fast)
    result.answers = cleanAnswers(s.answers);
  return result;
}

function session(s) {
  if (!s || !isTime(s.at)) return null;
  if (s.closed) {
    const done = report(s.result);
    return done && {at:s.at, closed:true, result:done};
  }
  const draft = checkpoint(s.draft);
  return draft && {at:s.at, draft};
}

function latest(a, b, rank) {
  if (!a) return b;
  if (!b) return a;
  const x = rank(a), y = rank(b);
  for (let i=0; i<x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b;
  return canonical(a) >= canonical(b) ? a : b;
}
function runRank(s) {
  // After a feedback screen, the next unanswered prompt has the same count.
  return [Number(!!s.closed), s.draft?.answers.length || 0, Number(s.draft?.phase === 'question'), Number(!!s.draft?.helped), s.at, Number(!!s.result?.answers)];
}

function preference(docs, field, valid) {
  let current = null;
  for (const doc of docs) {
    const item = doc?.prefs?.[field];
    if (isTime(item?.at) && valid(item.value))
      current = latest(current, {at:item.at, value:item.value}, s => [s.at]);
  }
  return current;
}

export function mergeTimesProgress(...docs) {
  const candidates = new Map();
  for (const d of docs) {
    for (const [id, raw] of Object.entries(d?.sessions || {})) {
      if (!isRun(id)) continue;
      const s = session(raw);
      if (s) candidates.set(id, latest(candidates.get(id), s, runRank));
    }
  }
  // Keep the newest run IDs, including their closed receipts. An old device
  // carrying a discarded draft cannot bring it back into these twelve slots.
  const ids = [...candidates.keys()].sort().slice(-runLimit);
  const sessions = Object.fromEntries(ids.map(id => [id, candidates.get(id)]));
  const prefs = {};
  const extraMs = preference(docs, 'extraMs', validAllowance);
  const timed = preference(docs, 'timed', value => typeof value === 'boolean');
  if (extraMs) prefs.extraMs = extraMs;
  if (timed) prefs.timed = timed;
  return {...mergeTimes(...docs), sessions, prefs};
}

export function timesSummary(raw = {}, now = Date.now()) {
  const doc = mergeTimesProgress(raw);
  const runs = Object.entries(doc.sessions).sort(([id,a],[other,b]) => b.at - a.at || other.localeCompare(id));
  const drafts = runs.filter(([,s]) => !s.closed).map(([runId,s]) => ({...s.draft, runId}));
  return {...doc, ...fluencySummary(doc, now), peaks:timesPeaks(doc),
    draft:drafts[0] || null, drafts,
    recent:runs.filter(([,s]) => s.closed).map(([runId,s]) => ({...s.result,runId})),
    timed:doc.prefs.timed?.value ?? true, extraMs:doc.prefs.extraMs?.value ?? 0};
}
export const readTimes = (now = Date.now()) => timesSummary(load(timesKey), now);
export function timesStars(doc) {
  const {known, fast, retained} = timesPeaks(doc);
  return known + fast + retained * 2;
}

let serial = 0;
export function newTimesAttempt() {
  const ids = Object.keys(load(timesKey).sessions || {}).filter(isRun);
  const highest = Math.max(0, ...ids.map(id => Number(id.slice(0,16))));
  serial = Math.max(Date.now(), highest + 1, serial + 1);
  const nonce = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2).padEnd(8, '0');
  const id = String(serial).padStart(16,'0') + '-' + nonce;
  if (owners.size >= runLimit) owners.delete(owners.keys().next().value);
  owners.set(id, scope());
  return id;
}

async function update(runId, change) {
  if (runId && !isRun(runId)) throw new TypeError('Invalid multiplication round');
  const actor = scope();
  const persist = () => {
    const doc = mergeTimesProgress(load(timesKey)), slot = doc.sessions[runId];
    const allowed = actor === scope() && actor !== 'guest' && window.AstroAccounts?.canPlay?.() !== false &&
      (!runId || (slot ? !slot.closed : owners.get(runId) === actor));
    const before = timesStars(doc);
    const next = allowed ? change(doc, slot) : doc;
    if (next !== doc) save(timesKey,next);
    return {...timesSummary(next), awarded:timesStars(next) - before};
  };
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(timesKey + ':' + actor, persist) : persist();
}

function changedRun(doc, id, next) {
  const withRun = mergeTimesProgress(doc, {sessions:{[id]:next}});
  return canonical(withRun) === canonical(doc) ? doc : withRun;
}
export function saveTimesDraft(runId, draft) {
  const clean = checkpoint(draft);
  if (!clean) throw new TypeError('Invalid multiplication checkpoint');
  return update(runId, (doc, slot) => changedRun(doc,runId,{at:Math.max(Date.now(),(slot?.at || 0)+1),draft:clean}));
}
export function recordTimesAnswer(runId, observation, nextDraft) {
  const clean = checkpoint(nextDraft);
  if (!clean) throw new TypeError('Invalid multiplication checkpoint');
  return update(runId, (doc, slot) => {
    const from = slot?.draft;
    if (!from || from.phase !== 'question' || from.current !== observation.id || from.promptId !== observation.attemptId ||
        from.startedAt !== observation.at || clean.answers.length !== from.answers.length + 1 ||
        clean.answers.at(-1)?.id !== from.current || clean.phase !== 'feedback' || clean.promptId !== from.promptId) return doc;
    const event = {...observation, extraMs:doc.prefs.extraMs?.value || 0,
      elapsedMs:doc.prefs.timed?.value === false ? null : observation.elapsedMs,
      assisted:from.helped || observation.assisted === true};
    const evidence = advanceTimes(doc, event);
    const verified = {...clean, answers:[...from.answers, {id:from.current, ...timesOutcome(event)}]};
    const at = Math.max(Date.now(),slot.at+1);
    const snapshot = {...doc,...evidence};
    if (verified.answers.length === roundLength) {
      const result = {mode:clean.mode,row:clean.row,correct:verified.answers.filter(a=>a.correct).length,
        fast:verified.answers.filter(a=>a.fast).length,total:roundLength,at,answers:verified.answers};
      return changedRun(snapshot,runId,{at,closed:true,result});
    }
    return changedRun(snapshot,runId,{at,draft:verified});
  });
}
export function finishTimes(runId, summary) {
  const result = report(summary);
  if (!result) throw new TypeError('Invalid multiplication round result');
  return update(runId,(doc,slot) => slot?.draft?.answers.length === roundLength
    ? changedRun(doc,runId,{at:Math.max(Date.now(),slot.at+1),closed:true,result}) : doc);
}

function setPreference(key, value) {
  return update(null,doc => {
    if (doc.prefs[key]?.value === value) return doc;
    const at = Math.max(Date.now(),(doc.prefs[key]?.at || 0)+1);
    return {...doc,prefs:{...doc.prefs,[key]:{at,value}}};
  });
}
export function setTimesCalibration(extraMs) {
  if (!validAllowance(extraMs)) throw new TypeError('Invalid multiplication input allowance');
  return setPreference('extraMs',extraMs);
}
export function setTimesTiming(enabled) {
  if (typeof enabled !== 'boolean') throw new TypeError('Invalid multiplication timing preference');
  return setPreference('timed',enabled);
}
