// The two operand orders have separate evidence. The mirrored fact may have
// just disclosed the same product, so it shares the short rehearsal cooldown.
const HOUR = 3600000;
const DAY = 24 * HOUR;
const COLD_GAP = 3 * 60000;
const recentLimit = 8;
const points = [0, 35, 60, 82, 100];
const labels = ['עוד מתרגלות', 'פתרת בעצמך', 'שלפת במהירות', 'זכרת גם למחרת', 'שליפה מבוססת'];
export const timesFacts = Object.freeze(Array.from({length:100}, (_, n) => {
  const a = 1 + Math.floor(n / 10), b = 1 + n % 10;
  return Object.freeze({id:a + 'x' + b, a, b, answer:a * b});
}));
const byId = new Map(timesFacts.map(f => [f.id, f]));
const validAt = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,72}$/.test(id);
const allowance = ms => Number.isFinite(ms) ? Math.min(3000, Math.max(0, ms)) : 0;
const order = (a,b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);

export function timesThreshold(answer, extraMs = 0) {
  return 4000 + 600 * (String(answer).length - 1) + allowance(extraMs);
}

// Copying familiar digits measures the entry motion separately from arithmetic.
// The base threshold already budgets one second for entering one digit.
export function timesCalibration(samples) {
  if (!Array.isArray(samples) || samples.length !== 3) return 0;
  const normalized = samples.map(s => {
    const ms = typeof s === 'number' ? s : s?.ms, digits = typeof s === 'number' ? 1 : s?.digits;
    return Number.isFinite(ms) && ms >= 200 && Number.isInteger(digits) && digits >= 1 && digits <= 3
      ? ms - 600 * (digits - 1) : NaN;
  });
  if (!normalized.every(Number.isFinite)) return 0;
  return Math.round(allowance(normalized.sort((a,b) => a-b)[1] - 1000));
}

function digits(answer) {
  return String(answer ?? '').trim().normalize('NFKC').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776));
}

export function timesOutcome({id, answer, elapsedMs, extraMs = 0, assisted = false}) {
  const fact = byId.get(id);
  if (!fact) throw new TypeError('Unknown multiplication fact');
  const text = digits(answer);
  const correct = /^\d{1,3}$/.test(text) && Number(text) === fact.answer;
  const fast = correct && !assisted && Number.isFinite(elapsedMs) && elapsedMs >= 200 &&
    elapsedMs <= timesThreshold(fact.answer, extraMs);
  return {correct, fast, assisted:Boolean(assisted)};
}

// Keep the earliest and latest witnesses in each of the first and last four
// occupied half-days. Three half-days can intersect a rolling 24-hour window.
// This retains the early spacing evidence and recent recovery checks for a
// lifetime of practice, without storing a child's submitted answers.
function stamps(values) {
  const buckets = new Map();
  for (const at of values.filter(validAt)) {
    const key = Math.floor(at / (12 * HOUR)), pair = buckets.get(key) || [at,at];
    buckets.set(key, [Math.min(at,pair[0]), Math.max(at,pair[1])]);
  }
  const keys = [...buckets.keys()].sort((a,b) => a-b);
  const keep = [...new Set([...keys.slice(0,4), ...keys.slice(-4)])];
  return [...new Set(keep.flatMap(k => buckets.get(k)))].sort((a,b) => a-b);
}

// An already-issued certificate keeps its actual witness times, including
// after those half-days age out of the recent working set.
function certificate(value) {
  if (!Array.isArray(value) || value.length > 3 || !value.every(validAt)) return [];
  if (value.length >= 2 && value[1] - value[0] < DAY) return [];
  if (value.length === 3 && value[2] - value[1] < 3 * DAY) return [];
  return value;
}
function bestCert(l, r) {
  if (l.length !== r.length) return l.length > r.length ? l : r;
  // Earliest completion first. Deterministic through associative multi-device merges.
  for (let i = l.length - 1; i >= 0; i--) if (l[i] !== r[i]) return l[i] < r[i] ? l : r;
  return l;
}
function chain(times) {
  if (!times.length) return [];
  const first = times[0], second = times.find(at => at - first >= DAY);
  if (second === undefined) return [first];
  const third = times.find(at => at - second >= 3 * DAY);
  return third === undefined ? [first,second] : [first,second,third];
}

// 0 is a miss, 1 is helped, 2 is correct but measured slowly, 3 is fast
// rehearsal, 4 is correct with no valid clock and 5 is cold, fast recall.
function recentAttempts(records) {
  const byPrompt = new Map();
  for (const entry of records) {
    if (!Array.isArray(entry) || entry.length !== 3) continue;
    const [at,id,kind] = entry;
    if (!validAt(at) || !validId(id) || !Number.isInteger(kind) || kind < 0 || kind > 5) continue;
    const previous = byPrompt.get(id);
    // The prompt's original opening time is immutable. If two offline copies
    // answer at that instant, the less confident outcome gets the review.
    if (!previous || at < previous[0] || (at === previous[0] && kind < previous[2])) byPrompt.set(id,[at,id,kind]);
  }
  return [...byPrompt.values()].sort(order).slice(-recentLimit);
}
function mergeFact(records) {
  const times = stamps(records.flatMap(r => Array.isArray(r?.stamps) ? r.stamps : []));
  const recent = recentAttempts(records.flatMap(r => Array.isArray(r?.recent) ? r.recent : []));
  const cert = records.map(r => certificate(r?.cert)).reduce(bestCert, []);
  const known = records.some(r => r?.known === true);
  const setback = Math.max(0, ...records.map(r => validAt(r?.setback) ? r.setback : 0));
  return {known, stamps:times, cert:[...cert], recent, setback};
}

export function mergeTimes(...docs) {
  const facts = {};
  for (const {id} of timesFacts) {
    const records = docs.map(doc => doc?.facts?.[id]).filter(r => r && typeof r === 'object');
    if (records.length) facts[id] = mergeFact(records);
  }
  return {version:1, facts};
}

function lastAt(record) { return record?.recent?.at(-1)?.[0] || 0; }
function evidence(record) {
  const times = [...new Set([...record.stamps, ...record.cert])].sort((a,b) => a-b);
  const observed = chain(times);
  const proof = bestCert(observed, record.cert);
  const repair = record.setback ? chain(times.filter(at => at - record.setback >= COLD_GAP)) : [];
  const needsRepair = record.setback > 0 && repair.length < 2;
  const retained = proof.length === 3 && !needsRepair;
  const stage = proof.length === 3 && !retained ? 3 : proof.length ? proof.length + 1 : Number(record.known);
  const earned = proof.length ? proof.length + 1 : Number(record.known);
  return {stage, earned, proof, retained, needsRepair, repair};
}

export function advanceTimes(doc, event) {
  const {id, attemptId, at} = event;
  const fact = byId.get(id);
  if (!fact || !validId(attemptId) || !validAt(at)) throw new TypeError('Invalid multiplication retrieval');
  const next = mergeTimes(doc), r = next.facts[id] || mergeFact([]);
  if (r.recent.some(item => item[1] === attemptId)) return next;
  // A retried old save which has already fallen out of the bounded suffix
  // cannot be a fresh submission. The owning draft also rejects closed turns.
  if (r.recent.length === recentLimit && order([at,attemptId], r.recent[0]) <= 0) return next;
  const {correct, fast, assisted} = timesOutcome(event);
  const previous = Math.max(lastAt(r), lastAt(next.facts[fact.b + 'x' + fact.a]));
  const cold = fast && (!previous || at - previous >= COLD_GAP);
  const timed = Number.isFinite(event.elapsedMs) && event.elapsedMs >= 200;
  const kind = assisted ? 1 : !correct ? 0 : cold ? 5 : fast ? 3 : timed ? 2 : 4;
  r.recent = recentAttempts([...r.recent, [at,attemptId,kind]]);
  if (correct && !assisted) r.known = true;
  if (kind === 0 || kind === 2) r.setback = Math.max(r.setback, at);
  if (cold) r.stamps = stamps([...r.stamps, at]);
  const info = evidence(r);
  const earned = info.retained ? info.proof : info.proof.slice(0,2);
  r.cert = bestCert(r.cert,earned);
  next.facts[id] = r;
  return next;
}

function summaryCell(fact, r, now) {
  const state = evidence(r);
  const last = r.recent.at(-1), seen = lastAt(r);
  let dueAt = 0;
  if (state.stage === 4) dueAt = Math.max(...r.stamps, ...r.cert) + 14 * DAY;
  else if (state.stage === 3 && state.proof.length === 3 && state.needsRepair)
    dueAt = state.repair.length ? state.repair[0] + DAY : r.setback + COLD_GAP;
  else if (state.stage === 3) dueAt = state.proof[1] + 3 * DAY;
  else if (state.stage === 2) dueAt = state.proof[0] + DAY;
  else if (seen) dueAt = seen + COLD_GAP;
  const lastOutcome = last ? ['miss','assisted','slow','rehearsal','untimed','fast'][last[2]] : null;
  const reinforce = !!last && last[2] <= 2;
  return {...fact, stage:state.stage, earned:state.earned, label:labels[state.stage], attempts:r.recent.length,
    lastAt:seen, dueAt, due:seen > 0 && now >= dueAt, lastOutcome, reinforce};
}

export function timesSummary(doc, now = Date.now()) {
  const {facts} = mergeTimes(doc), cells = {};
  let score = 0, mastered = 0, known = 0, fast = 0;
  for (const fact of timesFacts) {
    const c = cells[fact.id] = summaryCell(fact, facts[fact.id] || mergeFact([]), now);
    if (c.stage === 4) mastered++;
    if (c.earned >= 1) known++;
    if (c.earned >= 2) fast++;
    score += points[c.stage];
  }
  const percent = mastered === 100 ? 100 : score ? Math.max(1, Math.min(99, Math.round(score / 100))) : 0;
  return {percent, mastered, known, fast, total:100, cells};
}
export function timesPeaks(doc) {
  const peaks = {known:0, fast:0, retained:0};
  // The header reads awards on every route, including accounts with no drill history.
  for (const [id, raw] of Object.entries(doc?.facts || {})) {
    if (!byId.has(id)) continue;
    const {earned} = evidence(mergeFact([raw]));
    if (earned >= 1) peaks.known++;
    if (earned >= 2) peaks.fast++;
    if (earned === 4) peaks.retained++;
  }
  return peaks;
}

const pairKey = f => Math.min(f.a,f.b) + 'x' + Math.max(f.a,f.b);
function weightedPick(pool, weight, random) {
  const weights = pool.map(weight);
  let cursor = random() * weights.reduce((a,b) => a+b,0);
  for (let i=0;i<pool.length;i++) {
    cursor -= weights[i];
    if (cursor < 0) return pool[i];
  }
  return pool.at(-1);
}
export function pickTimesFact(doc, {row=0, recent=[], responses=[], reinforceId, turn=0, now=Date.now(), random=Math.random} = {}) {
  if (!Number.isInteger(row) || row < 0 || row > 10) throw new RangeError('Invalid multiplication row');
  const grid = timesSummary(doc,now);
  const supplied = recent.map(id => byId.get(id)).filter(Boolean).map(pairKey);
  const previous = Object.values(grid.cells).filter(c => c.lastAt).sort((a,b) => b.lastAt-a.lastAt).map(pairKey);
  const blocked = new Set([...new Set([...supplied.reverse(), ...previous])].slice(0,3));
  const candidates = timesFacts.filter(f => (!row || f.a === row) && !blocked.has(pairKey(f)));
  // A missed transmission comes back once, after three intervening products.
  // The regular scheduler then takes over so a sticky fact cannot monopolize a round.
  for (let i=0; i+3 < responses.length; i++) {
    const earlier = responses[i];
    if (earlier.correct || responses.slice(i+1).some(a => a.id === earlier.id)) continue;
    const retry = candidates.find(f=>f.id===earlier.id);
    if (retry) return retry;
  }
  if (reinforceId && responses.length >= 3 && !responses.some(a=>a.id===reinforceId)) {
    const target = candidates.find(f=>f.id===reinforceId);
    if (target) return target;
  }
  const answered = new Set(responses.map(a => byId.get(a.id)).filter(Boolean).map(pairKey));
  const otherProducts = candidates.filter(f => !answered.has(pairKey(f)));
  const available = otherProducts.length ? otherProducts : candidates;
  const c = f => grid.cells[f.id];
  const pools = {
    review:available.filter(f => c(f).due && c(f).stage >= 2),
    new:available.filter(f => !c(f).lastAt),
    repair:available.filter(f => c(f).lastAt && (c(f).reinforce || c(f).stage < 2)),
  };
  const plan = [['review','new','repair'], ['new','repair','review'], ['repair','review','new']];
  for (const lane of plan[Math.abs(Math.trunc(turn) || 0) % plan.length]) {
    if (!pools[lane].length) continue;
    if (lane === 'review') return weightedPick(pools.review, f => 1 + Math.min(10,(now-c(f).dueAt)/DAY),random);
    if (lane === 'repair') return weightedPick(pools.repair, f => c(f).lastOutcome === 'miss' ? 4 : 1,random);
    // Early invitations include familiar 1, 2, 5 and 10 families; as the map
    // fills, the weighting disappears. Every unseen factor stays eligible.
    const familiar = n => [1,2,5,10].includes(n);
    if (!row && responses.length && grid.known < 15) {
      // Early mixed rounds sample the full table, including middle and upper
      // factors, so a fluent new pupil need not wade through six easy facts.
      const band = f => familiar(f.a) || familiar(f.b) ? 1 : Math.min(f.a,f.b) <= 4 ? 2 : 3;
      const targetBand = [1,2,3,1,2,3][turn % 6];
      const sample = pools.new.filter(f => band(f) === targetBand);
      if (sample.length) return weightedPick(sample, () => 1, random);
    }
    return weightedPick(pools.new, f => grid.known < 15 && (familiar(f.a) || familiar(f.b)) ? 3 : 1, random);
  }
  // When a selected row has no due checks, rehearse the least advanced facts
  // first. Rotate equal candidates by their oldest encounter.
  const sorted = [...available].sort((a,b) => c(a).stage - c(b).stage || c(a).lastAt - c(b).lastAt);
  const lowest = sorted.filter(f => c(f).stage === c(sorted[0]).stage).slice(0,3);
  return weightedPick(lowest, () => 1, random);
}
