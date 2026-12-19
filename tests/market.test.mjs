import assert from 'node:assert/strict';
import test from 'node:test';
import {orderFor, marketStages, countOrders, checkBasket, receipt, nextMove, capacity} from '../market-model.js';
import {recipes} from '../pizza-orders.js';
import {workshops, stageState, updateStage} from '../workshop-progress.js';

// Check against a separate oracle. Count quantities at the three shelf slots
// independently of the game's recursive search, then score all feasible baskets.
function reference(o) {
  const valid=[];
  for(let i=0;i<=capacity;i++) for(let j=0;j<=capacity-i;j++) {
    for(let k=0;k<=(o.offers.length===2 ? 0 : capacity-i-j);k++) {
      const prices=o.offers.map(x=>x.price);
      const amount=o.offers.map(x=>x.count);
      const cost=i*prices[0]+j*prices[1]+k*(prices[2] || 0)-Math.floor(j/2)*o.rebate;
      const count=i*amount[0]+j*amount[1]+k*(amount[2] || 0);
      const ids=[...Array(i).fill(0), ...Array(j).fill(1), ...Array(k).fill(2)];
      let score;
      if (o.stage<4) {
        if (cost!==o.cash || count!==o.n || (o.stage===2 && !(i && j && k))) continue;
        score=0;
      } else if(o.stage<7) {
        if(o.stage===5 ? count<o.n : count!==o.n) continue;
        score=cost;
      } else if(o.stage<10) {
        if(cost+o.cost!==o.paid) continue;
        score=o.stage===9 ? ids.length : 0;
      } else {
        if(cost+o.reserve>o.cash) continue;
        score=-count;
      }
      valid.push({score,ids});
    }
  }
  const best=Math.min(...valid.map(x=>x.score));
  return valid.filter(x=>x.score===best).map(x=>x.ids.join('')).sort();
}

test('Every order including all alternatives has a valid basket and a converging repair',()=>{
  assert.equal(marketStages.length+recipes.length,workshops.market.total);
  for(let n=1;n<=marketStages.length;n++) {
    const count=countOrders(n);
    assert.ok(count>=4);
    const proofs=new Set(), orders=new Set();
    for(let seed=0;seed<count;seed++) {
      const o=orderFor(n,seed);
      if(o.change)assert.notEqual(o.due,orderFor(n,seed+1).due);
      proofs.add(o.proof);
      orders.add(JSON.stringify([o.ask,o.rule,o.offers.map(x=>[x.price,x.count])]));
      assert.ok(o.answers.length);
      assert.deepEqual(o.answers.map(ids=>ids.join('')).sort(),reference(o));
      assert.ok(!checkBasket(o,[]).ok);
      for(const ids of o.answers) {
        assert.ok(checkBasket(o,[...ids].reverse()).ok);
        assert.ok(nextMove(o,ids).check);
        if(o.rebate)assert.ok(receipt(o,ids).discount>0);
      }
      const draft=Array(capacity).fill(o.offers.length-1);
      for(let i=0;i<=capacity*2;i++) {
        const move=nextMove(o,draft);
        if(move.check)break;
        assert.ok(!checkBasket(o,draft).ok);
        if(move.remove!==undefined)draft.splice(move.remove,1);
        else draft.push(move.add);
        assert.ok(draft.length<=capacity);
      }
      assert.ok(checkBasket(o,draft).ok);
    }
    assert.equal(proofs.size,count);
    assert.equal(orders.size,count);
    assert.equal(orderFor(n,count).proof,orderFor(n,1).proof);
  }
});

test('Hints and incorrect attempts stay practice, two distinct independent orders earn a star',()=>{
  let saved;
  const api={load:()=>saved,save:v=>saved=structuredClone(v),workshop:'market'};
  for(let n=1;n<=marketStages.length;n++) {
    for(let seed=1;seed<=5;seed++) {
      const order=orderFor(n,seed);
      updateStage(api,n,'enter',seed);
      if(seed===2)updateStage(api,n,'hint',seed);
      if(seed===3)updateStage(api,n,'wrong',seed);
      updateStage(api,n,'edit',seed,order.answers[0]);
      assert.deepEqual(stageState(saved,n).draft,order.answers[0]);
      const result=updateStage(api,n,'correct',seed,order.proof);
      assert.equal(result.hits,Math.max(0,seed-3));
      assert.equal(result.awarded,Number(seed===5));
      if(seed<5)updateStage(api,n,'next',seed);
    }
    assert.equal(workshops.market.summary(saved).done,n);
  }
});
