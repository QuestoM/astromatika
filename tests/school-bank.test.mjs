import test from 'node:test';
import assert from 'node:assert/strict';
import { schoolStations } from '../school-tracks.js';
import { questionIndex, startFlight, readResearch, acceptModel, answerQuestion, nextQuestion } from '../research-engine.js';

for (const [id, station] of Object.entries(schoolStations)) {
  test(id + ' has distinct playable choices and advances from examples to independent work', async () => {
    const bank = await station.load();
    const index = questionIndex({ [id]: bank });
    for (const q of bank.items) {
      assert.ok(bank.guides[q.family]);
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.ok(q.prompt && q.context && q.explanation && q.hint && q.choices[q.answer]);
    }
    for (const family of Object.keys(bank.guides)) {
      const state = readResearch();
      const levels = new Set();
      let independent = 0;
      for (let round = 0; round < 9; round++) {
        const run = startFlight(state, id, index, () => 0.42, id + '/' + family);
        while (state.runs[id]) {
          const q = index.byId.get(run.current.key);
          assert.equal(q.family, family);
          if (q.transfer) assert.equal(state.taught[q.group], true);
          if (run.current.phase === 'model') acceptModel(state, run, index);
          else independent++;
          answerQuestion(state, run, index, q.answer);
          levels.add(q.level);
          nextQuestion(state, run, index, () => 0.42);
        }
        if (round === 0) assert.ok(independent > 0, family + ' needs an independent turn');
      }
      assert.deepEqual([...levels].sort(), [1, 2, 3], family);
    }
  });
}
