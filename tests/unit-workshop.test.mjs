import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { validateDoc } from '../api/src/protocol.js';
import { unitAction, unitLessons, unitStage, unitVoice } from '../unit-workshop.js';
import { readResearch } from '../research-engine.js';
import { mergeProgressKey } from '../progress-merge.js';
import { researchTracks, researchKey } from '../research-tracks.js';

test('Luma has a packaged recording for every model, question and explanation', async () => {
  const sandbox = { window: {} };
  runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), sandbox);
  const catalog = sandbox.window.AstroVoiceLines;
  const ids = new Set();
  for (const [topic, lesson] of Object.entries(unitLessons)) {
    const stages = [['intro'], ['guide'], ['guide-result']];
    for (const index of lesson.cases.keys()) stages.push(['try', index], ['result', index]);
    for (const [phase, sample] of stages) {
      const expected = unitVoice(topic, phase, sample);
      const clip = catalog[expected.id];
      assert.equal(clip?.text, expected.text, expected.id);
      assert.equal(clip.speaker, 'luma', expected.id);
      if (phase === 'guide' || phase === 'try') {
        assert.match(clip.src, new RegExp('^\\./assets/guides/' + expected.id + '\\.[a-f0-9]{16}\\.mp3$'));
        const task = phase === 'guide' ? lesson.guided : lesson.cases[sample];
        assert.ok(clip.text.includes(task.prompt));
        for (const [i, ordinal] of ['ראשונה','שנייה','שלישית'].entries()) {
          assert.ok(clip.text.includes('אפשרות ' + ordinal + '. ' + task.choices[i]), expected.id);
        }
      } else assert.equal(clip.src, './assets/voices/' + expected.id + '.mp3');
      assert.ok((await stat(new URL('../' + clip.src, import.meta.url))).size > 0);
      assert.ok(!ids.has(expected.id), expected.id);
      ids.add(expected.id);
    }
  }
});

test('all units workshops require a guided response and certify three distinct transfers', () => {
  for (const [id, lesson] of Object.entries(unitLessons)) {
    const s = readResearch();
    unitAction(s, 'open', id);
    unitAction(s, 'next');
    unitAction(s, 'answer', (lesson.guided.answer + 1) % 3);
    unitAction(s, 'next');
    assert.equal(unitStage(s.units).phase, 'guide');
    unitAction(s, 'answer', lesson.guided.answer);
    unitAction(s, 'next');
    for (let i = 0; i < lesson.cases.length; i++) {
      const stage = unitStage(s.units);
      assert.equal(stage.phase, 'try');
      assert.equal(stage.sample, i);
      assert.equal(new Set(stage.task.choices).size, 3);
      assert.equal(unitVoice(id, 'try', i).text.includes(stage.task.why), false);
      unitAction(s,'answer',stage.task.answer);
      unitAction(s,'next');
    }
    const repeated = unitStage(s.units);
    unitAction(s,'answer',(repeated.task.answer + 1) % 3);
    assert.equal(Object.keys(s.units.topics[id].proofs).length,3);
    validateDoc('research',s);
    assert.equal(s.answers,0);
    assert.deepEqual(readResearch(JSON.parse(JSON.stringify(s))).units,s.units);
    assert.match(researchTracks()['class-measure'].summary(s).detail,/3/);
  }
});

test('simultaneous units investigations preserve both proofs, the saved step and existing scored run', () => {
  const base = readResearch();
  base.runs['class-measure'] = {id:'kept',index:2,current:{phase:'question',key:'ruler'},results:[]};
  unitAction(base,'open','kilo');
  unitAction(base,'next');
  unitAction(base,'answer',unitLessons.kilo.guided.answer);
  unitAction(base,'next');
  const local=structuredClone(base), remote=structuredClone(base);
  unitAction(local,'answer',unitLessons.kilo.cases[0].answer);
  unitAction(remote,'answer',(unitLessons.kilo.cases[0].answer + 1) % 3);
  unitAction(remote,'next');
  unitAction(remote,'answer',unitLessons.kilo.cases[1].answer);
  unitAction(remote,'open','tools');
  unitAction(remote,'next');
  const merged=mergeProgressKey(researchKey,base,local,remote);
  assert.equal(merged.units.open,'tools');
  assert.equal(unitStage(merged.units).phase,'guide');
  assert.deepEqual(merged.units.topics.kilo.proofs,{0:true,1:true});
  assert.deepEqual(merged.runs['class-measure'],base.runs['class-measure']);
  assert.deepEqual(mergeProgressKey(researchKey,merged,merged,merged),merged);
});
