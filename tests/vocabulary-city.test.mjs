import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDoc } from '../api/src/protocol.js';
import { mergeProgressKey } from '../progress-merge.js';
import { cityStops, cityScore, districts, districtStops, nextCityStop } from '../vocabulary-map.js';
import { cityPhrases, prepareVisit } from '../vocabulary-phrases.js';
import { vocabulary } from '../vocabulary-data.js';
import { vocabularyState, advanceRound, answerTurn, beginRound, contextSentence } from '../vocabulary-engine.js';

const start = 100 * 86400000;
const startAt = (state, stop) => beginRound(state, vocabulary, {visit:prepareVisit(stop, vocabulary)}, start);
const currentWord = run => run.wordSnapshots.find(w=>w.id === run.current.key);
function step(state, {hint=false, wrong=false}={}) {
  const {run} = state, c = run.current;
  if (c.mode === 'flash') c.phase='revealed';
  c.hinted = hint;
  const answer = c.mode === 'type' ? (wrong ? 'typo' : currentWord(run).en) : c.correctIndex ?? null;
  assert.ok(answerTurn(state,answer,start));
  assert.ok(advanceRound(state,vocabulary,start));
}
test('all city stops progress from recorded encounters to fresh contexts and unaided recall, surviving reloads', () => {
  let state=vocabularyState();
  assert.equal(new Set(cityStops.map(s=>s.id)).size,districts.length*4);
  assert.equal(districts.length,6);
  assert.equal(new Set(cityStops.flatMap(s=>s.words)).size,72);
  assert.equal(Object.keys(cityPhrases).length,72);
  for (const stop of cityStops) {
    assert.equal(nextCityStop(state).id,stop.id);
    const at=startAt(state,stop);
    assert.equal(at.visit,stop.id);
    assert.deepEqual(at.steps,['flash','listen','context','type'].flatMap(mode=>[mode,mode,mode]));
    for (const word of at.wordSnapshots) {
      assert.equal(word.id,'word-'+word.en);
      assert.ok(word.dialogue.toLowerCase().split(/[^a-z]+/).includes(word.en),word.en);
      assert.equal(contextSentence(word),cityPhrases[word.en].gap);
      assert.notEqual(word.example,word.dialogue);
      assert.equal(new Set([word.en,...word.foils]).size,4);
      for(const text of [word.meaning,word.dialogueHe,word.he,word.clue,word.exampleHe]) assert.match(text,/[א-ת]/u);
    }
    while (state.run) {
      validateDoc('vocabulary',state);
      state=vocabularyState(JSON.parse(JSON.stringify(state)));
      const {run} = state, c=run.current, w=currentWord(run);
      assert.equal(c.hinted,false);
      assert.equal(cityScore(state,stop),Math.max(0,run.index-9));
      if (c.mode==='listen' || c.mode==='context') {
        assert.equal(new Set(c.options).size,c.mode==='listen'?3:4);
        assert.equal(c.options[c.correctIndex],c.mode==='listen'?w.meaning:w.en);
      }
      step(state);
    }
    assert.equal(cityScore(state,stop),3);
    assert.equal(state.last.independent,9);
    assert.equal(state.last.cards,3);
    assert.equal(state.last.visit,stop.id);
  }
  assert.equal(state.stats.rounds,cityStops.length);
  assert.equal(Object.values(state.words).filter(w=>w.cityProof&&w.stage===1).length,72);
});
test('the road preserves existing stops and skips already mastered detours across districts', () => {
  const state = vocabularyState();
  for (const stop of cityStops.slice(0,12)) {
    startAt(state,stop);
    while (state.run) step(state);
  }
  assert.equal(nextCityStop(state).id,'camp');
  assert.equal(nextCityStop(state,{area:4}).id,'bakery');
  startAt(state,districtStops(3)[1]);
  assert.equal(nextCityStop(state).id,'trail');
  assert.equal(nextCityStop(state,{after:'camp'}).id,'trail');
  while (state.run) step(state);
  assert.equal(nextCityStop(state,{after:'camp'}).id,'falls');
  assert.equal(nextCityStop(state,{after:'robotics'}).id,'camp');
});
test('a targeted retry keeps real distractors but asks only for independently missing words', () => {
  const state=vocabularyState(), place=cityStops.at(-1);
  startAt(state,place);
  while (state.run) step(state,{hint:state.run.current.key === 'word-battery' && state.run.current.mode==='type'});
  assert.equal(cityScore(state,place),2);
  const visit=prepareVisit(place,vocabulary,state);
  const run=beginRound(state,vocabulary,{visit},start);
  assert.deepEqual(run.steps,['listen','context','type']);
  assert.deepEqual(run.items,Array(3).fill('word-battery'));
  assert.equal(run.current.options.length,3);
  while (state.run) step(state);
  assert.equal(cityScore(state,place),3);
  assert.equal(state.last.independent,3);
});
test('hinted or mistaken spelling must be retrieved again before the city awards writing credit',()=>{
  const base=vocabularyState(), stop=cityStops[0];
  startAt(base,stop);
  while (base.run.current.mode!=='type') step(base);
  const first=base.run.current.key;
  for(const assistance of [{hint:true},{wrong:true}]) {
    const state=structuredClone(base);
    step(state,assistance);
    assert.equal(cityScore(state,stop),0);
    assert.equal(state.run.items.at(-1),first);
    assert.equal(state.run.steps.at(-1),'type');
    assert.notEqual(state.run.current.key,first);
    while(state.run) step(state);
    assert.equal(cityScore(state,stop),3);
    assert.equal(state.last.right,assistance.hint?10:9);
    assert.equal(state.last.tried,10);
    const parallel=structuredClone(base);
    step(parallel,{wrong:true});
    const merged=mergeProgressKey('astromatika.vocabulary.v1',base,state,parallel);
    assert.equal(cityScore(merged,stop),3);
    assert.equal(merged.run,null);
    validateDoc('vocabulary',merged);
  }
});

test('each city encounter reads its alternatives without announcing the correct translation or revealing a missing word', async () => {
  const { vocabularyChoiceReader } = await import('../vocabulary-choices.js');
  const read = vocabularyChoiceReader(vocabulary);
  for (const stop of cityStops) {
    const state = vocabularyState();
    startAt(state, stop);
    while (state.run) {
      const run = state.run, w = currentWord(run), c = run.current;
      const spoken = read(run);
      if (c.options) {
        assert.ok(spoken.includes('בחרי'));
        assert.ok(!spoken.includes(w.clue));
        assert.ok(!spoken.includes(w.dialogueHe));
        assert.ok(!spoken.includes(w.exampleHe));
        if (c.mode === 'listen') {
          assert.ok(!spoken.includes('אפשרות רביעית'));
          assert.ok(!spoken.includes(w.dialogue));
        } else {
          assert.ok(spoken.includes(cityPhrases[w.en].gap.replaceAll('____', 'blank')));
          assert.ok(!spoken.includes(w.example));
        }
        for (const [index,option] of c.options.entries()) {
          const ordinal = ['ראשונה','שנייה','שלישית','רביעית'][index];
          assert.ok(spoken.includes('אפשרות ' + ordinal + '. ' + option));
        }
      } else assert.equal(spoken,undefined);
      step(state);
    }
  }
});
