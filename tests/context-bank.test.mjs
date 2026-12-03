import assert from 'node:assert/strict';
import test from 'node:test';
import { contextBank, contextGuides, contextVariantCount, makeContextVariant } from '../bank-context.js';

const normalized = (text, question) => text.replaceAll(question.word, '@');
const conceptOf = (id) => id.replace(/-\d+$/, '');
const families = ['tool', 'action', 'place', 'trait', 'role', 'contrast', 'cause', 'spatial'];

test('228 distinct authored passages cover every difficulty within each inference family', () => {
  assert.equal(contextBank.length, 228);
  assert.equal(new Set(contextBank.map((q) => q.id)).size, 228);
  assert.equal(new Set(contextBank.map((q) => q.variantGroup)).size, 228);
  assert.equal(new Set(contextBank.map((q) => normalized(q.context, q))).size, 228);
  assert.equal(new Set(contextBank.map((q) => q.word)).size, 228);
  assert.deepEqual(Object.keys(contextGuides).sort(), [...families].sort());
  for (const family of families) {
    for (const level of [1, 2, 3]) {
      assert.equal(contextBank.filter((q) => q.family === family && q.level === level).length, family === 'spatial' ? 6 : 10);
    }
    const g = contextGuides[family];
    assert.ok(g.title && g.example && g.explanation);
    assert.ok(!contextBank.some((q) => q.context === g.example || q.choices.includes(g.example)));
  }
  for (const q of contextBank) {
    assert.equal(q.variantGroup, q.id);
    assert.ok(q.context.includes(q.word), q.id);
    assert.ok(q.context.includes(q.clue), q.id);
    assert.ok(q.explanation.includes(q.clue), q.id);
    assert.ok(q.hint && q.prompt);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(
      q.choices.every((t) => t.includes(q.word)),
      q.id,
    );
    assert.doesNotMatch([q.context, ...q.choices, q.explanation].join(''), /[@\[\]<>]/);
    assert.match(q.word, /[\u05b0-\u05bc]/u);
    assert.deepEqual(makeContextVariant(q.id, 0), q);
  }
});

test('every transfer deck offers one example of its target meaning and three distinct same-family foil meanings', () => {
  // Catalog the transfer sentences separately from the passages and question wording.
  const owner = new Map();
  for (const base of contextBank.filter((q) => q.level === 1)) {
    for (let i = 0; i < 3; i++) {
      const q = makeContextVariant(base.id, i);
      const transfer = normalized(q.choices[q.answer], q);
      assert.equal(owner.has(transfer), false, 'Duplicate transfer sentence: ' + transfer);
      owner.set(transfer, { concept: conceptOf(q.id), family: q.family });
    }
  }
  assert.equal(owner.size, 228);
  assert.equal(contextVariantCount, 810);
  for (const base of contextBank) {
    const seen = new Set(),
      applications = new Set(),
      foils = new Set(),
      positions = new Set();
    for (let i = 0; i < contextVariantCount; i++) {
      const q = makeContextVariant(base.id, i);
      assert.equal(q.id, base.id);
      assert.equal(q.variantGroup, base.id);
      assert.equal(q.context, base.context);
      assert.equal(q.word, base.word);
      assert.equal(q.level, base.level);
      const choices = q.choices.map((text) => normalized(text, q));
      const meanings = choices.map((text) => owner.get(text));
      assert.ok(
        meanings.every((m) => m?.family === base.family),
        base.id,
      );
      assert.equal(new Set(meanings.map((m) => m.concept)).size, 4, base.id);
      assert.equal(meanings[q.answer].concept, conceptOf(base.id));
      meanings.forEach((m, j) => {
        if (j !== q.answer) foils.add(m.concept);
      });
      applications.add(choices[q.answer]);
      positions.add(q.answer);
      seen.add([...choices].sort().join('|'));
    }
    assert.equal(seen.size, 810, 'Answer order alone does not create a variant');
    assert.equal(applications.size, 3);
    assert.equal(foils.size, 5);
    assert.equal(positions.size, 4);
    assert.deepEqual(makeContextVariant(base.id, contextVariantCount), base);
  }
});

test('selected transfer examples preserve the inferred property, role or direction', () => {
  const checks = [
    ['context-spatial-under-1', /מים שיטפטפו|להביט|הביטו למעלה|כשהרמתי/],
    ['context-tool-strainer-1', /המים יצאו|להוציא ממנו את עלי|העלים והמים המשיכו/],
    ['context-action-halve-2', /שתי ערימות של עשרה|מחצית מהקלפים|שני נתחים שווים/],
    ['context-place-library-3', /שאלנו אוסף|להאריך את השאלת|לקחת הביתה ולהחזיר/],
    ['context-trait-elastic-1', /חזר לגובהו|התכווץ למידתו|שב להיצמד/],
    ['context-role-mediator-3', /לנסח הסכם משותף|להגיע לפשרה בעצמנו|שתי הלהקות בחרו/],
    ['context-contrast-optional-2', /שוויתר עליו|למי שרוצה|בלי לאבד את המקום/],
    ['context-cause-prerequisite-1', /עוד צריך לעבור|צריך גם חיבור|אינו מבטיח/],
    ['context-cause-backup-3', /למקרה שהמפתח|אם הקובץ המקורי|רק אם מאגר המים/],
  ];
  for (const [id, pattern] of checks) {
    for (let i = 0; i < 3; i++) {
      const q = makeContextVariant(id, i);
      assert.match(q.choices[q.answer], pattern, id);
      for (const [j, choice] of q.choices.entries())
        if (j !== q.answer) assert.doesNotMatch(choice, pattern, id);
    }
  }
});

test('invalid passage or variant requests cannot return a different question', () => {
  assert.throws(() => makeContextVariant('no-such-passage'), RangeError);
  for (const v of [-1, 0.5, NaN, Infinity])
    assert.throws(() => makeContextVariant(contextBank[0].id, v), RangeError);
});
