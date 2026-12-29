import assert from 'node:assert/strict';
import test from 'node:test';
import { everyday, everydayDemos, everydayLab } from '../practice-everyday.js';

const contexts=[0,1,2,3,4,5], variants=Array.from({length:12},(_,v)=>v);
const numerals=text=>[...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]));
const time=(h,m)=>{
  assert.ok(h>=0 && h<24 && m>=0 && m<60);
  return h*60+m;
};

// Solve the visible story, independently of the arithmetic behind its art.
function solve(id,text){
  const n=numerals(text);
  switch(id){
    case 'd-elapsed':{
      if(!n.length){
        assert.match(text,/בשמונה ועשרה ונגמר בשמונה וחצי/);
        return [20,'דקות'];
      }
      const [h,m,h2,m2]=n;
      return [time(h2,m2)-time(h,m),'דקות'];
    }
    case 'd-depart':{
      if(!n.length){
        assert.match(text,/ברבע לתשע.*רבע שעה.*אחרי שמונה/);
        return [30,'דקות'];
      }
      const [h,m,ride]=n;
      const walk=text.includes('ברגל')?n[3]:0;
      const minutes=time(h,m)-time(...n.slice(-2))-ride-walk;
      assert.ok(minutes>0 && minutes<60);
      return [minutes,'דקות'];
    }
    case 'd-checkout':{
      const [qty,price]=n;
      assert.ok([20,50,100,200].includes(n.at(-1)));
      return [n.at(-1)-qty*price-(text.includes('עט ב־')?n[2]:0),'שקלים'];
    }
    case 'd-saving':{
      const saved=n[0]-(text.includes('והוצאתי')?n[1]:0);
      return [(n.at(-1)-saved)/n.at(-2),'שבועות'];
    }
    case 'd-refill':return [(text.includes('לליטר אחד')?1:n[1])*1000-n[0],'מ״ל'];
    case 'd-weight':return [n[0]*1000-n[1]-(text.includes('ועוד')?n[2]:0),'גרם'];
    case 'd-rounding':{
      const place=text.includes('לעשרת הקרובה')?10:text.includes('למאה הקרובה')?100:1000;
      if(place===1000) assert.match(text,/לאלף הקרוב/);
      const unit=text.match(/\d+ ([א-ת]+)\./)[1];
      return [Math.round(n[0]/place)*place,unit];
    }
    case 'd-packs':{
      const [want,small,a,large,b]=n;
      assert.equal(want%small,0);
      assert.equal(want%large,0);
      return [Math.abs(want*a/small-want*b/large),'שקלים'];
    }
    case 'd-coupon':{
      const [price,percent,flat]=n;
      const reduced=price*(100-percent)/100;
      assert.notEqual(reduced,price-flat);
      return [Math.min(reduced,price-flat),'שקלים'];
    }
    default:assert.fail(id);
  }
}

function checkEquation(id,{answer,equation}){
  const [lhs,result]=equation.split(id==='d-rounding'?' ≈ ':' = ');
  assert.equal(result,String(answer));
  const [a,b,c,d=0]=numerals(lhs);
  const value={
    'd-elapsed':lhs.includes('+')?a+b+(c??0):a-b,
    'd-depart':a-b-(c??0),
    'd-checkout':a-b*c-d,
    'd-saving':(a-b)/c,
    'd-refill':a-b,
    'd-weight':a-b-(c??0),
    'd-packs':a-b,
    'd-coupon':a-b
  }[id];
  if(id!=='d-rounding')assert.equal(value,answer,equation);
}

function checkArt(art){
  assert.doesNotMatch(art,/NaN|Infinity|undefined|null|(?:href|id|on\w+|style)=|url\(/);
  assert.match(art,/<text /);
  for(const [,attrs,label] of art.matchAll(/<text ([^>]+)>([^<]+)<\/text>/g)){
    assert.match(attrs,/text-anchor="middle"/);
    assert.ok(Number(attrs.match(/font-size="(\d+)"/)[1])*276/320>=12,label);
    if(/[א-ת]/.test(label)) assert.match(attrs,/direction="rtl"/);
  }
}

test('everyday practice has 54 settings with 12 different sets of numbers each',()=>{
  assert.equal(everyday.length,9);
  assert.deepEqual(everyday.map(s=>s.id),Object.keys(everydayDemos));
  const questions=new Set();
  for(const s of everyday){
    assert.ok(s.title.length<=20 && s.intro.length<=100);
    assert.match(s.intro,/^[א-ת ,.!?]+$/);
    const settings=new Set(),numbers=new Set();
    for(const c of contexts){
      settings.add(s.make(c,1).question.replace(/\d+/g,'#'));
      for(const v of variants){
        const {question}=s.make(c,v);
        questions.add(question);
        numbers.add(numerals(question).join(','));
      }
    }
    assert.equal(settings.size,6,s.id);
    assert.equal(numbers.size,72,s.id);
  }
  assert.equal(questions.size,648);
});

for(const skill of everyday){
  test(skill.id+' stories agree with their units, equations, exact answers and three drawings',()=>{
    for(const c of contexts) for(const v of variants){
      const q=skill.make(c,v);
      const {question,hint,work,equation,trap,unit,answer}=q;
      assert.deepEqual([answer,unit],solve(skill.id,question),question);
      assert.equal(JSON.stringify(q),JSON.stringify(skill.make(c,v)));
      for(const [value,limit] of [[question,110],[hint,85],[work,100],[unit,12],[trap.why,85]]){
        assert.match(value,/[א-ת]/);
        assert.ok(value.length<=limit,value);
        assert.doesNotMatch(value,/undefined|null|NaN|https?:|[<>{}\n]/);
        assert.doesNotMatch(value.replace(/\u2066[\d%:]+\u2069/g,''),/[\u2066-\u2069]/);
      }
      assert.ok(question.endsWith('?') && equation.length<=27);
      assert.notEqual(trap.value,answer,question);
      for(const n of [answer,trap.value])assert.ok(Number.isInteger(n) && n>0 && n<=99999,question);
      checkEquation(skill.id,q);
      const frames=[0,1,2].map(phase=>q.art(phase));
      assert.equal(new Set(frames).size,3,question);
      for(const [phase,art] of frames.entries()){
        checkArt(art);
        if(phase)assert.match(art,/class="pr-ink"/);
        if(phase===2)assert.ok(numerals(art.replace(/<[^>]*>/g,' ')).includes(answer),question);
      }
      if(skill.id!=='d-elapsed')assert.equal(everydayLab({skill:skill.id},q),null);
    }
  });
}

test('the three-step examples are easier independent settings with alternate solutions',()=>{
  for(const {id,make} of everyday){
    const demos=[2,3].map(n=>everydayDemos[id](n));
    assert.notEqual(demos[0].answer,demos[1].answer);
    for(const {steps,answer} of demos){
      assert.equal(steps.length,3);
      assert.ok(steps[0].action && steps[1].action && !steps[2].action);
      assert.equal(new Set(steps.map(step=>step.art)).size,3);
      assert.equal(new Set(steps.map(step=>step.body)).size,3);
      for(const step of steps){
        checkArt(step.art);
        assert.ok(step.body.length<=110 && step.equation.length<=27);
      }
      checkEquation(id,{answer,equation:steps[2].equation});
    }
    for(const c of contexts) for(const v of variants){
      const q=make(c,v);
      const demo=demos.find(d=>d.answer!==q.answer);
      assert.ok(demo.steps.every(step=>step.equation!==q.equation));
    }
  }
});

test('the clock lab travels minute by minute, including full laps, with exactly one arrival',()=>{
  const elapsed=everyday.find(s=>s.id==='d-elapsed');
  for(const context of contexts) for(const variant of variants){
    const q=elapsed.make(context,variant),lab=everydayLab({skill:elapsed.id},q);
    const [h,m,h2,m2]=context===0 && variant===0?[8,10,8,30]:numerals(q.question);
    assert.deepEqual(q.lab,{start:time(h,m),finish:time(h2,m2)});
    assert.equal(lab.start,0);
    assert.ok(lab.min===0 && lab.max>q.answer);
    let previous;
    for(let t=lab.min;t<=lab.max;t++){
      const state=lab.at(t);
      assert.equal(state.ok,t===q.answer);
      assert.ok(state.note && state.amount);
      if(t===1)assert.equal(state.amount,'דקה אחת');
      const [startH,startM,plusH,plusM,nowH,nowM]=numerals(state.equation);
      assert.equal(time(startH,startM),time(h,m));
      assert.equal(time(plusH,plusM),t);
      assert.equal(time(nowH,nowM),time(h,m)+t);
      assert.notEqual(previous,state.art);
      checkArt(state.art);
      previous=state.art;
    }
  }
});
