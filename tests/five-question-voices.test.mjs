import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveQuestionNarration, mountFiveGame } from '../five-player.js';
import { fiveGames } from '../five-curriculum.js';
import { makeFiveProblem } from '../five-model.js';
import { fiveAlgebra, fiveChoiceTask } from '../five-algebra.js';
import { fiveQuestionVoiceLines } from '../five-question-voices.js';
import { fiveVoices } from '../five-voices.js';
import { choiceFeedback, valueFeedback } from '../five-feedback.js';

const recorded = new Map([...fiveVoices, ...fiveQuestionVoiceLines].map(line => [line.id, line.text]));

test('all 18 stations use stable Kepler prompts and keep changing quantities out of automatic audio', () => {
  const heard = new Set();
  for (const {id} of fiveGames) for (const level of [0,1,2]) {
    const byPhase = new Map();
    for (const seed of [0,1,2,3,2792764217,0xffffffff]) {
      const p = makeFiveProblem(id,level,seed);
      const algebra = fiveAlgebra(p);
      for (const phase of ['equation','operation','value']) {
        const context = fiveQuestionNarration(p,algebra,phase);
        const {recordingId} = context;
        assert.equal(context.id, 'five-question-'+id+'-'+level+'-'+seed+'-'+phase);
        assert.equal(context.speaker,'kepler');
        assert.equal(context.exactOnly,true);
        assert.equal(context.guideId,recordingId);
        assert.ok(recorded.has(recordingId),recordingId);
        assert.doesNotMatch(recorded.get(recordingId),/[0-9=×÷x]|אפשרות ראשונה|התשובה היא/);
        assert.equal(context.spokenAfter,undefined);
        assert.equal(context.afterId,undefined);
        if (byPhase.has(phase)) assert.equal(recordingId,byPhase.get(phase));
        byPhase.set(phase,recordingId);
        heard.add(recordingId);
        if (phase==='value') {
          assert.equal(context.text,recorded.get(recordingId));
          assert.equal(context.deviceText,undefined);
        } else {
          const task = fiveChoiceTask(algebra,phase,seed);
          assert.equal(context.deviceText,task.text);
          assert.match(context.deviceText,/אפשרות ראשונה.+אפשרות שנייה.+אפשרות שלישית/);
        }
      }
    }
    assert.equal(new Set(byPhase.values()).size,3);
  }
  assert.equal(new Set(fiveQuestionVoiceLines.map(line=>line.id)).size,fiveQuestionVoiceLines.length);
  for (const line of fiveQuestionVoiceLines) {
    assert.equal(line.speaker,'kepler');
    assert.ok(heard.has(line.id),line.id);
  }
});

test('the actual worksheet uses the weights cue, keeps help separate, and changes cues after correct choices', t => {
  const previous = new Map();
  const root = new EventTarget();
  root.contains = () => true;
  root.querySelector = () => null;
  root.querySelectorAll = () => [];
  for (const [key,value] of Object.entries({
    window:new EventTarget(), document:new EventTarget(), matchMedia:() => new EventTarget(),
    ResizeObserver:class {observe(){} disconnect(){}}
  })) {
    previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    globalThis[key]=value;
  }
  t.after(() => {
    for (const [key,value] of previous) {
      if (value) Object.defineProperty(globalThis,key,value);
      else delete globalThis[key];
    }
  });
  const voices = [];
  const seed = 2792764217;
  const p = makeFiveProblem('balance',0,seed);
  const a = fiveAlgebra(p);
  const task = phase => fiveChoiceTask(a,phase,seed);
  const start = {gameId:p.id, level:p.level, mode:'placement'};
  const dispose = mountFiveGame(root,{setNarration:ctx => voices.push(ctx)}, {
    ...start, draft:{schema:1,...start,seeds:[seed,12,34],phase:'equation',settings:p.solution}
  });
  t.after(dispose);
  function click(dataset) {
    root.closest = () => ({dataset,hasAttribute:name => name==='data-five-option' && 'fiveOption' in dataset});
    root.dispatchEvent(new Event('click'));
  }
  function pick(phase,correct) {
    click({fiveOption:task(phase).ordered.findIndex(choice => choice.correct===correct)});
  }
  function pickText(phase,text) {
    click({fiveOption:task(phase).ordered.findIndex(choice => choice.text===text)});
  }
  const plain = text => text.replace(/[\u2066-\u2069]/g,'');
  assert.equal(voices.at(-1).recordingId,'five-ask-equation-balance');
  // Each miss is answered aloud, and the reason for this very choice is
  // offered to the device voice. The first one may not be offered again.
  for (const index of [1,2]) {
    pickText('equation',a.equations[index]);
    assert.equal(voices.at(-1).recordingId,'five-phase-retry');
    assert.equal(voices.at(-1).text,recorded.get('five-phase-retry'));
    assert.ok(voices.at(-1).deviceText.endsWith(plain(choiceFeedback(p,a,'equation',index))));
    assert.equal(root.innerHTML.match(/disabled data-tried/g).length,index);
    assert.ok(root.innerHTML.includes('data-five-canvas') || root.innerHTML.includes('fl-scale'),'The picture stays beside the answer');
  }
  assert.notEqual(voices.at(-1).id,voices.at(-2).id,'A second miss is not mistaken for the first one');
  const answers = voices.length;
  pickText('equation',a.equations[1]);
  assert.equal(voices.length,answers,'An answer that was already ruled out is not counted twice');
  pick('equation',true);
  assert.equal(voices.at(-1).recordingId,'five-ask-operation-weights');
  assert.match(recorded.get(voices.at(-1).recordingId), /משקולות.*איזון/);
  assert.ok(root.innerHTML.includes(a.goal));
  assert.equal(voices.at(-1).deviceText,task('operation').text);
  pick('operation',false);
  const wrong=task('operation').ordered.find(choice=>!choice.correct);
  assert.equal(voices.at(-1).id,wrong.text===a.actions[1]?'five-try-add':'five-try-left');
  assert.match(root.innerHTML,/fl-scale/);
  assert.equal(voices.at(-1).deviceText,undefined);
  assert.ok(root.innerHTML.includes(a.goal),'The question stays above the answer to a wrong step');
  click({fiveAct:'tip'});
  assert.equal(voices.at(-1).id,'five-phase-tip');
  click({fiveAct:'tip'});
  assert.equal(voices.at(-1).recordingId,'five-ask-operation-weights','The same button folds the hint away');
  pick('operation',true);
  assert.equal(voices.at(-1).recordingId,'five-ask-value-balance');
  root.dataset={};
  root.hasAttribute = name => ['data-five-answer','data-five-form'].includes(name);
  // An empty field is a reminder. It neither counts as a miss nor sounds like one.
  const asked = voices.length;
  root.dispatchEvent(new Event('submit'));
  assert.match(root.innerHTML,/data-kind="notice"/);
  assert.ok(voices.slice(asked).every(line=>line.recordingId==='five-ask-value-balance'));
  root.value=String(a.target+1);
  root.dispatchEvent(new Event('input'));
  root.dispatchEvent(new Event('submit'));
  assert.equal(voices.at(-1).recordingId,'five-phase-retry');
  assert.ok(voices.at(-1).deviceText.endsWith(plain(valueFeedback(p,a,a.target+1))));
  root.value=String(a.target);
  root.dispatchEvent(new Event('input'));
  root.dispatchEvent(new Event('submit'));
  assert.equal(voices.at(-1).id,'five-balance-step-verify');
});
