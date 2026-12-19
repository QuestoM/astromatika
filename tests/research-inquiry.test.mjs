import test from 'node:test';
import assert from 'node:assert/strict';
import { research } from '../research-tracks.js';
import { questionIndex, readResearch, startFlight, answerQuestion, nextQuestion, presented } from '../research-engine.js';
import { createInquiry } from '../research-inquiry.js';
import {
  narrateResearch, recordedExplanation, recordedOrder, recordedQuestion, researchFeedback,
  researchFieldRecordings, researchRecordings,
} from '../research-narration.js';
import { makeContextVariant } from '../bank-context.js';

test('every scored question supports an explainable concept check and a distinct same-skill transfer', async () => {
  for (const [domain, station] of Object.entries(research)) {
    if (!station.load) continue;
    const bank = await station.load();
    const index = questionIndex({[domain]: bank});
    for (const q of index.byDomain[domain]) {
      const guide = bank.guides[q.family];
      const reason = createInquiry(index, q, guide, 'reason');
      const transfer = createInquiry(index, q, guide, 'transfer');
      assert.ok(reason.prompt && reason.context && reason.explanation && reason.choices[reason.answer], q.key);
      assert.equal(new Set(reason.choices).size, 4, q.key);
      assert.equal(transfer.skill, q.skill);
      assert.notEqual(transfer.group, q.group);
      assert.notEqual(transfer.context + transfer.prompt, q.context + q.prompt);
      assert.equal(createInquiry(index, q, guide, 'transfer', {key: transfer.key}), transfer);
    }
  }
});

test('context inference uses the particular clue and distinct meanings of the current passage', () => {
  const q = makeContextVariant('context-tool-strainer-1', 405);
  assert.ok(q.inquiry.context.includes(q.clue));
  assert.match(q.inquiry.choices[q.inquiry.answer], /נוזל/);
});

test('each recording matches its displayed answers by position, including English and clock options', async () => {
  const ids = new Set();
  for (const [domain, station] of Object.entries(research)) {
    assert.ok(researchRecordings.some(line => line.id === 'research-' + domain + '-welcome'));
    if (!['class-clock','class-measure','logic','english-radio','english-words'].includes(domain)) continue;
    const bank = await station.load();
    for (const item of bank.items) {
      const q = {...item, domain};
      const clip = recordedQuestion(q);
      assert.match(clip.id, /^[a-z][a-z0-9-]+$/);
      assert.ok(clip.text.includes(q.prompt));
      const order = recordedOrder(q);
      assert.ok(clip.text.includes('בחרי'));
      assert.deepEqual(order.slice().sort(),[0,1,2,3]);
      for (const [i, ordinal] of ['ראשונה','שנייה','שלישית','רביעית'].entries()) {
        assert.ok(clip.text.includes('אפשרות ' + ordinal + '. ' + q.choices[order[i]]), clip.id);
      }
      assert.deepEqual(recordedQuestion(q,order),clip);
      assert.equal(recordedQuestion(q,[...order].reverse()), null);
      assert.equal(recordedQuestion(q,[...order,0]), null);
      assert.deepEqual(recordedQuestion({...q,answer: (q.answer + 1) % 4}),clip);
      assert.equal(recordedQuestion({...q, choices:[...q.choices].reverse()}).id, clip.id);
      assert.notEqual(recordedQuestion({...q, prompt:q.prompt+'!'}).id, clip.id);
      assert.ok(!ids.has(clip.id));
      ids.add(clip.id);
    }
  }
});

test('visible clues entail a unique ordering or elimination answer', async () => {
  const { items } = await research.logic.load();
  const permutations = arr => arr.length ? arr.flatMap(x => permutations(arr.filter(y => x !== y)).map(rest => [x,...rest])) : [[]];
  for (const q of items.filter(q => ['order','eliminate'].includes(q.family))) {
    const [a,b,c,d] = q.choices;
    const mentioned = pair => q.context.includes(pair);
    if (q.family === 'eliminate') {
      const possible = q.choices.filter(x => {
        if (q.level === 1) return mentioned(a + ', ' + c + ' ו' + d) && ![a,c,d].includes(x);
        if (q.level === 2) return mentioned(a + ' ו' + b + ' הודפסו') && mentioned(b + ' ו' + c + ' הוקפו')
          && [a,b].includes(x) && [b,c].includes(x);
        return mentioned(a + ' או ' + b) && [x === a || x === b, x === b, x === c].filter(Boolean).length === 2;
      });
      assert.deepEqual(possible,[q.choices[q.answer]]);
    } else {
      const possible = permutations(q.choices).filter(order => {
        const pos = x => order.indexOf(x);
        if (q.level === 1) return mentioned(b + ' עבר אחרי ' + a) && pos(a) < pos(b);
        if (q.level === 2) return mentioned(b + ' עבר לפני ' + c) && mentioned(a + ' עבר לפני ' + b)
          && pos(a) < pos(b) && pos(b) < pos(c) && pos(d) === 3;
        return mentioned(c + ' עבר מיד אחרי ' + b) && mentioned(a + ' עבר לפני ' + c)
          && pos(c) === pos(b)+1 && pos(a) < pos(c) && pos(d) === 3;
      });
      assert.ok(possible.length);
      if (q.level === 1)
        assert.deepEqual(q.choices.filter(x => possible.every(o => o.indexOf(x) < o.indexOf(b))), [q.choices[q.answer]]);
      else assert.deepEqual([...new Set(possible.map(o => o[q.level === 2 ? 0 : 1]))],[q.choices[q.answer]]);
    }
  }
});

test('stable post-answer recordings share only identical explanations in the same voice', async () => {
  const clips = new Map();
  for (const [domain, station] of Object.entries(research)) {
    if (!station.load) continue;
    const recordable = ['english-words', 'english-radio', 'class-clock', 'class-measure', 'logic'].includes(domain);
    const bank = await station.load();
    for (const item of bank.items) {
      const q = { ...item, domain }, clip = recordedExplanation(q);
      if (!recordable && !q.instruction) { assert.equal(clip, null); continue; }
      assert.equal(clip.text, q.explanation.trim());
      assert.notEqual(recordedQuestion(q).id, clip.id);
      assert.deepEqual(recordedExplanation({ ...q, correct: false, choice: 1 }), clip);
      assert.deepEqual(recordedExplanation({ ...q, correct: true, choice: 0 }), clip);
      assert.notEqual(recordedExplanation({ ...q, explanation: q.explanation + '!' }).id, clip.id);
      if (clips.has(clip.id)) assert.deepEqual(clips.get(clip.id), clip);
      clips.set(clip.id, clip);
    }
  }
  assert.equal(clips.size, new Set([...clips.values()].map(clip => clip.speaker + '/' + clip.text)).size);
});

test('new flights display the exact recorded order and preserve it when reopened', async () => {
  for (const domain of ['class-clock','class-measure','logic','english-radio','english-words']) {
    const index = questionIndex({[domain]:await research[domain].load()});
    const state = readResearch();
    const run = startFlight(state, domain, index);
    while (state.runs[domain]) {
      const c = run.current, q = presented(index, c);
      assert.deepEqual(c.order, recordedOrder(q));
      const saved = readResearch(JSON.parse(JSON.stringify(state))).runs[domain].current;
      assert.deepEqual(recordedQuestion(q, saved.order), recordedQuestion(q));
      answerQuestion(state, run, index, q.answer);
      nextQuestion(state, run, index);
    }
  }
});

test('dynamic puzzles and restored questions read all buttons in their actual order', () => {
  const root = {
    querySelector: css => css === '.rq-play' ? {dataset:{domain:'analogies'}} : null,
    querySelectorAll: css => css === '.rq-choice' ?
      ['לוח←טוש','אבן←קיר','מזלג←אוכל','כף←רגל'].map(textContent => ({querySelector:()=>({textContent})})) : [],
  };
  const result=narrateResearch(root,'expedition','flight','question','sample');
  assert.equal(result.guideId,'research-field-analogies');
  assert.match(result.text,/בחרי זוג.+אפשרות ראשונה\. לוח, ואז טוש\. אפשרות שנייה\. אבן, ואז קיר\. אפשרות שלישית\. מזלג, ואז אוכל\. אפשרות רביעית\. כף, ואז רגל\./);
});

test('mixed flights use the active puzzle strategy only when it fits this step', () => {
  const card = { dataset:{} };
  const root = {
    querySelector: css => css === '.rq-play' ? card : null,
    querySelectorAll: css => css === '.rq-choice'
      ? ['א','ב'].map(textContent => ({querySelector:()=>({textContent})})) : [],
  };
  const step = phase => narrateResearch(root, 'expedition', 'flight', phase, 'sample');
  assert.equal(narrateResearch(root, 'expedition', 'welcome').id, 'research-expedition-welcome');
  for (const domain of ['analogies', 'context', 'quant']) {
    card.dataset = {domain};
    for (const phase of ['question','transfer']) {
      const cue = step(phase);
      assert.equal(cue.guideId, 'research-field-' + domain);
      assert.equal(cue.exactOnly, false);
      assert.ok(researchFieldRecordings.some(line => line.id === cue.guideId));
    }
    for (const phase of ['reason','hint','feedback','review','example','recall','topics']) {
      assert.equal(step(phase).guideId, undefined);
      assert.equal(step(phase).exactOnly, true);
    }
    card.dataset.instruction = 'בחרי חשבון מתאים';
    assert.equal(step('question').exactOnly, true);
    assert.match(step('question').text, /בחרי חשבון מתאים/);
  }
  card.dataset = {domain:'logic'};
  assert.equal(step('question').guideId, undefined);
});

test('answers use the recorded explanation when available and a verdict with optional detail otherwise', () => {
  const narration = {id:'puzzle', speaker:'kepler', text:'ההסבר שהופיע בפתרון'};
  const explanation = {id:'research-explain-pip-example', speaker:'pip', text:'הסבר מוקלט'};
  for (const right of [false, true]) {
    const result = right ? 'right' : 'miss';
    const exact = researchFeedback(narration, right, explanation);
    assert.equal(exact.recordingId, 'reply-pip-' + result);
    assert.equal(exact.afterId, explanation.id);
    assert.ok(exact.text.endsWith(explanation.text));
    const dynamic = researchFeedback(narration, right, null);
    assert.equal(dynamic.recordingId, 'research-field-' + result);
    assert.equal(dynamic.deviceText, narration.text);
    assert.equal(dynamic.afterId, undefined);
    assert.equal(researchFeedback({...narration,speaker:'luma'}, right).recordingId, 'reply-luma-' + result);
  }
});
