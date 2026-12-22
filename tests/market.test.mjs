import assert from 'node:assert/strict';
import test from 'node:test';
import {orderFor, marketStages, countOrders, checkBasket, orderSlip, receipt, nextMove, capacity} from '../market-model.js';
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

// Every basket of up to four items, for every order in the book.
function eachBasket(visit) {
  for(let stage=1;stage<=marketStages.length;stage++) for(let seed=0;seed<countOrders(stage);seed++) {
    const order=orderFor(stage,seed);
    const fill=draft=>{
      if(draft.length)visit(order,draft);
      if(draft.length<4)for(let id=draft.at(-1)||0;id<order.offers.length;id++)fill([...draft,id]);
    };
    fill([]);
  }
}
const numbers=text=>text.match(/\d+/g)?.map(Number)||[];

test('A basket that does not fit is told what it holds, what was asked and never the answer',()=>{
  const one=/(^|[^\d])1 (פירות|תפוחים|תפוזים|אגסים|מטבעות)/;
  eachBasket((o,draft)=>{
    const {ok,text}=checkBasket(o,draft), {pieces,cost}=receipt(o,draft);
    assert.doesNotMatch(text,/undefined|NaN|-\d/);
    assert.doesNotMatch(text,one,text);
    if(ok)return;
    const said=numbers(text), kinds=new Set(draft).size;
    if(o.change) {
      if(cost!==o.due) {
        assert.ok(said.includes(cost) && said.includes(cost+o.cost) && said.includes(o.paid),text);
        assert.match(text,cost>o.due?/החזירי פחות/:/הוסיפי עודף/);
      } else assert.ok(said.includes(draft.length),text);
    } else if(o.stage===2 && kinds<3) {
      o.offers.forEach((offer,id)=>assert.equal(text.includes(offer.label),!draft.includes(id),text));
    } else if(o.maximise) {
      if(cost>o.budget)assert.ok(said.includes(cost) && said.includes(cost>o.cash?o.cash:o.reserve),text);
      else {
        const left=o.budget-cost;
        assert.equal(left?said.includes(left):text.includes('הכסף לקנייה נגמר'),true,text);
        const adds=o.offers.some(offer=>offer.price<=left);
        assert.equal(text.includes('זה מספיק לעוד פריט'),adds,text);
      }
    } else if(pieces<o.n) {
      assert.ok(text.includes('יש בסל '+(pieces===1?'':pieces+' ')),text);
      assert.ok(said.includes(o.n),text);
      assert.ok(o.n-pieces===1?text.includes('חסר עוד אחד'):said.includes(o.n-pieces),text);
    } else if(!o.extra && pieces>o.n) {
      assert.ok(said.includes(pieces) && said.includes(o.n),text);
    } else if(o.exact) {
      assert.ok(said.includes(cost) && said.includes(o.cash) && said.includes(Math.abs(cost-o.cash)),text);
      assert.match(text,cost>o.cash?/שתוזיל/:/שתייקר/);
    }
  });
});

test('Too much fruit is answered by taking an item out, not by a bigger package',()=>{
  const o=orderFor(5,0);
  assert.match(checkBasket(o,[2,2,2]).text,/להוציא פריט/);
  eachBasket((order,draft)=>{
    if(!order.extra || checkBasket(order,draft).ok || receipt(order,draft).pieces<order.n)return;
    const {text}=checkBasket(order,draft);
    const spare=draft.findIndex((_,i)=>receipt(order,draft.filter((_,j)=>j!==i)).pieces>=order.n);
    assert.equal(/להוציא פריט/.test(text),spare>=0,text);
    // Following the advice always gives a cheaper basket that still fits.
    if(spare>=0)assert.ok(receipt(order,draft.filter((_,j)=>j!==spare)).cost<receipt(order,draft).cost);
  });
});

test('The order slip reaches the same verdict as the check and marks the line that is off',()=>{
  eachBasket((o,draft)=>{
    const rows=orderSlip(o,draft), judged=rows.filter(row=>'ok' in row);
    const {pieces,cost}=receipt(o,draft);
    assert.ok(judged.length);
    assert.equal(checkBasket(o,draft).ok,judged.every(row=>row.ok===true));
    // An order that isn't solved always has at least one line to look at.
    if(!checkBasket(o,draft).ok)assert.ok(judged.some(row=>row.ok===false));
    for(const row of rows) {
      assert.ok(row.name && !/undefined|NaN/.test(row.want+(row.have ?? '')));
      if(row.name==='מחיר' || row.name==='העודף')assert.equal(row.have,cost+' ₪');
      if(o.offers[0].many===row.name || row.name==='פירות')assert.equal(row.have,String(pieces));
    }
    // What she has to work out herself is never printed as part of the order.
    if(o.change)assert.equal(rows.find(row=>row.name==='העודף').want,'');
    if(o.reserve)assert.ok(rows.every(row=>!row.want.startsWith('עד')));
  });
});
