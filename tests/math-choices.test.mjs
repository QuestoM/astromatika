import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { fiveChoiceTask, fiveAlgebra, orderedFiveChoices } from '../five-algebra.js';
import { makeFiveProblem } from '../five-model.js';
import { fiveGames } from '../five-curriculum.js';
import { fiveOrientation, orientationVoiceLines } from '../five-orientation.js';
import { transferProblems, mathTransferLines } from '../math-transfer-lines.js';
import { flightQuestionText, readEquation } from '../math-speech.js';

function assertReadInOrder(text, labels) {
  const ordinals = ['ראשונה', 'שנייה', 'שלישית', 'רביעית'];
  const suffix = Array.from(labels, (label, i) => 'אפשרות '+ordinals[i]+'. '+label+'.').join(' ');
  assert.ok(text.endsWith(suffix), text);
  assert.match(text.slice(0,-suffix.length), /בחרי/);
}

test('the 24 prediction recordings and 36 story problems follow the actual answer buttons', () => {
  const scripts = new Map([...orientationVoiceLines, ...mathTransferLines].map(line=>[line.id,line.text]));
  const seen = new Set();
  for (const game of fiveGames) {
    const modes = [[0,'default'],[1,'default'],[2,'default'],[0,'free']];
    if (game.id === 'linear') modes.push([0,'race']);
    for (const [level,mode] of modes) {
      const lesson = fiveOrientation(game.id, level, mode);
      const id = lesson.voice.try;
      assertReadInOrder(scripts.get(id),lesson.choices);
      seen.add(id);
    }
  }
  assert.equal(seen.size,24);
  for (const p of transferProblems) {
    assertReadInOrder(scripts.get(p.id),p.options.map(readEquation));
    assert.doesNotMatch(scripts.get(p.id+'-story'), /אפשרות ראשונה/);
  }
  assert.equal(transferProblems.length,36);
});

test('all algebra phases and seed rotations read the graded order, including compact notation', () => {
  assert.equal(readEquation('3x² / (−2) = -6'),'3 כפול איקס בריבוע חלקי פתח סוגריים מינוס 2 סגור סוגריים שווה מינוס 6');
  for (const {id} of fiveGames) for (let level=0;level<3;level++) {
    for (const seed of [1,2,3,4199,0xffffffff]) {
      const a = fiveAlgebra(makeFiveProblem(id,level,seed));
      for (const phase of ['equation','operation']) {
        const eq = phase==='equation';
        const task = fiveChoiceTask(a,phase,seed);
        const buttons = orderedFiveChoices(eq?a.equations:a.actions,(seed+(eq?0:13))>>>0);
        assert.deepEqual(task.ordered.map(({text,correct})=>({text,correct})),buttons);
        assertReadInOrder(task.text,buttons.map(choice=>readEquation(choice.text)));
        assert.doesNotMatch(task.text,/[·²×÷=xXY/]|כפול ימין|undefined/);
        if(eq) assert.doesNotMatch(task.text.split('אפשרות ראשונה')[0],/ שווה /);
      }
    }
  }
});

test('four reasoning worlds in both routes narrate each seeded shuffle and keep hints private', async () => {
  const html = await readFile(new URL('../math.html',import.meta.url),'utf8');
  const ctx = {window:{}};
  runInNewContext(html.slice(html.indexOf('  var math ='),html.indexOf('  // work/offline-src/play.js')),ctx);
  for (const src of ['math-field.js','math-deep.js'])
    runInNewContext(await readFile(new URL('../'+src,import.meta.url),'utf8'),ctx);
  for (let world=0;world<4;world++) for (let level=0;level<6;level++) for (let item=0;item<5;item++) {
    for (const field of [true,false]) for (let seed=0;seed<10;seed++) {
      const q = ctx.getQuestion(world,level,item,seed,field);
      for (const exam of [true,false]) {
        const text = flightQuestionText(q,exam);
        assertReadInOrder(text,q.options);
        const retry = flightQuestionText(q,false,[0,2]);
        assertReadInOrder(retry,[q.options[1],q.options[3]]);
        assert.ok(!retry.includes('אפשרות שלישית'));
        assert.equal(text.includes('לסיום, בחרי בבדיקה'),!exam);
        assert.ok(!text.includes(q.explanation) && !text.includes(q.hint));
        assert.doesNotMatch(text,/[★◆◇→×÷=]|undefined/);
        if (q.display?.includes('[')) assert.match(text,/בסוגריים (?:\d|סימן שאלה)/);
      }
    }
  }
});
