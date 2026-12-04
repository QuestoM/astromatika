import assert from 'node:assert/strict';
import test from 'node:test';
import { cases, timelines, gameOptions, knowledgeGuideLines } from '../knowledge-games.js';

test('game recordings enumerate each visible choice in order without a fixed answer position', () => {
  for (const [stage, items] of [['order', timelines], ['investigate', cases], ['interpret', cases]]) {
    const positions = new Set();
    const length = stage === 'interpret' ? 2 : 3;
    for (const item of items) {
      const options = gameOptions(item, stage);
      const spokenId = stage === 'interpret' ? item.id + '-interpret' : item.id;
      const spoken = knowledgeGuideLines.find(line => line.id === spokenId).text;
      assert.ok(spoken.endsWith(options.map(option => option.label).join('. ') + '.'), spokenId);
      assert.deepEqual(options.map(option => option.i).sort(), [...Array(length).keys()], spokenId);
      if (stage === 'order') assert.notDeepEqual(options.map(option => option.label), item.steps, spokenId);
      const answer = stage === 'investigate' ? item.correct : 0;
      positions.add(options.findIndex(option => option.i === answer));
    }
    assert.equal(positions.size, length, 'every answer position occurs in the ' + stage + ' guides');
  }
});
