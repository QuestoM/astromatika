import assert from 'node:assert/strict';
import test from 'node:test';
import {advanced, advancedDemos, advancedLab} from '../practice-advanced.js';

// Read the data from the actual question, independently of the generator.
const digits = q => [...q.question.matchAll(/\d+/g)].map(m=>Number(m[0]));
const fmt = n => String(n).replace('-', '−');
const count = (svg,re) => [...svg.matchAll(re)].length;
const last = svg => [...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].at(-1)[1];
const puzzle = (key,assertions) => {
  const skill=advanced.find(s=>s.id==='a-'+key);
  for(let c=0;c<6;c++) for(let v=0;v<12;v++){
    const q=skill.make(c,v);
    assertions(q,digits(q),c,v);
  }
};
function verify(q,answer,mistake) {
  assert.equal(q.answer,answer,q.question);
  assert.equal(q.trap.value,mistake,q.question);
  assert.notEqual(answer,mistake,q.question);
  for(const n of [answer,mistake]) assert.ok(Number.isInteger(n) && Math.abs(n)<=99999);
}

test('Algebra II has 648 stable stories, each with a usable hint, misconception and three different visual stages',()=>{
  assert.equal(advanced.length,9);
  assert.deepEqual(Object.keys(advancedDemos),advanced.map(s=>s.id));
  const questions=new Set();
  for(const skill of advanced) {
    assert.match(skill.id,/^a-[a-z-]+$/);
    assert.match(skill.intro,/^[א-ת ,.!?]{1,100}$/);
    const scenes=new Set();
    puzzle(skill.id.slice(2),(q,_,c,v)=>{
      questions.add(q.question);
      if(!v) scenes.add(q.question.replace(/\d+/g,'#'));
      assert.match(q.question,/\?$/);
      assert.ok(q.equation.length<=27);
      for(const [copy,limit] of [[q.question,130],[q.hint,85],[q.work,100],[q.trap.why,85]]) {
        assert.ok(copy.length<=limit,copy);
        assert.match(copy,/[א-ת]/);
        assert.doesNotMatch(copy.replace(/\u2066[^\u2066-\u2069]+\u2069/g,''),/undefined|NaN|null|[<>{}\u2066-\u2069]/);
      }
      const resumed=skill.make(c,v);
      assert.equal(JSON.stringify(q),JSON.stringify(resumed));
      const frames=[0,1,2].map(q.art);
      assert.equal(new Set(frames).size,3,q.question);
      for(const [i,svg] of frames.entries()) {
        assert.equal(svg,resumed.art(i));
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg|href=|on\w+=|(?:width|height|r)="-/);
        if(i) assert.match(svg,/class="pr-ink"/);
      }
      assert.doesNotMatch(frames[2],/\?/);
    });
    assert.equal(scenes.size,6,skill.id);
  }
  assert.equal(questions.size,648);
});

test('the short examples use separate numbers and never spell out the current solution',()=>{
  for(const [id,demo] of Object.entries(advancedDemos)) {
    const a=demo(2), b=demo(3);
    assert.notEqual(a.answer,b.answer,id);
    for(const d of [a,b]){
      assert.equal(d.steps.length,3);
      assert.equal(new Set(d.steps.map(step=>step.art)).size,3);
      for(const [i,frame] of d.steps.entries()) {
        assert.equal(Boolean(frame.action),i<2);
        assert.match(frame.body,/[א-ת]/);
        assert.ok(frame.equation && frame.art);
      }
    }
    puzzle(id.slice(2),q=>{
      const d=a.answer===q.answer?b:a;
      assert.notEqual(d.answer,q.answer);
      assert.ok(d.steps.every(step=>step.equation!==q.equation));
    });
  }
});

test('rewind reverses each movement, including a negative rate, with an arrow for each elapsed second',()=>{
  puzzle('signed',(q,[rate,seconds])=>{
    const descending=/יורדת|קטנה/.test(q.question);
    const reverse=q.question.includes('אחורה');
    const delta=(reverse===descending?1:-1)*rate*seconds;
    verify(q,delta,-delta);
    assert.equal(last(q.art(1)),delta<0?'כל צעד שמאלה':'כל צעד ימינה');
    assert.equal(last(q.art(2)),fmt(delta));
    assert.equal(count(q.art(2),/<path /g),1+3*seconds);
  });
});

test('the combinations count all paths, while the square counts only tiles inside the boundary',()=>{
  puzzle('powers',(q,[n])=>{
    const choices=q.question.split('.')[0].includes(',')?3:2;
    verify(q,n**choices,n*choices);
    assert.equal(count(q.art(0),/<circle /g),n*choices);
    assert.equal(count(q.art(0),/<path /g),(choices-1)*n*n);
    assert.ok(q.equation.endsWith(' = '+q.answer));
  });
  puzzle('roots',(q,[total,extra=0])=>{
    const n=Math.sqrt(total-extra);
    verify(q,n,total-extra);
    assert.equal(count(q.art(0),/<rect /g)-1,n*n);
    assert.equal(last(q.art(2)),String(n));
  });
});

test('grouping keeps the loose items separate, including when whole groups are removed',()=>{
  puzzle('collect',(q,[initial,loose,change])=>{
    const n=initial+(q.question.includes('הוציאו')?-change:change);
    verify(q,n,n+loose);
    assert.equal(count(q.art(2),/>x<\/text>/g),n);
    assert.equal(count(q.art(2),/<circle /g),loose);
    assert.equal(last(q.art(2)),n+'x + '+loose);
  });
});

test('the box lab keeps all single stars, shows three per box and has one attainable solution',()=>{
  for(const {id} of advanced) if(id!=='a-collect') assert.equal(advancedLab({skill:id}),null);
  puzzle('collect',(q,[,loose],context,variant)=>{
    const lab=advancedLab({skill:'a-collect',context,variant},q);
    assert.equal(lab.at(lab.start).ok,false);
    const solutions=[];
    for(let n=lab.min;n<=lab.max;n++) {
      const state=lab.at(n);
      assert.equal(count(state.art,/<path transform=/g),3*(q.answer+n)+2*loose);
      const target=3*q.answer+loose;
      assert.equal(state.equation,n+' × 3 + '+loose+(n===q.answer?' = ':n<q.answer?' < ':' > ')+target);
      if(state.ok) solutions.push(n);
    }
    assert.deepEqual(solutions,[q.answer]);
    assert.ok(q.answer<lab.max);
  });
});

test('distribution applies to every row and undoing a change first requires the count per packet',()=>{
  puzzle('distribute',(q,[rows,size])=>{
    const base=size>14?20:10;
    verify(q,rows*size,rows*base+(size-base));
    assert.equal(count(q.art(0),/<rect /g),rows*size);
    assert.equal(count(q.art(1),/<path /g),rows*Math.max(0,base-size));
  });
  puzzle('brackets',(q,[packets,change,total])=>{
    const delta=q.question.includes('הוסיפו')?change:-change;
    verify(q,total/packets-delta,total/packets);
    assert.equal(packets*(q.answer+delta),total);
    assert.equal(count(q.art(0),/>x<\/text>/g),packets);
  });
});

test('the price per item equalises both receipts, and equal items are cancelled on both sides',()=>{
  puzzle('sides',(q,values)=>{
    const [many,fee,few,other]=values.length===3?[values[0],0,...values.slice(1)]:values;
    const prices=Array.from({length:other+1},(_,i)=>i).filter(p=>many*p+fee===few*p+other);
    assert.equal(prices.length,1);
    verify(q,prices[0],other-fee);
    assert.equal(count(q.art(1),/<path /g),2*few);
  });
});

test('strict and inclusive limits differ at the boundary and the next whole step always fails',()=>{
  puzzle('limits',(q,values)=>{
    const [cost,start,cap]=values.length===2?[values[0],0,values[1]]:values;
    const strict=q.question.includes('פחות מ־');
    const allowed=sum=>strict?sum<cap:sum<=cap;
    let n=0;
    while(allowed(start+cost*(n+1))) n++;
    verify(q,n,n+1);
    assert.equal(last(q.art(0)).includes('&lt;'),strict);
    if(strict) assert.equal(start+cost*(n+1),cap);
    assert.equal(last(q.art(2)),q.equation);
  });
});

test('the requested player changes, but both quantities still satisfy the sum and difference',()=>{
  const leaders=['לילך','דנה','ניצן','עדי','רוני','נועה'];
  puzzle('pairs',(q,values,c)=>{
    const gap=Math.min(...values), total=Math.max(...values);
    const larger=q.question.endsWith(' ל'+leaders[c]+'?');
    const other=q.trap.value;
    assert.equal(q.answer+other,total,q.question);
    assert.equal(q.answer-other,larger?gap:-gap,q.question);
    if(larger) {
      assert.ok(q.art(0).includes('X + Y = '+total));
      assert.ok(q.art(0).includes('X − Y = '+gap));
      assert.equal(last(q.art(1)),'Y + Y = '+total+' − '+gap+' = '+(other*2));
      assert.ok(q.work.includes('X = '+q.answer));
    }
    assert.equal(last(q.art(2)).split(' = ').at(-1),String(q.answer));
  });
});
