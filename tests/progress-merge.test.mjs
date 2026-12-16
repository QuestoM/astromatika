import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_KEYS,
  mergeProgress,
  mergeProgressKey,
  importGuestProgress,
} from '../progress-merge.js';
import { sceneRecord, finishComparison } from '../science-engine.js';
const key = (name) => 'astromatika.' + name + '.v1';
const merge = (name, ...snapshots) => mergeProgressKey(key(name), ...snapshots);
const flight = (id, score, mode = 'practice', levelKey = '0-0') => ({
  [id]: { score, mode, day: '2026-12-01', ...(mode === 'practice' ? { levelKey } : {}) },
});

test('only registered progress documents cross the boundary and snapshots are independent JSON values', () => {
  assert.ok(PROGRESS_KEYS.includes(key('mind')));
  assert.ok(PROGRESS_KEYS.includes(key('body')));
  assert.equal(new Set(PROGRESS_KEYS).size, PROGRESS_KEYS.length);
  const p = {
    [key('typing')]: { passed: [0], run: null },
    'unrelated.preferences': { name: 'example' },
  };
  const m = mergeProgress({}, p, {});
  assert.deepEqual(Object.keys(m), [key('typing')]);
  assert.deepEqual(m[key('typing')], p[key('typing')]);
  m[key('typing')].passed.push(1);
  assert.deepEqual(p[key('typing')].passed, [0]);
  assert.equal(merge('station', undefined, undefined, undefined), undefined);
  assert.throws(() => mergeProgressKey('unknown', {}, {}, {}), RangeError);
  const input = JSON.parse('{"track":"math","__proto__":{"private":true}}');
  assert.deepEqual(merge('station', {}, input, {}), { track: 'math' });
});

test('secret discoveries survive offline branches, repeated guest imports and navigation by older clients', () => {
  const secrets = key('secrets'), station = key('station');
  const base = { [secrets]: { found: ['original'] }, [station]: { track: 'typing' } };
  const left = { [secrets]: { found: ['original', 'left', 'shared'] }, [station]: { track: 'morse' } };
  const right = { [secrets]: { found: ['right', 'shared'] } };
  const union = { found: ['left', 'original', 'right', 'shared'] };
  const result = mergeProgress(base, left, right);
  assert.deepEqual(result[secrets], union);
  assert.deepEqual(mergeProgress(base, right, left)[secrets], union);
  assert.deepEqual(importGuestProgress(left, result)[secrets], union);
  assert.deepEqual(mergeProgress(result, { [station]: { track: 'math' } }, result)[secrets], union);
  assert.equal(result[station].track, 'morse');
});

test('independent math flight receipts add only their increments above the common legacy balance', () => {
  const b = {
    xp: 50,
    missions: 1,
    exams: 0,
    completed: { '0-0': true },
    drafts: {},
    dailyDate: '',
    sound: true,
  };
  const l = {
    ...b,
    xp: 100,
    missions: 2,
    awards: flight('abc', 50, 'practice', '1-0'),
    completed: { ...b.completed, '1-0': true },
    sound: false,
  };
  const r = { ...b, xp: 120, missions: 2, exams: 1, awards: flight('xyz', 70, 'exam') };
  const m = merge('progress', b, l, r);
  assert.equal(m.xp, 170);
  assert.equal(m.missions, 3);
  assert.equal(m.exams, 1);
  assert.equal(m.sound, false);
  assert.deepEqual(m.completed, { '0-0': true, '1-0': true });
  assert.deepEqual(Object.keys(m.awards), ['abc', 'xyz']);
  assert.deepEqual(
    merge('progress', b, l, m),
    m,
    'retry against server that already applied local delta',
  );
  assert.deepEqual(merge('progress', b, r, l), m, 'replicas converge');
});

test('same math flight ID earns once, closes a superseded checkpoint and preserves another level draft', () => {
  const old = { id: 'same', seed: 17, index: 1, history: [], updatedAt: 10 };
  const b = { xp: 0, missions: 0, exams: 0, completed: {}, drafts: { '0-0': old } };
  const l = {
    ...b,
    xp: 50,
    missions: 1,
    completed: { '0-0': true },
    awards: flight('same', 50),
    drafts: {},
  };
  const r = {
    ...b,
    drafts: {
      '0-0': { ...old, index: 3, updatedAt: 100 },
      '1-1': { id: 'other', seed: 99, index: 2, updatedAt: 33 },
    },
  };
  const m = merge('progress', b, l, r);
  assert.equal(m.xp, 50);
  assert.equal(m.missions, 1);
  assert.deepEqual(Object.keys(m.drafts), ['1-1']);
  assert.equal(m.lastMission, '1-1');
  const duplicate = merge('progress', b, l, { ...l, sound: false });
  assert.equal(duplicate.xp, 50);
  assert.equal(duplicate.missions, 1);
  const legacy = merge(
    'progress',
    {},
    { drafts: { '0-0': { seed: 311, index: 1 } } },
    { ...l, awards: flight('legacy-0-0-311', 50) },
  );
  assert.equal(legacy.drafts['0-0'], undefined);
});

test('a stale math snapshot cannot erase earned credit and distinct legacy levels remain counted', () => {
  const l = { xp: 50, missions: 1, exams: 0, completed: { '0-0': true } };
  const r = { xp: 50, missions: 1, exams: 0, completed: { '1-0': true } };
  assert.equal(merge('progress', {}, l, r).xp, 100);
  const b = { ...l, awards: flight('completed', 50) };
  const m = merge('progress', b, { xp: 0, missions: 0, exams: 0, completed: {} }, b);
  assert.equal(m.xp, 50);
  assert.deepEqual(m.awards, b.awards);
  assert.deepEqual(m.completed, b.completed);
});

test('reimporting the same guest is a no-op even when an old balance overlaps new receipts', () => {
  const k = key('progress'),
    g = { [k]: { xp: 50, missions: 1, completed: { '0-0': true }, sound: false } };
  const a = {
    [k]: { xp: 50, missions: 1, completed: { '0-0': true }, awards: flight('known', 50), sound: true },
  };
  const out = importGuestProgress(g, a);
  assert.equal(out[k].xp, 50);
  assert.equal(out[k].missions, 1);
  assert.equal(out[k].sound, true);
  assert.deepEqual(importGuestProgress(g, out), out);
});

test('completed Morse deliveries survive concurrent rehearsals and guest adoption', () => {
  const left = { deliveries: ['0-0', '0-1'] }, right = { deliveries: ['0-0', '1-2'] };
  const merged = merge('morse', { deliveries: ['0-0'] }, left, right);
  assert.deepEqual(merged.deliveries, ['0-0', '0-1', '1-2']);
  assert.deepEqual(
    importGuestProgress({ [key('morse')]: left }, { [key('morse')]: right })[key('morse')].deliveries,
    merged.deliveries,
  );
});

test('independent typing practice is retained across devices and guest adoption', () => {
  const base = { practiced: [0], passed: [] };
  const left = { ...base, practiced: [0, 2] };
  const right = { ...base, practiced: [0, 1], passed: [0] };
  const merged = merge('typing', base, left, right);
  assert.deepEqual(merged.practiced, [0, 1, 2]);
  assert.deepEqual(merged.passed, [0]);
  assert.deepEqual(
    importGuestProgress({ [key('typing')]: left }, { [key('typing')]: right })[key('typing')].practiced,
    merged.practiced,
  );
});

test('same typing text resumes a coherent cursor and retains physical versus virtual provenance', () => {
  const run = {
    stage: 1,
    mode: 'check',
    lines: ['שדג', 'שלג'],
    line: 0,
    pos: 0,
    errors: 0,
    ms: 0,
    touchCount: 0,
  };
  const b = { version: 1, passed: [0], selected: 1, hints: true, run };
  const l = { ...b, run: { ...run, line: 1, pos: 1, ms: 1450 }, weak: { ש: 1 } };
  const r = {
    ...b,
    run: { ...run, line: 0, pos: 2, ms: 400, errors: 2, touchCount: 1 },
    hints: false,
    weak: { ד: 2 },
  };
  const m = merge('typing', b, l, r);
  assert.deepEqual([m.run.line, m.run.pos, m.run.errors, m.run.touchCount], [1, 1, 2, 1]);
  assert.deepEqual(m.weak, { ד: 2, ש: 1 });
  assert.equal(m.hints, false);
});

test('union typing stations, best and completed attempt win over stale current screen', () => {
  const run = {
    stage: 1,
    mode: 'check',
    lines: ['שדג'],
    line: 0,
    pos: 1,
    errors: 0,
    ms: 140,
    touchCount: 0,
  };
  const b = { version: 1, passed: [0], run, selected: 1, best: 12 };
  const l = { ...b, passed: [0, 1], run: null, best: 20 };
  const r = { ...b, passed: [0, 2], run: { ...run, pos: 2 }, best: 45 };
  const s = merge('typing', b, l, r);
  assert.deepEqual(s.passed, [0, 1, 2]);
  assert.equal(s.completed, 3);
  assert.equal(s.level, 4);
  assert.equal(s.best, 45);
  assert.equal(s.run, null);
});

test('Morse never loses legacy credentials or sums overlapping per-letter counters', () => {
  const b = {
    completed: [0],
    certified: false,
    evidence: { ו: { models: 1, send: { attempts: 2, clean: 1, key: 1 } } },
  };
  const l = {
    ...b,
    completed: [0, 1],
    evidence: { ו: { models: 2, send: { attempts: 3, clean: 2, key: 2 } } },
  };
  const r = {
    ...b,
    completed: [0, 2],
    certified: true,
    credential: 'אור · 8',
    evidence: { ו: { models: 2, send: { attempts: 3, clean: 2, key: 1, symbols: 1 } } },
  };
  const m = merge('morse', b, l, r);
  assert.deepEqual(m.completed, [0, 1, 2]);
  assert.equal(m.xp, 220);
  assert.equal(m.certified, true);
  assert.equal(m.credential, 'אור · 8');
  assert.deepEqual(m.evidence.ו.send, { attempts: 4, clean: 3, key: 2, symbols: 1 });
  assert.equal(m.evidence.ו.models, 2);
});

test('Morse foundation retains a targeted setback and does not sum copies of the same confirmation', () => {
  const f = (short, timed) => ({
    started: true,
    completed: false,
    finished: false,
    target: 'short',
    step: 0,
    history: { short: { counts: { short }, modelled: ['short'], evidence: { timed } } },
  });
  const b = { completed: [], foundation: f(1, 1) },
    l = { ...b, foundation: f(2, 2) },
    r = { ...b, foundation: f(2, 2), speed: 10 };
  assert.equal(merge('morse', b, l, r).foundation.history.short.counts.short, 2);
  r.foundation = f(0, 1);
  assert.equal(merge('morse', b, l, r).foundation.history.short.counts.short, 0);
  const earned = {
    ...b,
    certified: true,
    credential: 'קשר עצמאי',
    completed: [0],
    foundation: { ...b.foundation, completed: true },
  };
  const stale = merge('morse', earned, b, earned);
  assert(stale.certified);
  assert.equal(stale.credential, earned.credential);
  assert(stale.foundation.completed);
  assert.deepEqual(stale.completed, [0]);
});

test('Morse hints, pending decisions and the classic slot survive a compatible queue reconciliation', () => {
  const run = {
    course: 1,
    total: 2,
    done: 0,
    queue: [
      { kind: 'rx', target: 'מ' },
      { kind: 'tx', target: 'י' },
    ],
    mistakes: 0,
  };
  const b = { completed: [0], run };
  const l = { ...b, run: { ...run, pending: { correct: true, explanation: 'א' } } };
  const r = {
    ...b,
    run: { ...run, assisted: true, pending: { correct: false, explanation: 'ב' } },
    legacyRun: { ...run, course: 0 },
  };
  const m = merge('morse', b, l, r);
  assert.equal(m.run.assisted, true);
  assert.equal(m.run.pending.correct, false);
  assert.deepEqual(
    m.legacyRun,
    r.legacyRun,
    'an intentional archived replay of an already mastered station remains available',
  );
});

const researchRun = (id) => ({
  id,
  mode: 'quant',
  size: 5,
  index: 0,
  current: { key: 'quant/q', phase: 'question', hinted: false },
  results: [],
});
test('research accepts proofs for distinct narrative groups and preserves supported remediation', () => {
  const sk = 'quant/f';
  const skill = (proof, attempts, clean) => ({
    attempts,
    clean,
    proof: { 1: proof },
    counts: { 1: proof.length },
  });
  const b = { version: 1, skills: { [sk]: skill(['g0'], 1, 1) }, answers: 1, draws: { q0: 1 }, tick: 1 };
  const l = {
    ...b,
    skills: { [sk]: skill([], 2, 1) },
    answers: 2,
    taught: { [sk]: true },
    due: { [sk]: { group: 'g0', level: 1, after: 3, misses: 1 } },
  };
  const r = {
    ...b,
    skills: { [sk]: skill(['g0', 'g1'], 2, 2) },
    answers: 2,
    draws: { q0: 1, q1: 2 },
    tick: 2,
  };
  const m = merge('research', b, l, r);
  assert.deepEqual(m.skills[sk].proof[1], ['g1']);
  assert.equal(m.skills[sk].counts[1], 1);
  assert.equal(m.skills[sk].attempts, 3);
  assert.equal(m.answers, 3);
  assert.equal(m.due[sk].misses, 1);
  assert.equal(m.taught[sk], true);
});

test('research completed-flight identity prevents retired draft resurrection; concurrent mode drafts coexist', () => {
  const q = researchRun('q'),
    e = { ...researchRun('e'), mode: 'expedition' };
  const b = { version: 1, runs: { quant: q } };
  const l = {
    ...b,
    runs: {},
    stats: { quant: { rounds: 1, best: 3 } },
    last: { quant: { id: 'q', results: [], clean: 3 } },
  };
  const r = { ...b, runs: { quant: { ...q, index: 2 }, expedition: e } };
  const m = merge('research', b, l, r);
  assert.equal(m.runs.quant, undefined);
  assert.deepEqual(m.runs.expedition, e);
  assert.equal(m.stats.quant.best, 3);
  const merged = merge(
    'research',
    {},
    { ...l, last: { quant: { id: 'q1' } }, stats: { quant: { rounds: 1, best: 2 } } },
    { ...l, last: { quant: { id: 'q2' } }, stats: { quant: { rounds: 1, best: 4 } } },
  );
  assert.deepEqual(merged.stats.quant, { rounds: 2, best: 4, bestCorrect: 4 });
});

const scene = { id: 'sample', duration: 2, challenges: [{ answer: 0 }, { answer: 0 }, { answer: 0 }] };
function scienceFinish(base, id, index, choice = 0) {
  const s = sceneRecord(base);
  s.run = {
    id,
    index,
    answer: choice,
    t: 2,
    phase: 'reveal',
    scored: false,
    helped: false,
    guided: false,
  };
  assert.equal(finishComparison(scene, s), true);
  s.revision = (s.revision || 0) + 5;
  return s;
}
const scienceDoc = (s) => ({ version: 1, last: 'sample', lastMode: 'mission', scenes: { sample: s } });
test('science union derives mastery from two distinct clean investigations; receipts make retries idempotent', () => {
  const b = sceneRecord({ guidedDone: true }),
    l = scienceFinish(b, 'left', 1),
    r = scienceFinish(b, 'right', 2);
  assert.equal(l.history.at(-1).id, 'left');
  const base = scienceDoc(b),
    local = scienceDoc(l),
    remote = scienceDoc(r),
    m = merge('astronomy', base, local, remote),
    s = m.scenes.sample;
  assert.equal(s.attempts, 2);
  assert.equal(s.discoveries, 2);
  assert.deepEqual(s.clean, [1, 2]);
  assert(s.mastered);
  assert.equal(s.history.length, 2);
  assert.deepEqual(merge('astronomy', base, local, m), m);
  assert.deepEqual(merge('astronomy', base, remote, local), m);
  const stale = merge('astronomy', m, scienceDoc({ ...b, run: { id: 'left', phase: 'predict' } }), m);
  assert.equal(stale.scenes.sample.mastered, true);
  assert.equal(stale.scenes.sample.discoveries, 2);
  assert.notEqual(stale.scenes.sample.run?.phase, 'predict');
});

test('copies of one science prediction cannot count twice or manufacture an independent result', () => {
  const b = sceneRecord({ guidedDone: true }),
    l = scienceFinish(b, 'shared', 1),
    r = scienceFinish(b, 'shared', 1, 1);
  const m = merge('physics', scienceDoc(b), scienceDoc(l), scienceDoc(r)).scenes.sample;
  assert.equal(m.attempts, 1);
  assert.equal(m.history.length, 1);
  assert.equal(m.history[0].correct, false);
  assert.equal(m.run.answer, 1);
  assert.equal(m.clean.length, 0);
  assert.equal(m.needsCoach, true);
});

test('importing the same multi-domain guest twice keeps scores, certificates and compatible drafts steady', () => {
  const t = key('typing'),
    m = key('morse'),
    p = key('physics'),
    r = key('research'),
    s = key('station');
  const guest = {
    [t]: { passed: [1], selected: 1, hints: false, run: null },
    [m]: { completed: [0], speed: 10 },
    [p]: scienceDoc(scienceFinish({}, 'lg', 1)),
    [r]: { version: 1, stats: { quant: { rounds: 1, best: 3 } }, last: { quant: { id: 'qq' } } },
    [s]: { track: 'morse' },
  };
  const account = {
    [t]: { passed: [0], selected: 0, hints: true, run: null },
    [m]: { completed: [1], speed: 6 },
    [p]: scienceDoc(scienceFinish({}, 'ra', 2)),
    [r]: { version: 1, stats: { quant: { rounds: 1, best: 4 } }, last: { quant: { id: 'rr' } } },
    [s]: { track: 'math' },
  };
  const once = importGuestProgress(guest, account);
  assert.deepEqual(importGuestProgress(guest, once), once);
  assert.equal(once[m].speed, 6);
  assert.equal(once[s].track, 'math');
  assert.deepEqual(once[t].passed, [0, 1]);
});

test('bounded science history stays stable across network retries when 42 post-base results overlap', () => {
  const advance = (source, count, prefix) => {
    let s = source;
    for (let i = 0; i < count; i++) s = scienceFinish(s, prefix + i, i % 3);
    return s;
  };
  const base = advance(sceneRecord({}), 36, 'base'),
    shared = advance(base, 3, 'common');
  const l = advance(shared, 18, 'left'),
    r = advance(shared, 21, 'right');
  const m = merge('physics', scienceDoc(base), scienceDoc(l), scienceDoc(r));
  assert.equal(m.scenes.sample.attempts, 78);
  assert.equal(m.scenes.sample.history.length, 32);
  assert.deepEqual(merge('physics', scienceDoc(base), scienceDoc(l), m), m);
  assert.deepEqual(merge('physics', scienceDoc(base), scienceDoc(r), scienceDoc(l)), m);
});

test('switching curriculum parks the newest compatible classic Morse checkpoint from the other device', () => {
  const old = {
    course: 0,
    done: 0,
    total: 2,
    queue: [
      { kind: 'rx', target: 'ו' },
      { kind: 'tx', target: 'א' },
    ],
  };
  const advanced = { ...old, done: 1, queue: old.queue.slice(1) };
  const guided = {
    course: 0,
    planVersion: 2,
    done: 0,
    total: 37,
    queue: [{ kind: 'model', target: 'ו' }],
  };
  const b = { completed: [], run: old },
    l = { ...b, run: guided, legacyRun: old },
    r = { ...b, run: advanced };
  const m = merge('morse', b, l, r);
  assert.deepEqual(m.run, guided);
  assert.deepEqual(m.legacyRun, advanced);
  assert.deepEqual(merge('morse', b, l, m), m);
});

test('research sync retains the highest actual score even when the merged notebook changes', () => {
  const base = { version: 1, stats: {quant: {rounds: 1, best: 2}}, last: {
    quant: {id: 'old', results: Array.from({length: 5}, () => ({correct: true})), clean: 2},
  }};
  const local = { ...base, stats: {quant: {rounds: 2, best: 3, bestCorrect: 3}},
    last: {quant: {id: 'one', results: [], clean: 3}} };
  const remote = { ...base, stats: {quant: {rounds: 2, best: 4}},
    last: {quant: {id: 'two', results: [], clean: 4}} };
  assert.deepEqual(merge('research', base, local, remote).stats.quant,
    { rounds: 3, best: 4, bestCorrect: 5 });
});

test('an interrupted station tour merges without changing the mission or losing replay', () => {
  const first = { id: 'first-visit', phase: 'intro', t: 0, params: { pulse: 0.5 } };
  const base = sceneRecord({ lesson: first, mastered: true, clean: [1, 2] });
  const a = { ...base, lesson: { ...first, phase: 'change', t: 5 } };
  const b = { ...base, lesson: { ...first, phase: 'observe', t: 1.5 } };
  const merged = (initial, local, remote) =>
    merge('physics', scienceDoc(initial), scienceDoc(local), scienceDoc(remote)).scenes.sample;
  assert.equal(merged(base, a, b).lesson.phase, 'change');
  assert.deepEqual(merged(base, b, a).clean, [1, 2]);
  const done = { ...a, lesson: { ...a.lesson, phase: 'done' } };
  assert.equal(merged(base, a, done).lesson.phase, 'done');
  const replay = { ...done, lesson: { ...first, id: 'a-replay' } };
  assert.deepEqual(merged(done, replay, done).lesson, replay.lesson);
  assert.equal(merged(a, done, { ...a, lesson: undefined }).lesson.phase, 'done');
});

test('optional investigations from separate devices both reach the completed flight notebook', () => {
  const entry = { key: 'logic/order-1-0', variant: 0, choice: 0, correct: true, assisted: false };
  const draft = { ...researchRun('same'), mode: 'logic', results: [entry] };
  const base = {version: 1, runs: {logic: draft}};
  const local = {version: 1, last: {logic: {id: 'same', results: [{ ...entry,
    explorations: {reason: {key: entry.key, choice: 1}} }]}}, stats: {logic: {rounds:1, best:1}}};
  const remote = {version: 1, runs: {logic: {...draft, results: [{ ...entry,
    explorations: {transfer: {key: 'logic/order-2-2', choice: 0}} }]}}};
  const state = merge('research', base, local, remote);
  assert.deepEqual(state.last.logic.results[0].explorations, {
    reason: {key: entry.key, choice: 1}, transfer: {key:'logic/order-2-2', choice: 0},
  });
  assert.equal(state.runs.logic, undefined);
});

test('a clock dial bookmark follows the newest movement and survives older research clients', () => {
  const first = {id:'hour',minute:530,phase:'prompt',at:100};
  const second = {id:'hour',minute:535,phase:'prompt',at:200};
  const last = {id:'hour',minute:540,phase:'result',at:300};
  const base = {version:1,clockDial:first};
  assert.deepEqual(merge('research',base,{...base,clockDial:last},{...base,clockDial:second}).clockDial,last);
  assert.deepEqual(merge('research',base,{version:1,answers:1},{...base,clockDial:second}).clockDial,second);
});
