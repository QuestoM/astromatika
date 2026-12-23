import { mergeWorkshop, workshops } from './workshop-progress.js';
// Inputs are decoded JSON snapshots. The base is the last mutually acknowledged
// snapshot, never just the last local read. This module has no storage or network side effects.
import { progressObject as obj, progressKeys as keys, copyProgress as copy, progressSignature as signature } from './progress-snapshot.js';
import { reviewDue, wordCounts } from './vocabulary-engine.js';
import { mergeComicProgress } from './comic-progress.js';
import { mergeDialogueProgress } from './dialogue-progress.js';
import { mergeMind } from './mind-progress.js';
import { mergeBody } from './body-progress.js';
import { mergeTimesProgress } from './times-progress.js';
import { mergeFive } from './five-progress.js';
import { mergeKnowledge } from './knowledge-progress.js';
import { foundIds } from './secret-progress.js';
import { bestCorrect } from './research-score.js';
import { foundationPhases } from './morse-intro.js';
import { lessonPhases } from './science-engine.js';

const domainNames = ['progress', 'morse', 'typing', 'research', 'physics', 'astronomy', 'vocabulary', 'station', 'secrets', 'knowledge', 'five', 'times', 'comics', 'dialogue', 'mind', 'body', 'market', 'rover'];
export const PROGRESS_KEYS = Object.freeze(domainNames.map((name) => 'astromatika.' + name + '.v1'));
const list = (v) => (Array.isArray(v) ? v : []);
const n = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
const max = (...values) => Math.max(...values.map(n));
const existing = (v) => v != null;
const same = (a, b) => a === b || signature(a) === signature(b);
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function preferred(a, b, rank) {
  if (!existing(a)) return b;
  if (!existing(b)) return a;
  const left = rank?.(a) || [],
    right = rank?.(b) || [];
  for (let i = 0; i < left.length; i++) {
    const c = compare(left[i], right[i]);
    if (c) return c > 0 ? a : b;
  }
  return signature(a) >= signature(b) ? a : b;
}
function choose(base, l, r, guest, rank) {
  if (same(l, r)) return l;
  if (!guest) {
    if (same(l, base)) return r;
    if (same(r, base)) return l;
  }
  if (guest && existing(r)) return r;
  return preferred(l, r, rank);
}
function maps(b, l, r, fn) {
  return Object.fromEntries(
    keys(b, l, r)
      .map((k) => [k, fn(b?.[k], l?.[k], r?.[k], k)])
      .filter(([, v]) => v !== undefined),
  );
}
const fields = (b, l, r, guest) => maps(b, l, r, (bv, lv, rv) => choose(bv, lv, rv, guest));
const counters = (b, l, r) => maps(b, l, r, (bv, lv, rv) => max(bv, lv, rv));
const set = (...arrays) => [...new Set(arrays.flatMap(list))].sort((a, b) => compare(a, b));
const flags = (...dicts) =>
  Object.fromEntries(
    keys(...dicts)
      .filter((k) => dicts.some((d) => d?.[k] === true))
      .map((k) => [k, true]),
  );
const survived = (b, l, r, guest) =>
  guest
    ? set(l, r)
    : set(l, r).filter((k) => !list(b).includes(k) || (list(l).includes(k) && list(r).includes(k)));

// Atomic checkpoints. Finishing or abandoning a shared draft beats a later
// checkpoint of that same draft. A new attempt can legitimately replace it.
function draft(b, l, r, guest, id, rank) {
  if (!guest && b) {
    if (!l && (!r || id(r) === id(b))) return undefined;
    if (!r && (!l || id(l) === id(b))) return undefined;
    if (l && r && id(l) !== id(r)) {
      if (id(l) === id(b)) return r;
      if (id(r) === id(b)) return l;
    }
  }
  if (!l || !r) return l || r;
  if (id(l) === id(r)) return preferred(l, r, rank);
  return choose(b, l, r, guest);
}

function validAward(v) {
  return (
    v && ['exam', 'practice', 'daily'].includes(v.mode) && Number.isSafeInteger(v.score) && v.score >= 0
  );
}
function awardTotals(awards) {
  const entries = Object.values(awards || {}).filter(validAward);
  return {
    xp: entries.reduce((sum, a) => sum + a.score, 0),
    missions: entries.length,
    exams: entries.filter((a) => a.mode === 'exam').length,
  };
}
function mergeMath(b, l, r, guest) {
  const out = fields(b, l, r, guest);
  const awards = maps(b.awards, l.awards, r.awards, (bv, lv, rv) => {
    // One flight ID is one award. Preserve its entire receipt, including the score.
    return [bv, lv, rv]
      .filter(validAward)
      .reduce((a, v) => preferred(a, v, (x) => [x.score]), undefined);
  });
  const totals = awardTotals(awards),
    common = awardTotals(b.awards),
    docs = [b, l, r];
  // Published practice flights always complete five correct answers (50 XP).
  // Distinct newly completed levels prove distinct legacy flights even when
  // older clients left no receipt. Do not infer points from inconsistent saves.
  const practiceAwards = Object.values(awards).filter((a) => a.mode === 'practice');
  const covered = new Set(practiceAwards.map((a) => a.levelKey));
  const levels = new Set();
  for (const s of [l, r]) {
    const successful = Object.keys(obj(s.completed)).filter(
      (k) => /^[0-3]-[0-5](?:-field)?$/.test(k) && s.completed[k] === true,
    );
    if (covered.has(undefined) || n(s.xp) < successful.length * 50 || n(s.missions) < successful.length)
      continue;
    for (const k of successful) if (!b.completed?.[k] && !covered.has(k)) levels.add(k);
  }
  for (const key of ['missions', 'exams', 'xp']) {
    // The acknowledged legacy balance predates all new receipts. With no
    // ancestor, a guest's old unreceipted total may already include a flight
    // identified by the account: adding both sides here would award it twice.
    const legacyBase = Math.max(0, n(b[key]) - common[key]);
    const identifiableLegacy = key === 'xp' ? 50 * levels.size : key === 'missions' ? levels.size : 0;
    out[key] = Math.max(legacyBase + totals[key] + identifiableLegacy, ...docs.map((s) => n(s[key])));
  }
  out.awards = awards;
  out.completed = flags(b.completed, l.completed, r.completed);
  out.dailyDate =
    [b.dailyDate, l.dailyDate, r.dailyDate]
      .filter((v) => typeof v === 'string')
      .sort()
      .at(-1) || '';
  for (const a of Object.values(awards)) {
    if (a.mode === 'practice' && /^[0-3]-[0-5](?:-field)?$/.test(a.levelKey)) out.completed[a.levelKey] = true;
    if (a.mode === 'daily' && typeof a.day === 'string' && a.day > out.dailyDate) out.dailyDate = a.day;
  }
  out.drafts = maps(b.drafts, l.drafts, r.drafts, (bv, lv, rv, k) => {
    const id = (x) => x.id || 'legacy-' + k + '-' + x.seed;
    const candidate = draft(bv, lv, rv, guest, id, (x) => [
      n(x.index),
      list(x.history).length,
      n(x.updatedAt),
    ]);
    if (!candidate || awards[id(candidate)]) return undefined;
    if (guest && candidate === lv && !rv && k !== 'daily' && !l.completed?.[k] && r.completed?.[k])
      return undefined;
    return candidate;
  });
  const previous = choose(b.lastMission, l.lastMission, r.lastMission, guest);
  out.lastMission =
    keys(out.drafts)
      .filter((k) => k !== 'daily' || docs.some((s) => s.lastMission === 'daily'))
      .sort(
        (a, d) =>
          n(out.drafts[d].updatedAt) - n(out.drafts[a].updatedAt) ||
          Number(d === previous) - Number(a === previous) ||
          compare(a, d),
      )[0] || null;
  return out;
}

function mergeTyping(b, l, r, guest) {
  const out = fields(b, l, r, guest),
    passed = set(b.passed, l.passed, r.passed).filter((i) => Number.isInteger(i) && i >= 0 && i < 8);
  out.passed = passed;
  if ([b, l, r].some((s) => Array.isArray(s.practiced)))
    out.practiced = set(b.practiced, l.practiced, r.practiced).filter(
      (i) => Number.isInteger(i) && i >= 0 && i < 8,
    );
  out.best = max(b.best, l.best, r.best);
  out.completed = Math.min(8, max(passed.length, b.completed, l.completed, r.completed));
  const first = Array.from({ length: 8 }, (_, i) => i).find((i) => !passed.includes(i));
  out.level = first === undefined ? 8 : first + 1;
  const id = (x) => signature([x.stage, x.mode, x.lines]);
  let run = draft(b.run, l.run, r.run, guest, id, (x) => [
    n(x.line),
    n(x.pos),
    n(x.errors),
    n(x.touchCount),
  ]);
  if (
    run?.mode === 'check' &&
    passed.includes(run.stage) &&
    ![l, r].some((s) => s.run && id(s.run) === id(run) && list(s.passed).includes(run.stage))
  )
    run = null;
  if (run && l.run && r.run && id(l.run) === id(r.run)) {
    run = {
      ...run,
      errors: max(l.run.errors, r.run.errors),
      touchCount: max(l.run.touchCount, r.run.touchCount),
      ms: Math.max(Number(l.run.ms) || 0, Number(r.run.ms) || 0),
    };
  }
  out.run = run || null;
  if (run) out.selected = run.stage;
  out.weak = maps(b.weak, l.weak, r.weak, (bv, lv, rv) => choose(bv, lv, rv, guest, (v) => [n(v)]));
  const checks = [];
  for (
    let i = 0;
    i < Math.max(list(b.checks).length, list(l.checks).length, list(r.checks).length);
    i++
  ) {
    checks.push(choose(b.checks?.[i], l.checks?.[i], r.checks?.[i], guest) || []);
  }
  out.checks = checks;
  return out;
}

function directionEvidence(b = {}, l = {}, r = {}, modes = []) {
  const out = counters(b, l, r);
  const identified = (s) => modes.reduce((total, k) => total + n(s[k]), 0);
  const legacy = Math.max(0, ...[b, l, r].map((s) => n(s.clean) - identified(s)));
  out.clean = legacy + identified(out);
  out.attempts = out.clean + Math.max(0, ...[b, l, r].map((s) => n(s.attempts) - n(s.clean)));
  return out;
}

// A failed independent trial can reopen a criterion. Concurrent opposite
// changes keep the need for practice. Separate attempts of one unlabelled
// pattern cannot prove two independent confirmations.
function confirmations(b, l, r, guest) {
  if (guest) return max(l, r);
  const base = n(b),
    left = l === undefined ? base : n(l),
    right = r === undefined ? base : n(r);
  if (left === base) return right;
  if (right === base) return left;
  return Math.min(left, right) < base ? Math.min(left, right) : Math.max(left, right);
}
function mergeFoundation(b = {}, l = {}, r = {}, guest) {
  const rank = (s) => [n(s.step), n(s.variant)];
  if (!keys(l).length) l = b;
  if (!keys(r).length) r = b;
  const winner = (!keys(r).length ? l : !keys(l).length ? r : choose(b, l, r, guest, rank)) || {};
  // A replay starts at zero with the previous completed history archived.
  // Never transfer the archived run's confirmations into the replay.
  const replay = (s) => !!s.lastCompleted && s.finished === false;
  const generation = (s) => (replay(s) ? signature(s.lastCompleted) : 'initial');
  const compatible = [b, l, r].map((s) => (generation(s) === generation(winner) ? s : {}));
  const [base, left, right] = compatible;
  const result = {
    ...winner,
    started: !!(b.started || l.started || r.started),
    completed: !!(b.completed || l.completed || r.completed),
  };
  const history = maps(base.history, left.history, right.history, (bv = {}, lv = {}, rv = {}) => ({
    counts: maps(bv.counts, lv.counts, rv.counts, (x, y, z) => confirmations(x, y, z, guest)),
    evidence: counters(bv.evidence, lv.evidence, rv.evidence),
    modelled: set(bv.modelled, lv.modelled, rv.modelled),
  }));
  result.history = history;
  const step = foundationPhases.findIndex(
    (p) => !p.patterns.every((k) => n(history[p.id]?.counts?.[k]) >= p.goal),
  );
  result.finished = step === -1;
  result.step = result.finished ? foundationPhases.length - 1 : step;
  if (result.finished) {
    result.completed = true;
    result.lastCompleted = history;
  } else if (!result.lastCompleted)
    result.lastCompleted = choose(b.lastCompleted, l.lastCompleted, r.lastCompleted, guest);
  const phase = foundationPhases[result.step],
    target = result.target;
  if (
    !result.finished &&
    (!phase.patterns.includes(target) || n(history[phase.id]?.counts?.[target]) >= phase.goal)
  ) {
    result.target = phase.patterns.find((k) => n(history[phase.id]?.counts?.[k]) < phase.goal);
    result.coach = true;
  }
  return result;
}

function mergeMorse(b, l, r, guest) {
  const out = fields(b, l, r, guest);
  out.completed = set(b.completed, l.completed, r.completed).filter(
    (i) => Number.isInteger(i) && i >= 0 && i < 6,
  );
  if ([b, l, r].some((s) => Array.isArray(s.deliveries)))
    out.deliveries = set(b.deliveries, l.deliveries, r.deliveries).filter(
      (id) => typeof id === 'string' && /^[0-5]-[0-2]$/.test(id),
    );
  out.certified = !!(b.certified || l.certified || r.certified);
  const credential = (s) =>
    s.certified && typeof s.credential === 'string' && s.credential ? s.credential : undefined;
  out.credential =
    choose(credential(b), credential(l), credential(r), guest) ||
    credential(b) ||
    credential(r) ||
    credential(l) ||
    '';
  if ([b, l, r].some((s) => keys(s.foundation).length))
    out.foundation = mergeFoundation(b.foundation, l.foundation, r.foundation, guest);
  out.xp = out.completed.length * 40 + Number(out.certified) * 100;
  out.percent = Math.round((100 * (out.completed.length + Number(out.certified))) / 7);
  out.evidence = maps(b.evidence, l.evidence, r.evidence, (bv = {}, lv = {}, rv = {}) => {
    const e = counters(bv, lv, rv);
    e.receive = directionEvidence(bv.receive, lv.receive, rv.receive, ['audio', 'both', 'light']);
    e.send = directionEvidence(bv.send, lv.send, rv.send, ['key', 'symbols']);
    return e;
  });
  const slots = ['run', 'legacyRun', 'pausedCourse'];
  const id = (x) => signature([x.course, x.planVersion, x.total, x.channel, x.speed]);
  const rank = (x) => [n(x.done), n(x.mistakes), Number(!!x.pending)];
  for (const slot of slots) {
    let run = draft(b[slot], l[slot], r[slot], guest, id, rank);
    // Switching from the classic curriculum parks its exact checkpoint in a
    // different slot. A second device may since have advanced the old slot.
    if (run) {
      const lineage = id(run);
      const moved = slots.some((other) => other !== slot && b[other] && id(b[other]) === lineage);
      const candidates = (
        moved ? [l, r].flatMap((s) => slots.map((k) => s[k])) : [l[slot], r[slot]]
      ).filter((v) => v && id(v) === lineage);
      for (const other of candidates) run = preferred(run, other, rank);
      const peers = candidates.filter(
        (other) => same(other.queue, run.queue) && other.done === run.done,
      );
      if (peers.some((other) => other.assisted)) run = { ...run, assisted: true };
      const failed = peers.find((other) => other.pending && !other.pending.correct);
      if (failed) run = { ...run, pending: failed.pending };
      const earned = (s, course) => (course === 6 ? s.certified : list(s.completed).includes(course));
      if (
        earned(out, run.course) &&
        ![l, r].some((s) => s[slot] && id(s[slot]) === lineage && earned(s, run.course))
      )
        run = null;
    }
    out[slot] = run || null;
  }
  return out;
}

function researchProof(b = {}, l = {}, r = {}, guest) {
  const out = directionEvidence(b, l, r, []);
  out.proof = {};
  out.counts = {};
  for (const level of keys(b.proof, l.proof, r.proof, b.counts, l.counts, r.counts)) {
    const before = list(b.proof?.[level]);
    const proof = survived(before, l.proof?.[level] ?? before, r.proof?.[level] ?? before, guest);
    // The game keeps at most two *different* examples for each level.
    out.proof[level] = proof.slice(0, 2);
    const legacy = (s) => Math.max(0, n(s.counts?.[level]) - list(s.proof?.[level]).length);
    out.counts[level] = Math.min(
      2,
      out.proof[level].length + confirmations(legacy(b), legacy(l), legacy(r), guest),
    );
  }
  return out;
}

const phaseRank = (name, phases) => Math.max(0, phases.indexOf(name));
// Two devices may investigate different follow-ups on the same already answered question.
function retainExplorations(flight, snapshots) {
  if (!Array.isArray(flight.results)) return flight;
  const related = snapshots.filter(other => other && other.id === flight.id);
  const results = flight.results.map((entry, i) => {
    if (!entry || typeof entry !== 'object') return entry;
    let explorations = entry.explorations;
    for (const other of related) {
      const peer = other.results?.[i];
      if (!peer || peer.key !== entry.key || peer.variant !== entry.variant) continue;
      for (const [path, record] of Object.entries(peer.explorations || {})) {
        if (!['reason', 'transfer'].includes(path) || !record || typeof record !== 'object') continue;
        const current = explorations?.[path];
        if (!current || (!Number.isInteger(current.choice) && Number.isInteger(record.choice)))
          explorations = { ...explorations, [path]: record };
      }
    }
    return explorations ? { ...entry, explorations } : entry;
  });
  return { ...flight, results };
}
function mergeResearch(b, l, r, guest) {
  const out = fields(b, l, r, guest);
  out.version = 1;
  for (const k of ['draws', 'scenes', 'pairs', 'revisits']) out[k] = counters(b[k], l[k], r[k]);
  out.tick = max(b.tick, l.tick, r.tick);
  out.taught = flags(b.taught, l.taught, r.taught);
  if (b.clockDial || l.clockDial || r.clockDial)
    out.clockDial = choose(b.clockDial, l.clockDial ?? b.clockDial, r.clockDial ?? b.clockDial, guest, v => [n(v.at)]);
  if (b.units || l.units || r.units) {
    const checkpoints = maps(b.units?.topics, l.units?.topics, r.units?.topics, (bv, lv, rv) => ({
      ...choose(bv, lv ?? bv, rv ?? bv, guest, checkpoint => [n(checkpoint.revision)]),
      proofs: flags(bv?.proofs, lv?.proofs, rv?.proofs),
    }));
    out.units = {
      open: choose(b.units?.open, l.units ? l.units.open : b.units?.open,
        r.units ? r.units.open : b.units?.open, guest) || null,
      topics: checkpoints,
    };
  }
  out.skills = maps(b.skills, l.skills, r.skills, (bv, lv, rv) =>
    researchProof(bv, lv ?? bv, rv ?? bv, guest),
  );
  const sumAttempts = (s) => Object.values(obj(s.skills)).reduce((sum, e) => sum + n(e?.attempts), 0);
  out.answers = sumAttempts(out) + Math.max(0, ...[b, l, r].map((s) => n(s.answers) - sumAttempts(s)));
  out.due = maps(b.due, l.due, r.due, (bv, lv, rv) =>
    choose(bv, lv, rv, guest, (x) => [n(x.misses), n(x.after)]),
  );
  out.last = {};
  out.stats = {};
  out.runs = {};
  for (const mode of keys(b.stats, l.stats, r.stats, b.runs, l.runs, r.runs, b.last, l.last, r.last)) {
    const last = choose(b.last?.[mode], l.last?.[mode], r.last?.[mode], guest);
    const snapshots = [b, l, r].flatMap(s => [s.last?.[mode], s.runs?.[mode]]);
    if (last) out.last[mode] = retainExplorations(last, snapshots);
    const completedIds = new Set([b, l, r].map((s) => s.last?.[mode]?.id).filter(Boolean));
    const rank = (x) => [
      n(x.index),
      list(x.results).length,
      phaseRank(x.current?.phase, ['model', 'question', 'feedback']),
    ];
    let run = draft(b.runs?.[mode], l.runs?.[mode], r.runs?.[mode], guest, (x) => x.id, rank);
    if (run && !completedIds.has(run.id)) {
      const local = l.runs?.[mode],
        remote = r.runs?.[mode];
      if (
        local?.id === remote?.id &&
        local &&
        remote &&
        local.index === remote.index &&
        local.current?.key === remote.current?.key
      ) {
        // Keep one question/order/response together. A hint on either copy of
        // the unresolved question must survive resumption of the shared run.
        if (run.current?.phase !== 'feedback' && (local.current?.hinted || remote.current?.hinted))
          run = { ...run, current: { ...run.current, hinted: true } };
      }
      out.runs[mode] = retainExplorations(run, snapshots);
    }
    if (b.stats?.[mode] || l.stats?.[mode] || r.stats?.[mode]) {
      const base = n(b.stats?.[mode]?.rounds);
      const newIds = new Set(
        [l, r]
          .filter((s) => n(s.stats?.[mode]?.rounds) > base)
          .map((s) => s.last?.[mode]?.id)
          .filter((id) => id && id !== b.last?.[mode]?.id),
      );
      out.stats[mode] = {
        rounds: max(base + newIds.size, l.stats?.[mode]?.rounds, r.stats?.[mode]?.rounds),
        best: max(b.stats?.[mode]?.best, l.stats?.[mode]?.best, r.stats?.[mode]?.best),
        bestCorrect: max(...[b, l, r].map((s) => bestCorrect(s, mode))),
      };
    }
  }
  return out;
}

// Older science histories did not store flight IDs. Their last scored run can
// still identify the last row. Earlier unnamed rows are kept as one history,
// never added twice just because two devices downloaded them.
function observations(record) {
  const listCopy = list(record.history).slice();
  const last = listCopy.at(-1),
    run = record.run;
  if (last && !last.id && run?.scored && run.id && run.index === last.index)
    listCopy[listCopy.length - 1] = { ...last, id: run.id };
  const offset = Math.max(0, n(record.attempts) - listCopy.length);
  return listCopy.map((e, i) =>
    e?.id && !Number.isSafeInteger(e.sequence) ? { ...e, sequence: offset + i + 1 } : e,
  );
}
function conservativeScore(a, b) {
  if (a.correct !== b.correct) return a.correct ? b : a;
  if (a.assisted !== b.assisted) return a.assisted ? a : b;
  return preferred(a, b);
}
function mergeScene(b = {}, l = b, r = b, guest) {
  const out = fields(b, l, r, guest),
    before = n(b.attempts);
  // Keep the entire trial together. A partially adjusted instrument on another
  // device must not roll back a flag that the player already collected.
  if (b.target || l.target || r.target) {
    const rank = x => [n(x.best), n(x.updated)];
    const trial = choose(b.target, l.target, r.target, guest, rank);
    const best = max(b.target?.best, l.target?.best, r.target?.best);
    out.target = n(trial?.best) === best && trial ? trial :
      preferred(b.target, preferred(l.target, r.target, rank), rank);
  }
  const old = observations(b),
    lh = observations(l),
    rh = observations(r);
  const additions = (s, h) => h.slice(Math.max(0, h.length - Math.max(0, n(s.attempts) - before)));
  const la = additions(l, lh),
    ra = additions(r, rh);
  const receipts = new Map(),
    mixed = new Set();
  for (const e of [...old, ...la, ...ra])
    if (e?.id) {
      const previous = receipts.get(e.id);
      if (previous && (previous.correct !== e.correct || previous.assisted !== e.assisted))
        mixed.add(e.index);
      receipts.set(e.id, previous ? conservativeScore(previous, e) : e);
    }
  const knownBefore = new Set(old.map((e) => e?.id).filter(Boolean));
  const distinct = [...receipts.keys()].filter((id) => !knownBefore.has(id)).length;
  out.attempts = max(before + distinct, l.attempts, r.attempts);
  out.discoveries = max(n(b.discoveries) + distinct, l.discoveries, r.discoveries);
  const unnamed = preferred(
    la.filter((e) => !e?.id),
    ra.filter((e) => !e?.id),
    (a) => [a.length],
  );
  // Each scored receipt has its original sequence. This keeps the 32-row
  // compaction stable on CAS retries, including when the two histories
  // would have overfilled the window together.
  const named = [...receipts.values()].sort(
    (a, b) => n(a.sequence) - n(b.sequence) || compare(a.id, b.id),
  );
  out.history = [...old.filter((e) => !e?.id), ...unnamed, ...named].slice(
    -Math.min(32, out.attempts || 32),
  );
  out.clean = survived(
    list(b.clean),
    n(l.attempts) < before ? b.clean : l.clean,
    n(r.attempts) < before ? b.clean : r.clean,
    guest,
  );
  out.clean = out.clean.filter(
    (i) =>
      !mixed.has(i) || [...receipts.values()].some((e) => e.index === i && e.correct && !e.assisted),
  );
  out.guidedDone = !!(b.guidedDone || l.guidedDone || r.guidedDone);
  out.mastered = !!(b.mastered || l.mastered || r.mastered || out.clean.length >= 2);
  out.needsCoach = !!choose(b.needsCoach, l.needsCoach, r.needsCoach, guest, (v) => [Number(v)]);
  const stage = (x) => [
    phaseRank(x.phase, ['observe', 'tune', 'predict', 'reveal', 'result']),
    Number(!!x.scored),
    Number(x.t) || 0,
  ];
  const active = (s) => (s.run?.id && receipts.has(s.run.id) && !s.run.scored ? null : s.run);
  let run = draft(b.run, active(l), active(r), guest, (x) => x.id, stage);
  if (run && l.run?.id === run.id && r.run?.id === run.id) {
    const score = receipts.get(run.id);
    if (run.scored && score) {
      const matches = (s) =>
        s.run?.scored && observations(s).find((e) => e?.id === run.id)?.correct === score.correct;
      run =
        [l, r]
          .filter(matches)
          .map((s) => s.run)
          .reduce((a, v) => preferred(a, v, stage), undefined) || run;
      if (mixed.has(run.index) && (!score.correct || score.assisted)) out.needsCoach = true;
    }
    if (l.run.helped || r.run.helped) run = { ...run, helped: true };
  }
  out.run = run || null;
  if (b.lesson || l.lesson || r.lesson)
    out.lesson = draft(b.lesson, l.lesson ?? b.lesson, r.lesson ?? b.lesson, guest, (x) => x.id,
      (x) => [phaseRank(x.phase, lessonPhases), Number(x.t) || 0]) || null;
  const revision = max(b.revision, l.revision, r.revision);
  const sameContent = (s) => same({ ...out, revision: 0 }, { ...s, revision: 0 });
  out.revision = revision + (sameContent(l) || sameContent(r) ? 0 : 1);
  return out;
}
function mergeScience(b, l, r, guest) {
  const out = fields(b, l, r, guest);
  out.version = 1;
  out.scenes = maps(b.scenes, l.scenes, r.scenes, (bv, lv, rv) => {
    if (!lv && !rv) return bv;
    if (!bv && (!lv || !rv)) return lv || rv;
    if (same(bv, lv) && same(bv, rv)) return bv;
    return mergeScene(bv, lv ?? bv, rv ?? bv, guest);
  });
  const cursor = (s) => (s.last ? { last: s.last, lastMode: s.lastMode } : undefined);
  const last = choose(cursor(b), cursor(l), cursor(r), guest);
  if (last) Object.assign(out, last);
  return out;
}

// One trail belongs to one calendar day. Its three stops travel together, so
// two devices can never end up with a mixed list or bring yesterday back.
// One whole trail survives. A later day replaces the day before. On the same day a trail
// that she changed or played in beats one that a device only suggested. Of two suggestions
// the first stays, and of two trails she changed, the later change.
function mergeStation(b, l, r, guest) {
  const rest = ({ trail, ...others }) => others;
  const out = fields(rest(b), rest(l), rest(r), guest);
  const rank = (plan) => [String(plan.day || ''), Number(plan.kept === true), plan.kept === true ? n(plan.at) : -n(plan.at)];
  const trail = preferred(l.trail, r.trail, rank) ?? b.trail;
  if (trail) out.trail = joinFinished(trail, trail === l.trail ? r.trail : l.trail);
  return out;
}
// What she finished today stays finished on both devices. A stop that both trails hold takes
// the mark. A finished stop that only the other trail holds takes the place of one she has not finished.
function joinFinished(trail, other) {
  if (!other || other.day !== trail.day || !Array.isArray(trail.stops) || !Array.isArray(other.stops)) return trail;
  const finished = other.stops.filter((stop) => stop?.done === true);
  const stops = trail.stops.map((stop) => (!stop.done && finished.some((mark) => mark.id === stop.id) ? { ...stop, done: true } : stop));
  const others = finished.filter((mark) => !stops.some((stop) => stop.id === mark.id));
  for (let i = stops.length - 1; i >= 0 && others.length; i--) if (!stops[i].done) stops[i] = others.pop();
  return same(stops, trail.stops) ? trail : { ...trail, kept: true, stops };
}

function mergeVocabularyList(b = {}, l = b, r = b, guest) {
  if (same(l, r)) return l;
  const updated = max(b.updated, l.updated, r.updated);
  const name = choose(b.name, l.name, r.name, guest, (value) => [
    max(...[l, r].filter((side) => side.name === value).map((side) => side.updated)),
  ]);
  const out = { id: l.id || r.id, name, updated, entries: [] };
  if (b.deleted || l.deleted || r.deleted) return { ...out, deleted: true };
  const byId = (side) => Object.fromEntries(list(side.entries).map((w) => [w.id, w]));
  const [base, local, remote] = [b, l, r].map(byId);
  const removed = counters(b.removed, l.removed, r.removed);
  for (const id of keys(base, local, remote)) {
    // Older lists carry removals only by absence from the acknowledged base.
    if (base[id] && !guest) {
      if (!local[id] && !l.removed?.[id]) removed[id] = max(removed[id], l.updated);
      if (!remote[id] && !r.removed?.[id]) removed[id] = max(removed[id], r.updated);
    }
    const entry = preferred(local[id], remote[id], (w) => [n(w.updated)]);
    if (entry && (!Object.hasOwn(removed, id) || n(entry.updated) > removed[id]))
      out.entries.push(entry);
  }
  // Preserve the learner's original list order across sync and append distinct additions in order.
  const position = new Map(list(b.entries).map((word, index) => [word.id, index]));
  out.entries.sort(
    (a, z) =>
      (position.get(a.id) ?? Infinity) - (position.get(z.id) ?? Infinity) ||
      n(a.updated) - n(z.updated) ||
      compare(a.id, z.id),
  );
  if (Object.keys(removed).length) out.removed = removed;
  return out;
}
function mergeVocabularyWord(b = {}, l = b, r = b) {
  if (same(l, r)) return l;
  if (same(l, b)) return r;
  if (same(r, b)) return l;
  const reviewed = (w) => n(w.reviewed ?? (w.outcome || w.lastProofDay >= 0 ? w.updated : 0));
  const sameTurn = l.review && l.review === r.review;
  const caution = (w) => ({ recall: 0, hint: 1, miss: 2 })[w.outcome] || 0;
  const rank = (w) =>
    sameTurn ? [caution(w), reviewed(w), n(w.updated)] : [reviewed(w), n(w.updated), caution(w)];
  const winner = preferred(l, r, rank);
  const out = { ...winner, updated: max(l.updated, r.updated) };
  if (reviewed(winner) !== out.updated) out.reviewed = reviewed(winner);
  out.counts = maps(wordCounts(b), wordCounts(l), wordCounts(r), (before, a, z) => [
    max(before?.[0], a?.[0], z?.[0]),
    max(before?.[1], a?.[1], z?.[1]),
  ]);
  // One shared response cannot provide a correct answer and a setback simultaneously.
  if (sameTurn && l.outcome !== r.outcome && out.outcome === 'miss') {
    const stream = winner.review.split(':')[0].slice('round-'.length);
    if (stream && out.counts[stream]) out.counts[stream][1] = wordCounts(winner)[stream][1];
  }
  const parts = Object.values(out.counts);
  out.seen = parts.reduce((sum, part) => sum + part[0], 0);
  out.correct = parts.reduce((sum, part) => sum + part[1], 0);
  // A flipped card never postpones a review. Concurrent clean responses from
  // different rounds and days may extend the interval up to the six-day-proof cap.
  const evidence =
    sameTurn && caution(winner) > 0
      ? [b.proofDays, winner.proofDays]
      : [b.proofDays, l.proofDays, r.proofDays];
  // A later flashcard or review on another device cannot erase unaided
  // writing in the city. Conflicting answers to the same turn remain cautious.
  if (b.cityProof || (!sameTurn && (l.cityProof || r.cityProof))) out.cityProof = true;
  const days = set(...evidence)
    .sort((a, z) => a - z)
    .slice(-6);
  if (days.length) out.proofDays = days;
  out.setback = max(b.setback, l.setback, r.setback);
  if (!sameTurn && l.outcome === 'recall' && r.outcome === 'recall' && out.setback <= reviewed(b)) {
    if (l.lastProofDay === r.lastProofDay && l.stage === r.stage) out.due = Math.min(l.due, r.due);
    const newDays = days.filter((day) => day > (b.lastProofDay ?? -1));
    const stage = Math.min(6, max(b.stage) + newDays.length);
    if (stage > out.stage) {
      const proofAt = out.due - reviewDue(out.stage, 0);
      out.stage = stage;
      out.due = reviewDue(stage, proofAt);
    }
  }
  return out;
}
function mergeVocabulary(b, l, r, guest) {
  const lists = maps(b.lists, l.lists, r.lists, (bv, lv, rv) =>
    mergeVocabularyList(bv, lv ?? bv, rv ?? bv, guest),
  );
  const words = maps(b.words, l.words, r.words, mergeVocabularyWord);
  // Each stream opens rounds sequentially. Its completed serial acknowledges
  // every earlier round without retaining an ever-growing array of receipt IDs.
  const receipts = (state) => {
    const stored = Object.fromEntries(
      Object.entries(state.finished || {}).map(([id, value]) => [
        id,
        value === true ? 1 : n(value),
      ]),
    );
    if (state.last?.id && !state.last.id.includes(':')) stored[state.last.id] = 1;
    return stored;
  };
  const total = (ledger) => Object.values(ledger).reduce((sum, count) => sum + count, 0);
  const finished = counters(receipts(b), receipts(l), receipts(r));
  const rounds =
    total(finished) +
    Math.max(
      ...[b, l, r].map((state) => Math.max(0, n(state.stats?.rounds) - total(receipts(state)))),
    );
  const stats = { rounds, best: max(b.stats?.best, l.stats?.best, r.stats?.best) };
  const last = preferred(l.last, r.last, (result) => [n(result.updated)]) || null;
  const waiting = (state) => ({
    ...state.parked,
    ...(state.run ? { [state.run.id]: state.run } : {}),
  });
  const bestRun = (a, z) => {
    const rank = (w) => [
      n(w.index),
      phaseRank(w.current?.phase, ['prompt', 'revealed', 'feedback']),
      Number(!!w.current?.hinted),
      n(w.updated),
    ];
    let run = preferred(a, z, rank);
    if (
      a &&
      z &&
      a.index === z.index &&
      a.current?.key === z.current?.key &&
      a.current?.phase === 'feedback' &&
      z.current?.phase === 'feedback'
    ) {
      const caution = (w) => [
        Number(w.current.correct === false),
        Number(!!w.current.hinted),
        n(w.updated),
      ];
      run = preferred(a, z, caution);
    }
    if (
      a &&
      z &&
      a.index === z.index &&
      a.current?.key === z.current?.key &&
      run?.current?.phase !== 'feedback' &&
      (a.current?.hinted || z.current?.hinted)
    )
      run = { ...run, current: { ...run.current, hinted: true } };
    return run;
  };
  const parked = maps(waiting(b), waiting(l), waiting(r), (bv, lv, rv, id) => {
    const run = bestRun(lv, rv);
    if (finished[id] || (run?.serial && finished[run.stream] >= run.serial)) return undefined;
    return run;
  });
  const selected = choose(b.run?.id, l.run?.id, r.run?.id, guest, (id) => [n(parked[id]?.updated)]);
  const id = Object.hasOwn(parked, selected)
    ? selected
    : Object.keys(parked).find((id) => [l.run?.id, r.run?.id].includes(id));
  const run = parked[id] || null;
  if (run) delete parked[id];
  return { version: 1, lists, words, finished, parked, run, last, stats };
}
const mergers = {
  progress: mergeMath,
  typing: mergeTyping,
  morse: mergeMorse,
  research: mergeResearch,
  vocabulary: mergeVocabulary,
  physics: mergeScience,
  astronomy: mergeScience,
  station: mergeStation,
  knowledge: (b, l, r) => mergeKnowledge(b, l, r),
  five: (b, l, r) => mergeFive(b, l, r),
  secrets: (b, l, r) => ({ found: foundIds(b, l, r) }),
};
function mergeKey(key, base, local, remote, guest) {
  const index = PROGRESS_KEYS.indexOf(key);
  if (index < 0) throw new RangeError('Unsupported academy progress key');
  if (![base, local, remote].some((s) => keys(s).length)) return undefined;
  // No local copy on a new device is not a deletion of account achievements.
  const b = obj(base),
    l = keys(local).length ? obj(local) : b,
    r = keys(remote).length ? obj(remote) : b;
  if (domainNames[index] === 'comics') {
    // Comic bookmarks and choices belong only to a signed-in profile, including during a guest import.
    if (guest) return keys(remote).length ? mergeComicProgress({}, {}, remote) : undefined;
    return mergeComicProgress(b, l, r);
  }
  if (domainNames[index] === 'dialogue') return mergeDialogueProgress(b, l, r);
  if (Object.hasOwn(workshops,domainNames[index])) return mergeWorkshop(domainNames[index],b,l,r);
  if (domainNames[index] === 'mind') return mergeMind(b, l, r);
  if (domainNames[index] === 'body') return mergeBody(b, l, r);
  // Normalize compact time evidence even on the first one-sided legacy import.
  if (domainNames[index] === 'times') return mergeTimesProgress(b, l, r);
  if (domainNames[index] === 'five' && [b,l,r].some(doc => Object.hasOwn(doc,'practice')))
    return mergeFive(b, l, r);
  if (!keys(b).length && (!keys(l).length || !keys(r).length || same(l, r)))
    return copy(keys(r).length ? r : l);
  if (same(b, l) && same(b, r)) return copy(b);
  return copy(mergers[domainNames[index]](b, l, r, guest));
}
export function mergeProgressKey(key, base, local, remote) {
  return mergeKey(key, base, local, remote, false);
}
function mergeAll(base, local, remote, guest) {
  return Object.fromEntries(
    PROGRESS_KEYS.map((k) => [k, mergeKey(k, base?.[k], local?.[k], remote?.[k], guest)]).filter(
      ([, v]) => v !== undefined,
    ),
  );
}
export function mergeProgress(base = {}, local = {}, remote = {}) {
  return mergeAll(base, local, remote, false);
}
export function importGuestProgress(guest = {}, account = {}) {
  return mergeAll({}, guest, account, true);
}
