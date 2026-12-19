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
