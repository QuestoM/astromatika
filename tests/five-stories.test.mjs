import test from 'node:test';
import assert from 'node:assert/strict';
import { transferProblems } from '../math-transfer-lines.js';
import { algebraHint, equationFeedback, numberFeedback, shownEquation } from '../five-story-hints.js';
import { storyInstrument, substituteSides } from '../five-story-models.js';
import { paintStory } from '../five-story-art.js';
import { afterStories } from '../five-road.js';
import { fiveGames } from '../five-curriculum.js';
import { fiveSummary } from '../five-progress.js';
import { collisions, plain, recorder } from './five-canvas.mjs';

const story = id => transferProblems.find(p => p.id === 'five-transfer-'+id);
// A minus sign that is not isolated jumps to the far side of its number.
const looseMinus = /(^|[^\d)])[-−]\d/;
const outsideIsolates = text => text.replace(/\u2066[^\u2069]*\u2069/g,'');

test('Every wrong equation gets an explanation of its own', () => {
  const seen = new Set();
  for (const p of transferProblems) p.options.forEach((option, i) => {
    if (i === p.correct) return;
    const text = equationFeedback(p,i), label = p.id+' '+option;
    assert.ok(text && text.length > 25,label);
    assert.ok(!seen.has(text),label+' repeats another explanation');
    seen.add(text);
    // It describes the story behind this equation, and leaves the choice to her.
    const right = p.options[p.correct];
    for (const form of [right,shownEquation(right)]) assert.ok(!plain(text).includes(form),label);
    assert.match(plain(text),/[.?]$/,label);
    assert.doesNotMatch(outsideIsolates(text),looseMinus,label);
  });
  assert.equal(seen.size,72);
});

test('Equations are written the way she writes them, with the same meaning', () => {
  assert.equal(shownEquation('6 + 4×x = 26'),'6 + 4x = 26');
  assert.equal(shownEquation('2×(x + 3) = 14'),'2·(x + 3) = 14');
  assert.equal(shownEquation('(7 − 3) × x = 12'),'(7 − 3)·x = 12');
  assert.equal(shownEquation('x = 4 + 5×6'),'x = 4 + 5×6');
  const equations = transferProblems.flatMap(p => [...p.options,p.model,algebraHint(p)[1]]);
  for (const equation of equations) {
    const shown = shownEquation(equation);
    assert.doesNotMatch(shown,/× ?x/,equation);
    const back = shown.replace(/(\d)x/g,'$1×x').replaceAll('·','×').replaceAll(' ','');
    assert.equal(back,equation.replaceAll(' ',''));
  }
});

test('A wrong number is explained without printing the solution', () => {
  for (const p of transferProblems) for (let n=-30; n<=420; n++) {
    if (n === p.answer) continue;
    const text = numberFeedback(p,n), label = p.id+' x = '+n;
    assert.ok(text.length > 20,label);
    assert.doesNotMatch(outsideIsolates(text),looseMinus,label);
    assert.doesNotMatch(text,/undefined|NaN|null|Infinity/,label);
    const [left,right] = p.model.split(' = ');
    if (left === 'x' || p.game === 'chance') {
      // Here the other side of the equation is the answer itself.
      const given = right.match(/\d+/g).map(Number).concat(n, left.match(/\d+/g)?.map(Number) || []);
      const printed = plain(text).match(/\d+/g)?.map(Number) || [];
      for (const number of printed) assert.ok(number !== p.answer || given.includes(number),label+' prints '+number+': '+text);
    }
    const sides = plain(text).match(/^בהצבה התקבל (−?[\d.,]+) באגף השמאלי ו־(−?[\d.,]+) בימני/);
    if (sides) assert.deepEqual(sides.slice(1).map(v => Number(v.replace('−','-').replaceAll(',',''))),
      substituteSides(p.model,n).map(v => Number(v.toFixed(4))),label);
  }
});

test('Familiar slips in a story are recognised', () => {
  assert.match(numberFeedback(story('linear-1-1'),20),/20 הוא הערך של \u20664x\u2069.*x לבדו/);
  assert.match(numberFeedback(story('graph-2-2'),5),/הסימן לא.*לאיזה כיוון/);
  assert.match(numberFeedback(story('balance-1-1'),-6),/הכמות בסיפור הזה חיובית/);
  assert.match(numberFeedback(story('growth-1-1'),1000),/גדול מדי.*x שווה לתרגיל שבצד ימין/);
  assert.match(numberFeedback(story('chance-1-1'),26),/26 מתוך 100 גדול מדי.*שווה ל־1 מתוך 4/);
  // Only the picture may be compared with a number that is truly hers.
  for (const p of transferProblems) {
    const lab = storyInstrument(p);
    assert.ok(lab.target >= lab.min && lab.target <= lab.max && (lab.target-lab.min)%lab.step === 0,p.id);
  }
});

test('Every story picture stays whole and readable on any glass, at every dial value', () => {
  globalThis.window = {devicePixelRatio:1};
  try {
    for (const [width,height] of [[820,640],[368,330],[298,150],[264,188],[398,225]]) for (const p of transferProblems) {
      const lab = storyInstrument(p);
      for (let n=lab.min; n<=lab.max; n+=lab.step) {
        const {canvas,points,texts} = recorder(width,height), label = p.id+' at '+n+' on '+width+'x'+height;
        paintStory(canvas,lab,n);
        assert.ok(points.length > 4,label);
        for (const [x,y] of points) assert.ok(x>=-1 && x<=width+1 && y>=-1 && y<=height+1,label+' draws at '+Math.round(x)+','+Math.round(y));
        for (const {text,pixels} of texts) {
          assert.doesNotMatch(outsideIsolates(text),looseMinus,label);
          assert.doesNotMatch(text,/\u2069[.,]?\d/,label+' keeps a fraction in one piece');
          if (width>=298) assert.ok(pixels>=11.5 || /^[★·●]$/.test(text),label+' writes '+text+' at '+pixels.toFixed(1)+'px');
        }
        assert.deepEqual(collisions(texts),[],label+' writes one word over another');
      }
    }
  } finally { delete globalThis.window; }
});

test('After both stories the next step is open practice, then other stories, then the map', () => {
  const linear = fiveGames.find(game => game.id === 'linear');
  const state = saved => fiveSummary(saved);
  const both = ['linear/0/0','linear/0/1'];
  assert.equal(afterStories(state({transfers:both}),linear).href,'#five/linear/play/1');
  const second = afterStories(state({transfers:both,completed:{linear:[0]}}),linear);
  assert.equal(second.href,'#five/linear/play/2');
  assert.match(second.label,/^לשלב 2 · /);
  const all = {completed:{linear:[0,1,2]}};
  assert.equal(afterStories(state({transfers:both,...all}),linear).href,'#five/linear/transfer/2');
  const everything = [0,1,2].flatMap(level => [0,1].map(i => 'linear/'+level+'/'+i));
  assert.equal(afterStories(state({transfers:everything,...all}),linear).href,'#five/map/1/linear');
});
