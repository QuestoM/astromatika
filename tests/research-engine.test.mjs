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
    assert.equal(visited.size, 12);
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
