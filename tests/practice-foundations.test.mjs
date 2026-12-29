import test from 'node:test';
import assert from 'node:assert/strict';
import { foundations, foundationDemos, foundationLab } from '../practice-foundations.js';

const numbers=text=>text.match(/\d+/g).map(Number);
const contexts=[0,1,2,3,4,5];
const variants=Array.from({length:12},(_,i)=>i);
const all=skill=>contexts.flatMap(c=>variants.map(v=>skill.make(c,v)));

test('each stop offers six scenes and twelve distinct sets of givens in each scene',()=>{
  assert.deepEqual(foundations.map(s=>s.id),[
    'n-fill','n-place','n-compare','n-bridge','n-back','n-groups','n-split','n-share','n-leftover',
  ]);
  const questions=new Set();
  for(const s of foundations) {
    assert.ok(s.title.length<=20 && s.intro.length<=100);
    const scenes=new Set();
    for(const c of contexts) {
      const givens=new Set();
      for(const v of variants) {
        const q=s.make(c,v);
        if(v===0)scenes.add(q.question.replace(/\d+/g,'#'));
        questions.add(q.question);
        givens.add(numbers(q.question).join(','));
        const resumed=s.make(c,v);
        assert.equal(JSON.stringify(q),JSON.stringify(resumed));
        for(const step of [0,1,2])assert.equal(q.art(step),resumed.art(step));
      }
      assert.equal(givens.size,12,s.id);
    }
    assert.equal(scenes.size,6,s.id);
  }
  assert.equal(questions.size,648);
});

// Recover the inputs from the story, not the generator's parameter tables.
// In the stamp album story the capacity comes before the number of stamps.
function givens(id,question) {
  const values=numbers(question);
  return id==='n-leftover' && question.startsWith('באלבום')?values.reverse():values;
}
function solve(id,question) {
  const [a,b,c]=givens(id,question);
  switch(id){
    case 'n-fill': return a-b;
    case 'n-place': assert.equal(b,10); return a*10+c;
    case 'n-compare': {
      assert.notEqual(a,b);
      const smaller=/המפסידה|הזול|הקצר|המהירה|פחות/.test(question);
      return smaller?Math.min(a,b):Math.max(a,b);
    }
    case 'n-bridge': return a+b;
    case 'n-back': return a-b;
    case 'n-groups':
    case 'n-split': return a*b;
    case 'n-share': return a/b;
    case 'n-leftover': return a%b;
    default: assert.fail('Missing story check for '+id);
  }
}
function verifyEquation(equation,answer) {
  const [expression,rhs,...rest]=equation.split(' = ');
  assert.deepEqual(rest,[]);
  assert.equal(rhs,String(answer));
  const terms=expression.replaceAll(' − ',' + -').split(' + ');
  const values=terms.map(term=>{
    assert.match(term,/^-?\d+(?: [×÷] \d+)?$/);
    const [left,op,right]=term.split(' ');
    if(!op)return Number(left);
    return op==='×'?left*right:left/right;
  });
  assert.equal(values.reduce((sum,value)=>sum+value),answer,equation);
}

for(const s of foundations)test(s.id+' stories, worked equations, likely mistakes and keypad answers agree',()=>{
  for(const q of all(s)) {
    for(const [text,limit] of [[q.question,110],[q.hint,85],[q.work,100],[q.unit,12],[q.trap.why,85]]) {
      assert.match(text,/[א-ת]/);
      assert.doesNotMatch(text,/NaN|undefined|[<>{}]/);
      assert.ok(text.length<=limit,text);
    }
    assert.ok(q.question.endsWith('?'));
    assert.equal(q.answer,solve(s.id,q.question),q.question);
    assert.notEqual(q.answer,q.trap.value,q.question);
    for(const n of [q.answer,q.trap.value])assert.match(String(n),/^\d{1,5}$/);
    assert.ok(numbers(q.work).includes(q.answer));
    verifyEquation(q.equation,q.answer);
  }
});

test('two examples per skill allow an alternative without giving away the answer',()=>{
  assert.deepEqual(Object.keys(foundationDemos),foundations.map(s=>s.id));
  for(const s of foundations) {
    const demos=[2,3].map(n=>foundationDemos[s.id](n));
    assert.notEqual(demos[0].answer,demos[1].answer);
    for(const demo of demos) {
      const {steps,answer}=demo;
      assert.equal(steps.length,3);
      assert.equal(new Set(steps.map(step=>step.art)).size,3);
      for(const step of steps) {
        assert.ok(step.body && step.art && step.equation);
        if(step!==steps[2])assert.ok(step.action);
      }
      verifyEquation(steps[2].equation,s.id==='n-fill'?10:answer);
      if(s.id==='n-fill')assert.equal(numbers(steps[2].equation)[1],answer);
    }
    for(const q of all(s)) {
      const demo=demos.find(d=>d.answer!==q.answer);
      assert.ok(demo.steps.every(step=>step.equation!==q.equation));
    }
  }
});

// Inspect the actual drawing primitives. The model must conserve the original
// number of counters while regrouping, splitting, sharing or packing them.
const count=(frame,tag,color)=>[...frame.matchAll(new RegExp('<'+tag+' [^>]*>','g'))]
  .filter(([item])=>!color || item.includes('fill="'+color+'"')).length;
const mint='#7bead5',gold='#ffda84',vacancy='#54768c';
test('all 1,944 boards have distinct labelled stages and model the exact quantities in the story',()=>{
  let exactPacks=0;
  for(const {id,make} of foundations) for(const c of contexts) for(const v of variants) {
    const q=make(c,v);
    const frames=[0,1,2].map(step=>q.art(step));
    const [before,hint,after]=frames;
    const [a,b,d]=givens(id,q.question);
    assert.equal(new Set(frames).size,3,q.question);
    for(const [step,frame] of frames.entries()) {
      assert.doesNotMatch(frame,/NaN|undefined|Infinity|href=|on\w+=|url\(/);
      if(step>0)assert.match(frame,/class="pr-ink"/);
      if(step<2)assert.doesNotMatch(frame,/>[^<]*=\s*\d/);
      for(const [tag,content] of frame.matchAll(/<text[^>]*>([^<]*)</g)) {
        assert.match(tag,/[א-ת]/.test(content)?/direction="rtl"/:/direction="ltr"/);
        assert.ok(Number(tag.match(/font-size="(\d+)"/)[1])>=14,tag);
      }
    }
    switch(id) {
      case 'n-fill':
        assert.deepEqual(frames.map(frame=>count(frame,'circle')),[b,b,a]);
        assert.equal(count(after,'circle',gold),q.answer);
        break;
      case 'n-place':
        assert.equal(count(before,'rect',mint),a*b);
        assert.equal(count(before,'rect',gold),d);
        break;
      case 'n-compare':
        assert.ok(after.includes('הוא '+q.answer+'<'));
        break;
      case 'n-bridge':
      case 'n-back': {
        const sign=id==='n-bridge'?'+':'−';
        const mid=(sign==='+'?Math.ceil:Math.floor)(a/10)*10;
        assert.ok(before.includes('>'+sign+b+'<'));
        assert.ok(hint.includes('>'+mid+'<'));
        assert.ok(hint.includes('>'+sign+Math.abs(mid-a)+'<'));
        assert.ok(after.includes('>'+sign+Math.abs(mid-q.answer)+'<'));
        assert.ok(after.includes('>'+q.answer+'<'));
        break;
      }
      case 'n-groups':
      case 'n-split':
        for(const frame of frames)assert.equal(count(frame,'circle'),a*b);
        if(id==='n-split')assert.equal(count(hint,'circle',mint),a*(b>10?10:5));
        else assert.equal(count(hint,'circle',mint),b);
        break;
      case 'n-share':
      case 'n-leftover':
        for(const frame of frames)assert.equal(count(frame,'circle')-count(frame,'circle',vacancy),a);
        assert.equal(count(hint,'circle',mint),b);
        assert.equal(count(after,'circle',gold),a%b);
        if(id==='n-leftover' && a%b===0)exactPacks++;
        break;
      default:assert.fail(id);
    }
  }
  assert.equal(exactPacks,12);
});

test('ship lab counts every star, including overshoots, without changing the solved puzzle',()=>{
  for(const {id,make} of foundations) for(const c of contexts) for(const v of variants) {
    const q=make(c,v),original=JSON.stringify(q);
    const lab=foundationLab({skill:id},q);
    if(id!=='n-fill') {
      assert.equal(lab,null);
      continue;
    }
    const [capacity,aboard]=numbers(q.question);
    assert.ok(lab.start<q.answer && lab.max>q.answer);
    for(let n=lab.min;n<=lab.max;n++) {
      const state=lab.at(n);
      assert.equal(state.ok,n===q.answer);
      assert.equal(state.equation,`${aboard} + ${n} = ${aboard+n}`);
      assert.equal(count(state.art,'path',mint),aboard);
      assert.equal(count(state.art,'path',gold),n);
      const outside=[...state.art.matchAll(/translate\(\S+ (\d+)\)/g)].filter(([,y])=>Number(y)>90);
      assert.equal(outside.length,Math.max(0,aboard+n-capacity));
      assert.equal(state.amount,n===1?'כוכב אחד':n+' כוכבים');
      if(n===q.answer+1)assert.match(state.note,/כוכב אחד/);
      if(n===q.answer-1)assert.match(state.note,/חלון אחד/);
    }
    assert.equal(JSON.stringify(q),original);
  }
});
