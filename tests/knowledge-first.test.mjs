import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, timelines } from '../knowledge-games.js';
import { firstGames, gameClues, knowledgeFirstVoiceLines, nextFirstStep } from '../knowledge-first.js';

test('a rehearsal choice has its own consequence and a fresh check before the named game', () => {
  for (const [mode,game] of Object.entries(firstGames)) {
    assert.equal(nextFirstStep(mode,'show','demo-next'),'try');
    assert.equal(nextFirstStep(mode,'try','demo-next'),'try','a choice cannot be completed with Next');
    for (const [pick,result] of [[game.trialAnswer,'hit'],[1-game.trialAnswer,'miss']]) {
      assert.equal(nextFirstStep(mode,'try','demo-pick',pick),result);
      assert.equal(nextFirstStep(mode,result,'demo-next'),result==='hit'?'check':'try');
    }
    assert.equal(nextFirstStep(mode,'check','demo-pick',1-game.checkAnswer),'retry');
    assert.equal(nextFirstStep(mode,'retry','demo-next'),'check');
    assert.equal(nextFirstStep(mode,'check','demo-pick',game.checkAnswer),'done');
    assert.equal(nextFirstStep(mode,'done','demo-next'),null);
    assert.notEqual(game.steps.hit.scene,game.steps.miss.scene);
    assert.notEqual(game.steps.try.scene,game.steps.check.scene);
  }
});

test('every evidence case and timeline opens one clue specific to its question', () => {
  const items=[...cases,...timelines];
  assert.deepEqual(Object.keys(gameClues).sort(),items.map(item=>item.id).sort());
  assert.equal(new Set(Object.values(gameClues)).size,items.length);
  for (const item of items) {
    const lines=knowledgeFirstVoiceLines.filter(line=>line.id===item.id+'-clue');
    assert.equal(lines.length,1);
    assert.equal(lines[0].text,gameClues[item.id]);
  }
});
