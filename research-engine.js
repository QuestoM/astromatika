import { recordedOrder } from './research-narration.js';
import { recordAttempt, reviewPriority } from './mastery.js';
import { bestCorrect, correctCount } from './research-score.js';
import { domains } from './research-tracks.js';

export function readResearch(raw = {}) {
  const s = raw?.version === 1 ? raw : {};
  const runs = { ...s.runs };
  for (const [mode, run] of Object.entries(runs)) {
    if (run?.current?.phase === 'model')
      runs[mode] = { ...run, current: { ...run.current, phase: 'question' } };
  }
  return {
    version: 1,
    draws: s.draws || {},
    revisits: s.revisits || {},
    pairs: s.pairs || {},
    scenes: s.scenes || {},
    skills: s.skills || {},
    due: s.due || {},
    taught: s.taught || {},
    runs,
    last: s.last || {},
    stats: s.stats || {},
    ...(s.units && { units: s.units }),
    ...(s.clockDial && { clockDial: s.clockDial }),
    tick: s.tick || 0,
    answers: s.answers || 0,
  };
}
const pick = (items, random) => items[Math.floor(random() * items.length)];
const prefer = (items, test) => {
  const selected = items.filter(test);
  return selected.length ? selected : items;
};
function least(items, value) {
  const min = Math.min(...items.map(value));
  return items.filter((x) => value(x) === min);
}
function shuffled(values, random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function questionIndex(banks) {
  const byId = new Map(),
    byDomain = {},
    variants = {};
  for (const [domain, bank] of Object.entries(banks)) {
    if (bank.variant) variants[domain] = bank.variant;
    byDomain[domain] = bank.items.map((item) => {
      const key = domain + '/' + item.id,
        family = domain + '/' + item.family;
      const q = {
        ...item,
        domain,
        key,
        skill: family,
        group: domain + '/' + (item.variantGroup || item.scene || item.id),
      };
      if (byId.has(key)) throw Error('Duplicate question ' + key);
      byId.set(key, q);
      return q;
    });
  }
  return { byId, byDomain, variants };
}
export function presented(index, record) {
  const q = index.byId.get(record?.key);
  const vary = q && !q.instruction && index.variants[q.domain];
  return vary && record.variant ? { ...q, ...vary(q.id, record.variant) } : q;
}
function pairKeys(q) {
  if (!q.pair) return [];
  const norm = (words) =>
    words
      .map((x) =>
        x
          .normalize('NFD')
          .replace(/[\u0591-\u05c7]/g, '')
          .trim(),
      )
      .sort()
      .join('|');
  return [norm(q.pair), norm(q.choices[q.answer].split(/\s+[—–]\s+/))];
}
function evidence(s, key) {
  return s.skills[key] || { attempts: 0, clean: 0, counts: {}, proof: {} };
}
function levelFor(s, key) {
  const e = evidence(s, key);
  return [1, 2, 3].find((l) => (e.counts[l] || 0) < 2) || 3;
}
function familyPair(s, items, random) {
  const families = [...new Set(items.map((q) => q.skill))];
  const recent = s.last[items[0].domain]?.focus || [];
  const weak = families.filter((f) => s.due[f]);
  const pool = weak.length ? weak : prefer(families, (f) => !recent.includes(f));
  const a = pick(
    least(pool, (f) => evidence(s, f).attempts),
    random,
  );
  const rest = families.filter((f) => f !== a);
  if (!rest.length) return [a];
  const b = pick(
    least(
      prefer(rest, (f) => !recent.includes(f)),
      (f) => evidence(s, f).attempts,
    ),
    random,
  );
  return [a, b];
}
function itinerary(mode, count, random) {
  if (mode !== 'expedition') return Array(count).fill(mode);
  const order = [];
  while (order.length < count) {
    const block = shuffled(domains, random);
    if (block[0] === order.at(-1)) [block[0], block[1]] = [block[1], block[0]];
    order.push(...block);
  }
  return order.slice(0, count);
}
export function startFlight(s, mode, banks, random = Math.random, selection = '') {
  if (s.runs[mode]) return s.runs[mode];
  const size = mode === 'expedition' ? 20 : 5;
  const chosen = mode !== 'expedition' && banks.byDomain[mode].some((q) => q.skill === selection);
  const run = {
    id: globalThis.crypto?.randomUUID?.() || String(Date.now()) + random(),
    mode,
    size,
    index: 0,
    order: itinerary(mode, size, random),
    focus: mode === 'expedition' ? [] : chosen ? [selection] : familyPair(s, banks.byDomain[mode], random),
    ...(mode === 'expedition' && selection !== 'challenge' ? { adaptive: true } : {}),
    results: [],
    current: null,
  };
  s.runs[mode] = run;
  drawQuestion(s, run, banks, random);
  return run;
}
function drawQuestion(s, run, banks, random) {
  const domain = run.order[run.index],
    mixed = run.mode === 'expedition';
  const prior = run.results.map((r) => banks.byId.get(r.key)).filter(Boolean);
  const already = new Set(prior.map((q) => q.key));
  const currentFamily = prior.at(-1)?.skill;
  const selectedSkill = !mixed && run.focus.length === 1 ? run.focus[0] : null;
  const available = selectedSkill
    ? banks.byDomain[domain].filter((q) => q.skill === selectedSkill)
    : banks.byDomain[domain];
  let pool = prefer(available, (q) => !already.has(q.key));
  if (available.some(q => q.lesson)) {
    // After one intervening question, use a taught word in a new dispatch.
    const practice = run.index >= 2 && run.index % 2 === 0;
    pool = prefer(pool, q => practice
      ? q.transfer && s.taught[q.group] && q.group !== prior.at(-1)?.group
      : !q.transfer);
  }
  const ready = Object.keys(s.due).filter(
    (f) => f.startsWith(domain + '/') && (!selectedSkill || f === selectedSkill) && s.due[f].after <= s.answers,
  );
  let review = null;
  if (ready.length && !mixed && [2, 4].includes(run.index)) {
    review = pick(
      least(ready, (f) => -reviewPriority(evidence(s, f))),
      random,
    );
    const level = Math.min(s.due[review].level, levelFor(s, review));
    pool = prefer(
      pool,
      (q) => q.skill === review && q.level === level && q.group !== s.due[review].group,
    );
  } else if (!mixed || run.adaptive) {
    pool = prefer(pool, (q) => q.level <= levelFor(s, q.skill));
    pool = prefer(pool, (q) => !s.due[q.skill] || s.due[q.skill].after <= s.answers);
  }
  // In a chosen topic, don't fall back to the easiest level merely
  // because its questions have never been played. Reviews still take priority.
  if (selectedSkill && !review) pool = prefer(pool, q => q.level === levelFor(s, selectedSkill));
  // Different IDs protect a round, and shared exposure spans both short flights and the mixed challenge.
  const preceding = new Set((s.last[run.mode]?.results || []).map((r) => r.key));
  pool = prefer(pool, (q) => !preceding.has(q.key));
  pool = prefer(pool, (q) => !s.draws[q.key]);
  if (!mixed && !review) pool = prefer(pool, (q) => run.focus.includes(q.skill));
  if (!review) pool = prefer(pool, (q) => q.skill !== currentFamily);
  if (!mixed && !review && [0, 3].includes(run.index))
    pool = least(pool, (q) => evidence(s, q.skill).attempts);
  if (domain === 'analogies') {
    const latest = prior.slice(-2).flatMap(pairKeys);
    pool = prefer(pool, (q) => pairKeys(q).every((key) => !latest.includes(key)));
  }
  const familyVisits = prior.reduce((acc, q) => ((acc[q.skill] = (acc[q.skill] || 0) + 1), acc), {});
  if (!review) pool = least(pool, (q) => familyVisits[q.skill] || 0);
  const desiredMixed = 1 + (prior.filter((q) => q.domain === domain).length % 3);
  pool = prefer(pool, (q) => q.level === (mixed && !run.adaptive ? desiredMixed : levelFor(s, q.skill)));
  // Distinct narrative frames precede mere numerical variations. Old frames return least recently first.
  if (domain === 'analogies')
    pool = least(pool, (q) => Math.max(0, ...pairKeys(q).map((key) => s.pairs[key] || 0)));
  pool = least(pool, (q) => s.scenes[q.group] || 0);
  pool = least(pool, (q) => s.draws[q.key] || 0);
  const q = pick(pool, random);
  run.current = {
    key: q.key,
    variant: s.revisits[q.key] || 0,
    order: recordedOrder(q) || shuffled([0, 1, 2, 3], random),
    phase: 'question',
    hinted: false,
  };
  s.revisits[q.key] = run.current.variant + 1;
  s.draws[q.key] = s.scenes[q.group] = ++s.tick;
  for (const key of pairKeys(q)) s.pairs[key] = s.tick;
}
export function revealHint(run) {
  if (run.current?.phase !== 'question') return false;
  run.current.hinted = true;
  return true;
}
export function answerQuestion(s, run, index, choice) {
  const c = run.current;
  if (c?.phase !== 'question' || !Number.isInteger(choice) || !c.order.includes(choice)) return false;
  const q = presented(index, c),
    correct = choice === q.answer,
    assisted = c.guided || c.hinted;
  const e = evidence(s, q.skill);
  e.attempts++;
  if (correct && !assisted) e.clean++;
  const lvl = q.level,
    proof = [...(e.proof[lvl] || [])];
  if (!correct && (e.counts[lvl] || 0) < 2) {
    if (proof.length) proof.pop();
    e.counts = recordAttempt(e.counts, lvl, 'incorrect', 2);
  } else if (correct && !assisted && !proof.includes(q.group) && proof.length < 2) {
    proof.push(q.group);
    e.counts = recordAttempt(e.counts, lvl, 'independent-correct', 2);
  }
  e.proof[lvl] = proof;
  s.skills[q.skill] = e;
  // Feedback after the choice teaches the item before it appears in a transfer task.
  s.taught[q.lesson ? q.group : q.skill] = true;
  s.answers++;
  if (!correct || assisted)
    s.due[q.skill] = {
      level: lvl,
      after: s.answers + 1,
      group: q.group,
      misses: correct && !c.hinted ? 0 : (s.due[q.skill]?.misses || 0) + 1,
    };
  else if (
    s.due[q.skill]?.level === lvl &&
    s.due[q.skill].group !== q.group &&
    s.due[q.skill].after < s.answers
  )
    delete s.due[q.skill];
  c.phase = 'feedback';
  c.choice = choice;
  c.correct = correct;
  run.results.push({ key: q.key, variant: c.variant, choice, correct, assisted });
  return true;
}
export function nextQuestion(s, run, banks, random = Math.random) {
  if (run.current?.phase !== 'feedback') return false;
  run.index++;
  if (run.index === run.size) {
    const clean = run.results.filter((r) => r.correct && !r.assisted).length;
    const stats = s.stats[run.mode] || { rounds: 0, best: 0 };
    s.stats[run.mode] = {
      rounds: stats.rounds + 1,
      best: Math.max(stats.best, clean),
      bestCorrect: Math.max(bestCorrect(s, run.mode), correctCount(run)),
    };
    s.last[run.mode] = { id: run.id, results: run.results, focus: run.focus, clean };
    delete s.runs[run.mode];
    return true;
  }
  drawQuestion(s, run, banks, random);
  return true;
}
