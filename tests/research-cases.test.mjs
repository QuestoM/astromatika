import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { validateDoc } from '../api/src/protocol.js';
import { mergeProgressKey } from '../progress-merge.js';
import { research, researchKey } from '../research-tracks.js';
import { questionIndex, readResearch, startFlight, presented, revealHint, answerQuestion, nextQuestion } from '../research-engine.js';
import { recordedExplanation, recordedQuestion } from '../research-narration.js';
import { createInquiry } from '../research-inquiry.js';

const sandbox = {window:{}};
runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'),sandbox);
const clips = sandbox.window.AstroVoiceLines;
const entries = {analogies:'missing', context:'intent', logic:'proof', quant:'plan'};
const banks = Object.fromEntries(await Promise.all(Object.keys(entries).map(async id => [id,await research[id].load()])));
const index = questionIndex(banks);

for (const [domain, family] of Object.entries(entries)) {
  const skill = domain+'/'+family;
  const cards = index.byDomain[domain].filter(q=>q.skill===skill);
  test(skill+' has three levels of distinct, fully narrated cases and matching follow-ups', () => {
    assert.equal(banks[domain].featured, family);
    assert.equal(new Set(cards.map(q=>q.context)).size, cards.length);
    for(const level of [1,2,3]) assert.ok(cards.filter(q=>q.level===level).length>=5);
    for(const q of cards){
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(q.hint && q.explanation);
      const question=recordedQuestion(q), answer=recordedExplanation(q);
      for(const line of [question,answer]) {
        assert.equal(clips[line.id].speaker,'kepler');
        assert.equal(clips[line.id].text,line.text);
      }
      const marks=clips[question.id].marks;
      assert.equal(marks.length,4);
      assert.ok(marks.every((t,i)=>t>(marks[i-1]||0)));
      assert.equal(presented(index,{key:q.key,variant:3}),q);
      const guide=banks[domain].guides[family];
      assert.ok(guide.example && guide.explanation);
      const fresh=createInquiry(index,q,guide,'transfer');
      assert.equal(fresh.level,q.level);
      assert.notEqual(fresh.group,q.group);
      if(domain==='context') {
        assert.ok(q.context.includes(q.clue));
        assert.ok(createInquiry(index,q,guide,'reason').context.endsWith(q.clue));
      }
    }
  });

  test(skill+' survives reload, practice, recovery and a second device', () => {
    const runRound = (random, assist) => {
      let state=readResearch();
      const seen=new Set();
      for(let i=0;i<5;i++){
        const run=startFlight(state,domain,index,random,skill);
        const q=presented(index,run.current);
        assert.equal(q.skill,skill);
        assert.equal(q.level,assist ? 1 : Math.floor(i/2)+1);
        assert.ok(!seen.has(q.group));
        seen.add(q.group);
        if(assist) revealHint(run);
        answerQuestion(state,run,index,q.answer);
        nextQuestion(state,run,index,random);
        state=readResearch(JSON.parse(JSON.stringify(state)));
        validateDoc('research',state);
      }
      return state;
    };
    const guided=runRound(()=>0,true);
    assert.equal(guided.skills[skill].clean,0);
    assert.ok(guided.due[skill]);
    const a=runRound(()=>0,false), b=runRound(()=>.99,false);
    const joined=mergeProgressKey(researchKey,{},a,b);
    validateDoc('research',joined);
    assert.deepEqual(joined.skills[skill].counts,{1:2,2:2,3:2});
    const same=mergeProgressKey(researchKey,{},a,a);
    assert.equal(same.skills[skill].counts[3],1);
  });
}
