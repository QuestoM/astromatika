import test from 'node:test';
import assert from 'node:assert/strict';
import { numbers } from '../practice-numbers.js';

const numerals = value => Array.from(value.matchAll(/\d+(?:\.\d+)?/g),m => Number(m[0]));
const contexts = [0,1,2,3,4,5];
const variants = Array.from({length:12},(_,i)=>i);
const puzzles = skill => contexts.flatMap(c=>variants.map(v=>skill.make(c,v)));

// Solve from the displayed Hebrew and printed givens, independently of both
// the diagram and the implementation's private parameter tables.
function solveStory(id,question) {
  const values = numerals(question);
  const [first,second,third,fourth,fifth] = values;
  switch (id) {
    case 'n-part': {
      const [total,a,b] = question.startsWith('ב־') ? [third,first,second] : values;
      assert.ok(a>0 && a<b && total%b===0);
      const outside = /אינן זוהרות|אין לווייתן|מחכים לתרגום|לא נבטו|אין חץ|יש לתנין/.test(question);
      return outside ? total-total*a/b : total*a/b;
    }
    case 'n-combine': {
      const left = first*second/third, right = first*fourth/fifth;
      assert.ok(Number.isInteger(left) && Number.isInteger(right));
      assert.ok(left>0 && right>0 && left+right<=first);
      return left+right;
    }
    case 'n-decimal': {
      const subtract = /עדיין בכובע|נשארו במכל|גזרנו ממנו/.test(question);
      return subtract ? first-second : first+second;
    }
    case 'n-percent':
      assert.ok(first!==100 && second>0 && second<100);
      return second*first/100;
    case 'n-change':
      return first*(/גדל|מוסיפים/.test(question) ? 100+second : 100-second)/100;
    case 'n-ratio': {
      const a = values.length===2 ? 1 : second, b = values.at(-1);
      const target = /מהמדבקות עגולות|כמה גזרים|כמה חיילים/.test(question) ? a : b;
      assert.equal(first%(a+b),0);
      return first*target/(a+b);
    }
    case 'n-rate':
      return /במשך|מכרה|בתוך/.test(question) ? second/first : first/second;
    case 'n-recipe':
      assert.notEqual(first,third);
      return second*third/first;
    case 'n-scale':
      if (values.length===3) {
        assert.equal(first,1);
        return third*second;
      }
      return /אורך הדרך בס״מ במפה|גובהה בציור|אורכו בתוכנית/.test(question) ? second/first : second*first;
    default:
      assert.fail('No independent check for '+id);
  }
}

// Arithmetic only. The final formula must teach the same operation as the
// story, not just print the right answer after the equals sign.
function evaluateFormula(equation) {
  const tokens = equation.match(/\d+(?:\.\d+)?|[+−×÷/()]/g);
  assert.equal(tokens.join(''),equation.replaceAll(' ',''));
  let i = 0;
  function atom() {
    if (tokens[i]!=='(') return Number(tokens[i++]);
    i++;
    const result = sum();
    assert.equal(tokens[i++],')');
    return result;
  }
  function product() {
    let value = atom();
    while (['×','÷','/'].includes(tokens[i])) {
      const op = tokens[i++], right = atom();
      value = op==='×' ? value*right : value/right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (['+','−'].includes(tokens[i])) value += (tokens[i++]==='+' ? 1 : -1)*product();
    return value;
  }
  const result = sum();
  assert.equal(i,tokens.length);
  return result;
}

test('nine ordered skills, six recognisable settings per skill and twelve distinct number sets per setting',()=>{
  assert.deepEqual(numbers.map(s=>s.id),[
    'n-part','n-combine','n-decimal','n-percent','n-change','n-ratio','n-rate','n-recipe','n-scale',
  ]);
  const questions = new Set();
  for (const skill of numbers) {
    assert.ok(skill.title.length<=20 && skill.intro.length<=100);
    assert.match(skill.intro,/^[א-ת ,.!?]+$/);
    const scenes = new Set();
    for (const c of contexts) {
      const q = variants.map(v=>skill.make(c,v).question);
      scenes.add(q[0].replace(/[\d.]+/g,'#'));
      assert.equal(new Set(q.map(value=>numerals(value).join(','))).size,12,skill.id);
      for (const value of q) questions.add(value);
    }
    assert.equal(scenes.size,6,skill.id);
  }
  assert.equal(questions.size,648);
});

for (const skill of numbers) {
  test(skill.id+' matches stories, equations, units and exact keypad answers in all 72 cases',()=>{
    for (const p of puzzles(skill)) {
      const {question,hint,work,equation,answer,unit,trap} = p;
      for (const [value,limit] of [[question,110],[hint,85],[work,100],[unit,12],[trap.why,85]]) {
        assert.match(value,/[א-ת]/);
        assert.ok(value.length<=limit,value);
        assert.doesNotMatch(value,/undefined|null|NaN|https?:|[<>{}\n]/);
        assert.doesNotMatch(value.replace(/\u2066[\d/%:]+\u2069/g,''),/[\u2066-\u2069]/);
      }
      assert.ok(question.endsWith('?'),question);
      assert.notEqual(trap.value,answer,question);
      for (const n of [answer,trap.value]) {
        assert.ok(n>0 && n<=99999 && n===Number(n.toFixed(2)),String(n)+' '+question);
      }
      assert.ok(Math.abs(answer-solveStory(skill.id,question))<1e-8,question);
      assert.ok(equation.length<=27,equation);
      const [left,right,...extra] = equation.split(' = ');
      assert.equal(extra.length,0);
      assert.equal(right,String(answer));
      assert.ok(Math.abs(answer-evaluateFormula(left))<1e-8,equation);
      assert.ok(numerals(work).includes(answer),work);
    }
  });
}

test('the story, clue and solution are stable, separate and render as local, labelled SVG fragments',()=>{
  for (const skill of numbers) for (const c of contexts) for (const v of variants) {
    const p = skill.make(c,v), resumed = skill.make(c,v);
    assert.equal(JSON.stringify(p),JSON.stringify(resumed));
    const frames = [0,1,2].map(step => p.art(step));
    assert.equal(new Set(frames).size,3,p.question);
    for (const [step,frame] of frames.entries()) {
      assert.equal(resumed.art(step),frame);
      assert.doesNotMatch(frame,/NaN|Infinity|undefined|null|(?:href|id|on\w+|style)=|url\(/);
      const tags = [...frame.matchAll(/<(\/)?([a-z]+)([^>]*)>/g)];
      const open = [];
      for (const [,close,name,attrs] of tags) {
        assert.ok(['rect','text','circle','path','g'].includes(name));
        if (close) assert.equal(open.pop(),name);
        else if (!attrs.endsWith('/')) open.push(name);
        if (!close && name==='text') {
          assert.match(attrs,/text-anchor="middle"/);
          assert.match(attrs,/font-size="1[3-7]"/);
        }
        assert.match(attrs,/^(?: [\w-]+="[^"]*")*\/?$/);
      }
      assert.deepEqual(open,[]);
      if (step>0) assert.match(frame,/class="pr-ink"/);
      if (step<2) assert.doesNotMatch(frame,/>[^<]*=\s*\d/,p.question);
    }
  }
});
