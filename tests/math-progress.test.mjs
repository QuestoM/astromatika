import assert from 'node:assert/strict';
import test from 'node:test';
import { afterStage, allStages, blank, dailyState, dateKey, draftKey, draftMarker, mostRecentDraft, nextMission, normalizeStats,
  outcome, questionNumber, readyToMoveOn, routeProgress, stageNames, stagesDone } from '../math-progress.js';

const today = '2026-12-22';
const draft = (extra = {}) => ({ id: 'round-1', seed: 7, day: '', index: 0, selected: null, mistakes: [], hintVisible: false, usedHint: false, history: [], updatedAt: 1, ...extra });
const withStages = keys => ({ ...blank(), missions: keys.length, completed: Object.fromEntries(keys.map(key => [key, true])) });

test('a first visit is offered one mission, and it is the first stage of the first planet', () => {
  assert.deepEqual(nextMission(blank()), { kind: 'first', mode: 'practice', world: 0, level: 0, field: false });
});

test('an unfinished mission comes before a new one and names the waiting puzzle', () => {
  const state = normalizeStats({ missions: 1, completed: { '0-0': true }, lastMission: '2-1-field',
    drafts: { '2-1-field': draft({ index: 2, history: [{}, {}], updatedAt: 5 }) } }, today);
  assert.deepEqual(nextMission(state), { kind: 'resume', mode: 'practice', world: 2, level: 1, field: true, question: 3 });
  // The third puzzle was already solved before she left, so the fourth is waiting.
  state.drafts['2-1-field'].history.push({});
  assert.equal(nextMission(state).question, 4);
  // In the exam an answer always moves on, so its position is exact.
  const exam = normalizeStats({ drafts: { exam: draft({ index: 7, history: Array(7).fill({}) }) } }, today);
  assert.deepEqual(nextMission(exam), { kind: 'resume', mode: 'exam', world: 0, level: 0, field: false, question: 8 });
});

test('one count names the waiting puzzle on every screen', () => {
  assert.equal(questionNumber(draft()), 1);
  assert.equal(questionNumber(draft({ index: 1, history: [{}] })), 2);
  assert.equal(questionNumber(draft({ index: 1, history: [{}, {}] })), 3, 'A solved puzzle no longer waits');
  assert.equal(questionNumber(draft({ index: 4, history: Array(5).fill({}) })), 5, 'After the last puzzle only its summary waits');
  assert.equal(questionNumber(draft({ index: 7, history: Array(7).fill({}) }), 'exam'), 8);
  assert.equal(questionNumber(draft({ index: 5, history: [] }), 'exam'), 6);
  // A damaged checkpoint opens from the beginning.
  assert.equal(questionNumber(draft({ index: -2, history: null })), 1);
});

test('the next mission visits every planet at one stage before a harder one', () => {
  const order = [], done = [];
  for (let i = 0; i < 48; i++) {
    const { kind, world, level, field } = nextMission(withStages(done));
    assert.equal(kind, i ? 'next' : 'first');
    const key = draftKey(world, level, 'practice', field);
    assert.ok(!done.includes(key), 'A finished stage is not offered again');
    order.push(key); done.push(key);
  }
  assert.deepEqual(order.slice(0, 5), ['0-0', '1-0', '2-0', '3-0', '0-1']);
  assert.equal(order[24], '0-0-field');
  assert.equal(new Set(order).size, allStages().length);
  assert.equal(nextMission(withStages(done)).kind, 'exam', 'A full map leads to the exam flight');
  assert.equal(stagesDone(withStages(done)), 48);
});

test('after a stage the offer stays on its planet and prefers the same route', () => {
  assert.deepEqual(afterStage(withStages(['1-0']), { world: 1, level: 0, field: false }), { world: 1, level: 1, field: false });
  assert.deepEqual(afterStage(withStages(['1-0', '1-1', '1-2']), { world: 1, level: 0, field: false }), { world: 1, level: 3, field: false });
  // A stage that was skipped is offered once the later ones are done.
  assert.deepEqual(afterStage(withStages(['1-1', '1-2', '1-3', '1-4', '1-5']), { world: 1, level: 5, field: false }), { world: 1, level: 0, field: false });
  const planet = stageNames.map((_, level) => '1-' + level);
  assert.deepEqual(afterStage(withStages(planet), { world: 1, level: 5, field: false }), { world: 1, level: 0, field: true });
  assert.equal(afterStage(withStages([...planet, ...planet.map(key => key + '-field')]), { world: 1, level: 5, field: false }), null);
  assert.deepEqual(routeProgress(withStages(['1-0', '1-2']), 1, false), [true, false, true, false, false, false]);
});

test('the daily challenge belongs to the calendar day of the learner', () => {
  assert.equal(dateKey(new Date(2026, 11, 2, 23, 59)), '2026-12-02');
  assert.deepEqual(dailyState(blank(), today), { kind: 'new' });
  assert.deepEqual(dailyState({ ...blank(), dailyDate: today }, today), { kind: 'done' });
  assert.deepEqual(dailyState({ ...blank(), dailyDate: '2026-12-21' }, today), { kind: 'new' });
  const open = { ...blank(), drafts: { daily: draft({ day: today, index: 1, history: [{}] }) } };
  assert.deepEqual(dailyState(open, today), { kind: 'open', question: 2 });
  assert.deepEqual(dailyState(open, '2026-12-23'), { kind: 'new' }, 'Yesterday\'s draft is not today\'s challenge');
  assert.equal(mostRecentDraft(open, 'daily', undefined, '2026-12-23'), null);
});

test('saved progress is cleaned without inventing or losing achievements', () => {
  assert.deepEqual(normalizeStats(null, today), blank());
  assert.deepEqual(normalizeStats('text', today), blank());
  const state = normalizeStats({ xp: -3, missions: 2.5, exams: 1, sound: false, dailyDate: 5,
    completed: { '0-0': true, '3-5-field': true, '4-0': true, constructor: true },
    awards: { good: { score: 50, mode: 'practice', day: today }, bad: { score: 90, mode: 'practice' }, odd: { score: 10, mode: 'other' }, constructor: { score: 10, mode: 'exam' } },
    drafts: { '0-0': draft({ id: 'good' }), '9-9': draft(), '1-1': draft({ id: 'live', updatedAt: 'x' }), daily: { seed: 20261222, index: 0 } } }, today);
  assert.deepEqual([state.xp, state.missions, state.exams, state.sound, state.dailyDate], [0, 0, 1, false, '']);
  assert.deepEqual(state.completed, { '0-0': true, '3-5-field': true });
  assert.deepEqual(Object.keys(state.awards), ['good']);
  // A round that was already rewarded cannot be opened and rewarded again.
  assert.deepEqual(Object.keys(state.drafts).sort(), ['1-1', 'daily']);
  assert.equal(state.drafts['1-1'].updatedAt, 0);
  assert.equal(state.drafts.daily.day, today);
  assert.equal(state.drafts.daily.id, 'legacy-daily-20261222');
});

test('two copies of the same moment are recognised, and any answer makes them differ', () => {
  const now = draft({ index: 1, history: [{ selected: 2, firstTry: true, usedHint: false }] });
  assert.equal(draftMarker(now), draftMarker({ ...now, updatedAt: 99 }), 'Only the time differs');
  assert.notEqual(draftMarker(now), draftMarker({ ...now, selected: 3 }));
  assert.notEqual(draftMarker(now), draftMarker({ ...now, usedHint: true }));
  assert.equal(draftMarker(null), null);
});

test('an answer that needed a hint is never described as her own', () => {
  assert.equal(outcome({ correct: true, firstTry: false, usedHint: true }).id, 'hinted');
  assert.equal(outcome({ correct: true, firstTry: false, usedHint: false }).id, 'retried');
  assert.equal(outcome({ correct: true, firstTry: true, usedHint: false }).id, 'alone');
  assert.equal(outcome({ correct: false }, true).id, 'missed');
  const round = alone => Array.from({ length: 5 }, (_, i) => ({ firstTry: i < alone }));
  assert.equal(readyToMoveOn(round(4)), true);
  assert.equal(readyToMoveOn(round(3)), false);
});
