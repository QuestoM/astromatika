import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';
import { makeFiveProblem, readFive } from '../five-model.js';
import { fiveAlgebra } from '../five-algebra.js';
import { choiceFeedback, modelFeedback, valueFeedback } from '../five-feedback.js';
import { initialSettings } from '../five-model.js';
import { stepGuide } from '../five-step-guide.js';
import { transferProblems } from '../math-transfer-lines.js';
import { knob, math, prose, signed } from '../five-frame.js';

const words = html => html.replace(/<[^>]*>/g,'').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const outside = html => html.replace(/<bdi[^>]*>.*?<\/bdi>/g,' ');

test('an equation keeps its order and may only continue on a new line from an equals sign', () => {
  assert.equal(math('x + 3 = 9'),'<bdi dir="ltr"><span class="fl-run">x + 3</span> <span class="fl-run">= 9</span></bdi>');
  assert.equal(math('2 × 4'),'<bdi dir="ltr"><span class="fl-run">2 × 4</span></bdi>');
  const chain = '2x + 2 = 6   ⇒   2x = 4';
  assert.equal(math(chain).match(/fl-run/g).length,4);
  assert.equal(words(math(chain)),chain);
  assert.equal(words(math('a < b & "c"')),'a < b & "c"');
});

test('a sum, a negative number and an amount with its unit stay whole inside a Hebrew sentence', () => {
  const pieces = text => [...prose(text).matchAll(/class="fl-run">(.*?)<\/span>|<bdi dir="ltr" class="fl-run">(.*?)<\/bdi>/g)].map(m => m[1] || m[2]);
  assert.deepEqual(pieces('חישבנו 6 ÷ 2 = 3 ואז 5 − 3.'),['6 ÷ 2 = 3','5 − 3']);
  assert.deepEqual(pieces('אורך הצלע x + 3, והשטח 12·x².'),['x + 3','12·x²']);
  assert.deepEqual(pieces('שילמנו 40 ₪ על 1,200 מ׳ ועוד 2.5 ק״מ'),['40 ₪','1,200 מ׳','2.5 ק״מ']);
  assert.deepEqual(pieces('הגענו ל־-4 ולא ל־−12.'),['−4','−12']);
  assert.deepEqual(pieces('\u2066(-3, 2)\u2069 היא הכתובת'),['\u2066(−3, 2)\u2069']);
  assert.deepEqual(pieces('תשובה בלי מספרים.'),[]);
  assert.equal(prose('<b>5 + 1</b>'),'&lt;b&gt;<bdi dir="ltr" class="fl-run">5 + 1</bdi>&lt;/b&gt;');
});

test('a negative number carries the minus sign of the equation, in every place that shows one', () => {
  assert.equal(signed('x − 3 = -1'),'x − 3 = −1');
  assert.equal(signed(-5),'−5');
  assert.equal(signed(0),'0');
  assert.equal(signed('כתובת \u2066(-3, -1)\u2069'),'כתובת \u2066(−3, −1)\u2069');
  assert.equal(signed('אי-זוגי'),'אי-זוגי','a hyphen between words stays a hyphen');
  assert.equal(words(math('x + 5 = -3')),'x + 5 = −3');
  assert.match(knob({key:'x',label:'אופקי X',min:-5,max:5,value:-4}),/>−4<\/output>.*min="-5" max="5" step="1" value="-4"/);
});

test('no generated sentence loses a character or leaves a minus sign to the surrounding Hebrew', () => {
  const texts = new Set(transferProblems.flatMap(p => [p.story,p.question,p.why]));
  for (const {id} of fiveGames) for (const level of [0,1,2]) for (let seed=0;seed<90;seed++) {
    const p = makeFiveProblem(id,level,seed*7919+seed), algebra = fiveAlgebra(p);
    texts.add(p.prompt).add(algebra.variable).add(readFive(p,p.solution).explanation);
    texts.add(modelFeedback(p,readFive(p,initialSettings(p))));
    for (const phase of ['equation','operation']) for (const i of [1,2]) texts.add(choiceFeedback(p,algebra,phase,i));
    for (const n of [algebra.target+1,-algebra.target-1]) texts.add(valueFeedback(p,algebra,n));
    for (const phase of ['equation','operation','value']) {
      const guide = stepGuide(p,phase);
      texts.add(guide.meaning).add(guide.example).add(guide.definition);
    }
  }
  assert.ok(texts.size>2000);
  for (const text of texts) {
    const html = prose(text);
    assert.equal(words(html),signed(text));
    assert.doesNotMatch(words(html),/-\d/,text);
    assert.doesNotMatch(outside(html),/−\d/,text);
    assert.doesNotMatch(outside(html),/\d [+−×÷=] \d/,text);
  }
});
