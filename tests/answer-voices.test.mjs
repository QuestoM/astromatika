import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {replyVoices,replyBefore} from '../answer-voices.js';
import {cases,knowledgeGuideLines,gameOptions} from '../knowledge-games.js';
import {caseReasons} from '../knowledge-reasons.js';
import {topicSpeakers} from '../knowledge-narration.js';

test('all six guides can acknowledge an answer before giving its explanation', async()=>{
  const env={window:{}};
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url),'utf8'),env);
  const voices=env.window.AstroVoiceLines;
  assert.equal(replyVoices.length,42);
  for(const speaker of new Set(Object.values(topicSpeakers))) {
    for(const outcome of ['right','miss','again','second','third','later','ordered']) {
      const cue=replyBefore(speaker,outcome);
      assert.equal(voices[cue.id].speaker,speaker);
      assert.equal(voices[cue.id].text,cue.text);
      const after=replyBefore(speaker,outcome,{id:'next',text:'הסבר'});
      assert.equal(after.afterId,'next');
      assert.equal(after.text,cue.text+' הסבר');
      assert.ok(!cue.afterId);
    }
  }
});

test('each case distinguishes the actual recorded observation from a possible claim',()=>{
  for (const row of cases) {
    const find=suffix=>knowledgeGuideLines.find(c=>c.id===row.id+suffix).text;
    const observed=find('-interpret');
    const reason=caseReasons[row.id];
    assert.ok(observed.includes('״'+row.observation+'״'));
    assert.ok(observed.indexOf(row.observation)<observed.indexOf('מה אפשר להסיק'));
    assert.ok(observed.includes(reason.whyTest));
    assert.ok(find('-result').includes(reason.whyClaim));
    assert.ok(find('-overreach').includes(reason.overreach));
    for(const {i} of gameOptions(row,'investigate')) if(i!==row.correct)
      assert.ok(find('-retry-'+i).includes(reason.tries[i]));
  }
});
