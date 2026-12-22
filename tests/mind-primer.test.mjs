import test from 'node:test';
import assert from 'node:assert/strict';
import { mindIds, mindLevels } from '../mind-progress.js';
import { primer } from '../mind-primer.js';

test('every puzzle has a small worked example, a different attempt and an accessible description', () => {
  for (const id of mindIds) for (let level=1;level<=mindLevels;level++) {
    for (let round=0;round<8;round+=2) {
      const watch=primer(id,level,round);
      const attempt=primer(id,level,round+1);
      const where=[id,level,round].join('/');
      assert.notEqual(watch.art,attempt.art,where);
      for (const step of [watch,attempt]) {
        assert.notEqual(step.art,step.worked,where);
        assert.equal(new Set(step.options).size,2,where);
        assert.ok(step.options[step.answer],where);
        for (const text of [step.rule,step.ask,step.alt,step.why,step.retry,...step.options,step.art,step.worked]) {
          assert.ok(text.trim(),where);
          assert.doesNotMatch(text,/undefined|NaN|Infinity/,where);
        }
      }
    }
  }
});

test('advanced primers isolate the new operation', () => {
  const solve=(id,level,round=1)=>{
    const step=primer(id,level,round);
    return step.options[step.answer];
  };
  assert.equal(solve('rails',10),'11'); // 1 + 3 + 2, plus a five-minute stop
  assert.equal(solve('rails',11),'4');  // 1 + 1 + 2
  assert.equal(solve('rails',12),'9');  // 1 + 6 + 2
  assert.equal(solve('cargo',10),'12'); // (3+4) + (3+2)
  assert.equal(solve('cogs',5),'4'); // two turns of the larger gear
  assert.equal(solve('cogs',6),'2'); // four turns of the smaller gear
  assert.equal(solve('turn',5),'מימין'); // opposite turns cancel
});

test('the safe example speaks correctly about every symbol', () => {
  const seen=new Set();
  for (let level=1;level<=mindLevels;level++) for (let round=0;round<12;round++) {
    const {why}=primer('safe',level,round);
    const [,symbol]=/^רק הסמל (לב|טבעת|כוכב) נשאר באותו טור\./.exec(why) || [];
    if (symbol) seen.add(symbol);
    else assert.match(why,/^בכל טור מופיעים סמלים שונים/);
  }
  assert.deepEqual([...seen].sort(),['טבעת','כוכב','לב']);
});
