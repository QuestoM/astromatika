import test from 'node:test';
import assert from 'node:assert/strict';
import { facts } from '../knowledge-bank.js';
import { topics, knowledgeTotal } from '../knowledge-meta.js';
import { everyday, places } from '../knowledge-everyday.js';
import { cases, timelines } from '../knowledge-games.js';

test('every exhibit has a unique subject, playable question, answer, explanation and source', () => {
  assert.equal(facts.length, knowledgeTotal);
  const all = [...facts, ...cases, ...timelines];
  assert.equal(new Set(all.map(item => item.id)).size, all.length);
  assert.equal(new Set(facts.map(f => f.question.trim())).size, facts.length);
  assert.deepEqual(new Set(facts.map(f => f.topic)), new Set(Object.keys(topics)));
  for (const fact of facts) {
    assert.match(fact.id, /^[a-z][a-z0-9-]+$/);
    for (const key of ['title', 'body', 'question', 'why']) assert.match(fact[key], /[א-ת]/, fact.id);
    assert.equal(new URL(fact.source).protocol, 'https:', fact.id);
    assert.equal(fact.answers.length, 3, fact.id);
    assert.equal(new Set(fact.answers).size, 3, fact.id);
    assert.ok(Number.isInteger(fact.correct) && fact.answers[fact.correct]?.trim(), fact.id);
  }
});

test('each everyday prompt opens an existing exhibit and can be discovered through its place filter', () => {
  const ids = new Set(facts.map(f => f.id));
  assert.deepEqual(new Set(Object.values(everyday).map(entry => entry.place)), new Set(Object.keys(places)));
  for (const [id, entry] of Object.entries(everyday)) {
    assert.ok(ids.has(id), id);
    assert.match(entry.text, /[א-ת]/, id);
  }
});
