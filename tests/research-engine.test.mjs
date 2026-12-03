import test from 'node:test';
import assert from 'node:assert/strict';
import { domains, research } from '../research-tracks.js';
import {
  readResearch,
  startFlight,
  acceptModel,
  answerQuestion,
  revealHint,
  nextQuestion,
  questionIndex,
  presented,
} from '../research-engine.js';
const banks = Object.fromEntries(
  await Promise.all(domains.map(async (id) => [id, await research[id].load()])),
);
const index = questionIndex(banks);
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
function finish(s, mode, random, policy = 'clean') {
  const run = startFlight(s, mode, index, random),
    drawn = [];
  while (s.runs[mode]) {
    const c = run.current,
      q = presented(index, c);
    drawn.push({ ...q, variant: c.variant, model: c.phase === 'model' });
    if (c.phase === 'model') acceptModel(s, run, index);
    if (policy === 'hint') revealHint(run);
    const selected = policy === 'miss' ? (q.answer + 1) % 4 : q.answer;
    assert.ok(answerQuestion(s, run, index, selected));
    const attempts = s.answers;
    assert.equal(answerQuestion(s, run, index, selected), false);
    assert.equal(s.answers, attempts);
    nextQuestion(s, run, index, random);
  }
  return drawn;
}
test('twenty-question itineraries mix three domains and share exposure with focused flights', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const r = rng(seed),
      s = readResearch(),
      seen = new Set();
    for (const domain of domains) for (const q of finish(s, domain, r)) seen.add(q.key);
    for (let n = 0; n < 4; n++) {
      const round = finish(s, 'expedition', r);
      assert.equal(round.length, 20);
      const counts = domains.map((domain) => round.filter((q) => q.domain === domain).length).sort();
      assert.deepEqual(counts, [6, 7, 7]);
      for (const [i, q] of round.entries()) {
        assert.ok(!seen.has(q.key), q.key);
        seen.add(q.key);
        assert.notEqual(q.domain, round[i - 1]?.domain);
      }
    }
    assert.equal(s.stats.expedition.rounds, 4);
  }
});
test('short flights change subject families and actual stems even after repeated difficulty', () => {
  for (const policy of ['clean', 'miss', 'hint']) {
    const s = readResearch(),
      r = rng(1),
      visited = new Set();
    let previous = new Set(),
      models = 0;
    for (let n = 0; n < 30; n++) {
      const round = finish(s, 'analogies', r, policy),
        ids = new Set(round.map((q) => q.id));
      assert.equal(ids.size, 5);
      assert.ok([...ids].every((id) => !previous.has(id)));
      round.forEach((q) => {
        visited.add(q.family);
        models += Number(q.model);
      });
      previous = ids;
    }
    assert.equal(visited.size, Object.keys(banks.analogies.guides).length);
    if (policy !== 'clean') {
      assert.ok(models > 12);
      assert.ok(Object.values(s.skills).every((e) => e.clean === 0));
    }
  }
});
test('missing a difficult expedition item leads to targeted work at the learner’s current level', () => {
  const s = readResearch(),
    r = rng(34);
  finish(s, 'expedition', r, 'miss');
  for (const domain of domains) assert.ok(finish(s, domain, r, 'miss').every((q) => q.level === 1));
});
test('a reload preserves the actual item, option order, help and earned feedback', () => {
  const s = readResearch(),
    r = rng(6);
  const run = startFlight(s, 'expedition', index, r);
  const q = presented(index, run.current);
  revealHint(run);
  answerQuestion(s, run, index, q.answer);
  const reopened = readResearch(JSON.parse(JSON.stringify(s)));
  const resumed = startFlight(reopened, 'expedition', index, r);
  assert.deepEqual(resumed.current, run.current);
  assert.equal(presented(index, resumed.current).key, q.key);
  assert.equal(reopened.skills[q.skill].clean, 0);
  assert.equal(resumed.results[0].assisted, true);
  nextQuestion(reopened, resumed, index, r);
  assert.equal(resumed.index, 1);
});
test('returning to a passage changes its transfer exercise and the journal can reconstruct it', () => {
  const s = readResearch(),
    r = rng(15);
  for (const q of index.byDomain.context) {
    s.draws[q.key] = 1;
    s.revisits[q.key] = 1;
    s.scenes[q.group] = 1;
  }
  const run = startFlight(s, 'context', index, r);
  const c = run.current;
  const original = index.byId.get(c.key),
    alternate = presented(index, c);
  assert.equal(alternate.context, original.context);
  assert.notDeepEqual(alternate.choices, original.choices);
  acceptModel(s, run, index);
  answerQuestion(s, run, index, alternate.answer);
  assert.equal(run.results[0].correct, true);
  assert.deepEqual(presented(index, run.results[0]).choices, alternate.choices);
});

test('a miss is revisited on a different problem after an intervening decision', () => {
  const s = readResearch(),
    r = rng(3),
    flight = startFlight(s, 'quant', index, r);
  const first = presented(index, flight.current);
  acceptModel(s, flight, index);
  answerQuestion(s, flight, index, (first.answer + 1) % 4);
  nextQuestion(s, flight, index, r);
  const middle = presented(index, flight.current);
  assert.notEqual(first.skill, middle.skill);
  if (flight.current.phase === 'model') acceptModel(s, flight, index);
  answerQuestion(s, flight, index, middle.answer);
  nextQuestion(s, flight, index, r);
  const retest = presented(index, flight.current);
  assert.equal(retest.skill, first.skill);
  assert.notEqual(retest.group, first.group);
  assert.notEqual(retest.id, first.id);
  assert.equal(flight.current.phase, 'question');
});

test('chosen topics survive a reload and independent work advances the next level', () => {
  const random = rng(9);
  for (const [mode, family] of [['analogies', 'measure'], ['context', 'spatial'], ['quant', 'survey']]) {
    let state = readResearch();
    // A queued review in another family must stay queued for a compatible flight.
    const other = index.byDomain[mode].find((q) => q.family !== family);
    state.due[other.skill] = { level: 1, after: 0, group: other.group, misses: 2 };
    let run = startFlight(state, mode, index, random, mode + '/' + family);
    for (let i = 0; i < 5; i++) {
      state = readResearch(JSON.parse(JSON.stringify(state)));
      run = startFlight(state, mode, index, random);
      const q = presented(index, run.current);
      assert.equal(q.family, family);
      if (run.current.phase === 'model') acceptModel(state, run, index);
      answerQuestion(state, run, index, q.answer);
      nextQuestion(state, run, index, random);
    }
    assert.ok(state.skills[mode + '/' + family].counts[1] >= 2);
    assert.ok(state.due[other.skill]);
  }
});

test('a first adaptive expedition starts at the first level, with all levels available in challenge mode', () => {
  const random = rng(15);
  const adaptive = finish(readResearch(), 'expedition', random, 'miss');
  assert.ok(adaptive.every((q) => q.level === 1));
  const challenge = readResearch();
  startFlight(challenge, 'expedition', index, random, 'challenge');
  assert.equal(new Set(finish(challenge, 'expedition', random).map((q) => q.level)).size, 3);
});

test('a later mistake schedules review while preserving an already earned level', () => {
  const s = readResearch(), random = rng(1);
  const run = startFlight(s, 'quant', index, random, 'quant/survey');
  const q = presented(index, run.current);
  s.skills[q.skill] = { attempts: 2, clean: 2, counts: { 1: 2 }, proof: { 1: ['first', 'second'] } };
  acceptModel(s, run, index);
  answerQuestion(s, run, index, (q.answer + 1) % 4);
  assert.equal(s.skills[q.skill].counts[1], 2);
  assert.equal(s.due[q.skill].group, q.group);
});
