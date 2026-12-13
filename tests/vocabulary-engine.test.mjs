import assert from 'node:assert/strict';
import test from 'node:test';
import {activeLists, addEntry, advanceRound, answerTurn, beginRound, contextSentence, newList, parkRound,
  resumeParkedRound, vocabularyState, wordPool} from '../vocabulary-engine.js';
import {vocabularyTrack} from '../vocabulary-track.js';

const day = 86400000;
const start = 100 * day;
const seed = () => 0.3125;
const words = [
  ['flower','פרח',1,'A pink flower grows here.'], ['leaf','עלה',1,'A leaf falls from the tree.'],
  ['tree','עץ',1,'The tree has a long branch.'], ['bird','ציפור',1,'I see a small bird.'],
  ['rain','גשם',1,'We can hear the rain.'], ['desk','שולחן',2], ['roof','גג',2],
].map(([en,he,band,example]) => ({id:'word-'+en,en,he,band,example}));
function solve(state, at = start) {
  const c = state.run.current;
  if (c.mode === 'flash') c.phase = 'revealed';
  const answer = c.mode === 'type' ? state.run.wordSnapshots.find(w => w.id === c.key).en : c.correctIndex;
  assert.ok(answerTurn(state, answer, at));
  assert.ok(advanceRound(state,words,at,seed));
}

test('all independent modes, card-only scores and mixed encounters survive serialization', () => {
  for (const mode of ['flash','meaning','word','listen','type','context','mixed']) {
    let state = vocabularyState();
    const r = beginRound(state,words,{mode,band:1},start,seed);
    assert.equal(r.wordSnapshots.length,5);
    assert.equal(r.steps.length,mode==='mixed' ? 10 : 5);
    if (mode==='mixed') assert.deepEqual(r.steps.slice(0,3),['flash','flash','meaning']);
    while (state.run) {
      const current = state.run.current;
      if (current.options) {
        assert.equal(new Set(current.options).size,4);
        const word = r.wordSnapshots.find(w => w.id === current.key);
        assert.equal(current.options[current.correctIndex],['context','word'].includes(current.mode) ? word.en : word.he);
      }
      solve(state);
      state = vocabularyState(JSON.parse(JSON.stringify(state)));
    }
    assert.equal(state.last.right,mode==='flash' ? 0 : 5);
    assert.equal(state.last.independent,state.last.right);
    assert.equal(state.last.cards,['mixed','flash'].includes(mode) ? 5 : 0);
    assert.equal(state.stats.rounds,1);
    if (mode==='flash') {
      assert.equal(state.words['word-leaf'].stage,0);
      assert.ok(vocabularyTrack.summary(state).journal.includes('כרטיסיות'));
    }
  }
});

test('repair, hint, daily proof and growing intervals stay separate', () => {
  const state=vocabularyState(), list=newList(state,'הגינה');
  addEntry(list,'leaf','עלה',words);
  const begin = now => beginRound(state,words,{listId:list.id,mode:'type'},now,seed);
  const key = 'word-leaf';
  begin(start);
  assert.ok(answerTurn(state,'wrong',start));
  assert.equal(answerTurn(state,'leaf',start),false);
  assert.equal(state.words[key].due,start+600000);
  assert.deepEqual(state.run.items,[key,key]);
  advanceRound(state,words,start,seed);
  state.run.current.hinted=true;
  solve(state,start);
  assert.equal(state.last.independent,0);
  assert.equal(state.words[key].stage,0);
  begin(start+1000);assert.ok(answerTurn(state,'  LEAF ',start+1000));
  assert.equal(state.words[key].stage,1);
  const firstDue=state.words[key].due;
  advanceRound(state,words,start+1000,seed);
  begin(start+12000);solve(state,start+12000);
  assert.equal(state.words[key].stage,1);
  assert.equal(state.words[key].due,firstDue);
  for (const [offset,stage,delay] of [[1,2,3],[4,3,7],[11,4,14],[25,5,30],[55,6,60],[115,6,60]]) {
    const now=start+offset*day;begin(now);solve(state,now);
    assert.equal(state.words[key].stage,stage);
    assert.equal(state.words[key].due,now+delay*day);
  }
  assert.equal(vocabularyTrack.summary(state).done,1);
});

test('due words share a round with discoveries and future reviews are used last', () => {
  const state=vocabularyState(), enlarged=Array.from({length:14},(_,i)=>({id:'word-'+i,en:'term'+i,he:'מילה'+i,band:1}));
  enlarged.slice(0,8).forEach((w,i)=>{state.words[w.id]={due:start+i-day,stage:0,seen:1,correct:0};});
  state.words[enlarged[8].id]={due:start+day,stage:1,seen:1,correct:1};
  const run=beginRound(state,enlarged,{mode:'meaning'},start,seed);
  assert.deepEqual(run.items,[0,1,2,9,10].map(i=>'word-'+i));
  assert.equal(wordPool(state,words,{band:2}).length,2);
});

test('custom glosses, source snapshots and parked rounds preserve their original question', () => {
  const s=vocabularyState(), one=newList(s,'שיעורי בית');
  assert.equal(addEntry(one,'Leaf','עלה',words).id,'word-leaf');
  assert.equal(addEntry(one,' LEAF','עלה ',words),null);
  const other=addEntry(one,'leaf','דף בספר',words);
  assert.ok(other.id.startsWith('custom-'));
  assert.equal(wordPool(s,words,{listId:one.id})[0].example,words[1].example);
  const main=beginRound(s,words,{mode:'mixed'},start,seed);
  main.current.phase='revealed';const snapshot=structuredClone(main.current);
  parkRound(s);
  const local=beginRound(s,words,{mode:'word',listId:one.id},start,seed);
  one.entries=[];one.deleted=true;
  assert.equal(activeLists(s).length,0);
  assert.equal(local.wordSnapshots.length,2);
  resumeParkedRound(s,main.id);
  assert.deepEqual(s.run.current,snapshot);
  assert.ok(s.parked[local.id]);
  while(s.run?.id===main.id) solve(s,start);
  assert.equal(s.last.id,main.id);
  assert.equal(s.run.id,local.id);
});

test('sentence practice blanks whole words and handles unavailable sentences', () => {
  assert.equal(contextSentence({en:'he',example:'The map he has is here.'}),'The map ____ has is here.');
  assert.equal(contextSentence({en:'sea',example:'A seal swims.'}),'');
  assert.equal(contextSentence({en:'rain',example:'Rain falls when rain clouds gather.'}),'____ falls when ____ clouds gather.');
  assert.equal(beginRound(vocabularyState(),words,{mode:'context',band:2}),null);
  const state=vocabularyState(), run=beginRound(state,words,{mode:'meaning'},start,seed);
  assert.equal(answerTurn(state,-1,start),false);
  assert.equal(answerTurn(state,run.current.options.length,start),false);
  assert.equal(advanceRound(state,words,start),false);
});

test('published atlas supplies whole-word bilingual contexts in every band and a Pip guide for every mode', async () => {
  const [{vocabulary}, {examples}, {vocabularyRecordings}] = await Promise.all([
    import('../vocabulary-data.js'), import('../vocabulary-examples.js'), import('../vocabulary-narration.js'),
  ]);
  const authored=vocabulary.filter(w=>w.example);
  assert.equal(vocabulary.length,5000);
  assert.equal(new Set(authored.map(w=>w.band)).size,10);
  for (const w of authored) {
    const sentence=contextSentence(w);
    assert.ok(sentence.includes('____'),w.en);
    assert.match(w.exampleHe,/[א-ת]/u);
    assert.deepEqual(examples[w.en.toLowerCase()],[w.example,w.exampleHe]);
  }
  for (const id of ['welcome','flash','revealed','meaning','word','listen','personal','type','context-clue','correct','again','results']) {
    const script=vocabularyRecordings['vocabulary-pip-'+id];
    assert.equal(script.speaker,'pip');
    assert.match(script.text,/[א-ת]/u);
  }
});

test('every authored scene offers its own alternatives in context mode', async () => {
  const [{wordScenes}, {vocabulary}] = await Promise.all([import('../vocabulary-scenes.js'), import('../vocabulary-data.js')]);
  for (const [name, scene] of Object.entries(wordScenes)) {
    const word = vocabulary.find(w => w.en.toLowerCase() === name);
    assert.equal(word.example, scene.sentence);
    const run = beginRound(vocabularyState(), [word], {mode:'context'}, start, seed);
    assert.equal(run.current.mode, 'context');
    assert.equal(run.current.options[run.current.correctIndex], word.en);
    assert.deepEqual(new Set(run.current.options), new Set([word.en, ...scene.foils]));
  }
});

test('Pip numbers the published options in the order of the current turn, independent of the right answer', async () => {
  const { vocabularyChoiceReader } = await import('../vocabulary-narration.js');
  const read = vocabularyChoiceReader(words);
  for (const mode of ['meaning','word','listen','context','type','flash']) {
    const state = vocabularyState();
    beginRound(state, words, {mode,band:1}, start, seed);
    while (state.run) {
      const run = state.run, c = run.current;
      const speech = read(run);
      if (c.options) {
        assert.ok(speech.includes('בחרי'), c.mode);
        for (const [i, ordinal] of ['ראשונה','שנייה','שלישית','רביעית'].entries())
          assert.ok(speech.includes('אפשרות ' + ordinal + '. ' + c.options[i] + '.'), c.mode);
        const word = words.find(w => w.id === c.key);
        if (c.mode === 'context') {
          assert.ok(speech.includes(contextSentence(word).replaceAll('____','blank')));
          assert.ok(!speech.includes(word.example));
        }
        if (c.mode === 'listen') {
          assert.equal(speech, word.en + '. ' + read(run,true));
          assert.ok(!read(run,true).includes(word.en));
        }
        assert.equal(read({...run,current:{...c,correctIndex:(c.correctIndex+1)%4}}),speech);
        assert.equal(read({...run,current:{...c,phase:'feedback'}}),undefined);
        assert.equal(read({...run,source:'list'}),undefined);
        assert.equal(read({...run,listId:'mine'}),undefined);
        assert.equal(read({...run,current:{...c,options:[...c.options,'פרט אישי']}}),undefined);
        assert.equal(read({...run,current:{...c,key:'custom-secret'}}),undefined);
      } else assert.equal(speech, undefined);
      solve(state);
    }
  }
});
