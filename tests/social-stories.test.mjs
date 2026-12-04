import assert from 'node:assert/strict';
import test from 'node:test';
import { middotCards, middotInvitations, middotShelves, middotVoiceLines } from '../middot-cards.js';
import { feelingCases } from '../feelings-cases.js';
import { feelingsGuideLines } from '../feelings-narration.js';

test('both fictional endings have a matching narration and every story can be found by place', () => {
  const voices=new Map(middotVoiceLines.map(v=>[v.id,v.text]));
  for(const story of middotCards) {
    const shelves=middotShelves.filter(s=>s.settings.includes(story.setting));
    assert.equal(shelves.length,1,story.id+' can be found on one place shelf');
    const [a,b]=story.choices;
    assert.notEqual(a.response,b.response,story.id+' offers distinct consequences');
    for(const [suffix,choice,other] of [['a',a,b],['b',b,a]]) {
      const script=voices.get(story.id+'-'+suffix);
      assert.ok(script.includes(choice.label) && script.includes(choice.response), story.id+' records the selected path');
      assert.ok(!script.includes(other.response),story.id+' does not reveal the other version');
    }
    const coda=voices.get(story.id+'-try');
    assert.ok(coda.includes(story.reflection) && coda.includes(story.tryIt),story.id+' records the closing scene');
    assert.doesNotMatch(story.tryIt,/^(?:אם יתאים לך|אם תרצי, אפשר לחשוב|נסי לחשוב|שימי לב פעם|אפשר לחשוב בשקט)/,
      story.id+' closes inside the story');
  }
  const cards=new Set(middotCards.map(item=>item.id));
  for(const item of middotInvitations) {
    assert.ok(cards.has(item.card),'invitation opens a published story');
    assert.equal(voices.get(item.id),item.text,'invitation offers audio for its actual teaser');
  }
});

test('each feelings branch narrates only its own consequence', () => {
  const lines=new Map(feelingsGuideLines.map(line=>[line.id,line]));
  for(const story of feelingCases) {
    const effects=story.responses.map(response=>response.effect);
    assert.equal(new Set(effects).size,2,story.id+' has independent endings');
    for(const [i,suffix] of ['', '-b'].entries()) {
      const line=lines.get('feelings-reflect-'+story.id+suffix);
      assert.equal(line?.character,'luma');
      assert.equal(line.text,effects[i],story.id+' reads the selected fictional event');
    }
  }
});
