import test from 'node:test';
import assert from 'node:assert/strict';
import {pizzaFirst,pizzaEnd,recipes,pizzaOrder,pizzaCoach,pizzaCheck,pizzaFeedback,pizzaHelp,recipeLine} from '../pizza-orders.js';
for(let n=pizzaFirst;n<=pizzaEnd;n++){
  test('every order at table '+n+' agrees with the ticket, coach and independent check',()=>{
    const seen=new Set(), variants=recipes[n-pizzaFirst][2];
    for(let seed=0;seed<variants.length;seed++){
      const o=pizzaOrder(n,seed);
      assert.equal(o.proof,seed);
      assert.ok(o.slices<=10);
      const request=[o.slices];
      let left=o.slices;
      for(const t of o.toppings){
        const count=t.special==='double'?request[1]*2:
          t.special==='rest'?left:
          (t.special==='without'?t.part.b-t.part.a:t.part.a)*o.slices/t.part.b;
        assert.equal(t.count,count);
        assert.ok(count>0&&count<=left);
        left-=count;
        request.push(count);
        for(const line of [pizzaHelp(o,t),recipeLine(t,o.toppings[0].food),pizzaFeedback(o,{...t,now:0})]){
          assert.doesNotMatch(line,/undefined|NaN/);
        }
      }
      seen.add(request.join('-'));
      for(const initial of [0,...o.toppings.map(t=>t.food)]){
        const draft=Array(o.slices).fill(initial);
        for(let i=0;i<=o.slices*2;i++){
          const hint=pizzaCoach(o,draft);
          if(!hint)break;
          assert.ok(hint.index>=0&&hint.index<draft.length);
          draft[hint.index]=hint.remove?0:hint.entry.food;
        }
        assert.ok(pizzaCheck(o,draft).ok);
        draft[0]=draft[0]?0:o.toppings[0].food;
        assert.equal(pizzaCheck(o,draft).ok,false);
      }
    }
    assert.equal(seen.size,variants.length);
    assert.ok(seen.size>=4);
  });
}

test('pizza help and feedback count slices in correct Hebrew and never print the answer',()=>{
  for(let n=pizzaFirst;n<=pizzaEnd;n++)for(let seed=0;seed<recipes[n-pizzaFirst][2].length;seed++){
    const o=pizzaOrder(n,seed);
    for(const t of o.toppings){
      const help=pizzaHelp(o,t);
      assert.doesNotMatch(help,/(^|\D)1 (ועוד|פרוסות)|ועוד 1 /,help);
      for(let now=0;now<=o.slices;now++){
        if(now===t.count || (t.special==='rest' && now>t.count))continue;
        const text=pizzaFeedback(o,{...t,now});
        assert.doesNotMatch(text,/undefined|NaN|(^|\D)[01] פרוסות|־1 /,text);
        if(t.special==='rest'){
          assert.equal(text.startsWith('נשארה פרוסה אחת'),t.count-now===1,text);
          continue;
        }
        if(t.special==='double'){
          assert.ok(text.includes(now===0?'ועדיין אין':now===1?'ואחת':'ו־'+now),text);
          continue;
        }
        const seen=t.special==='without'?o.slices-now:now;
        if(seen===0)assert.match(text,/אין עדיין|לא נשארה אף/);
        else assert.ok(text.includes((seen===1?'פרוסה אחת':seen)+' מתוך '+o.slices),text);
        const less=t.special==='without'?now>t.count:now<t.count;
        assert.equal(/חסר עוד|אין עדיין|לא מספיק|לא נשארה/.test(text),less,text);
      }
    }
  }
});
