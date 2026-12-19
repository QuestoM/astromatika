import assert from 'node:assert/strict';
import test from 'node:test';
import {marketStages,orderFor,practiceOrder} from '../market-model.js';
import {pizzaFirst,pizzaOrder,recipes} from '../pizza-orders.js';

test('every market skill offers fresh practice without another star or a changed receipt',()=>{
  for(let n=1;n<=marketStages.length+recipes.length;n++) {
    const order=n<pizzaFirst?orderFor:pizzaOrder;
    const win=Object.freeze({done:true,hits:2,awarded:1,seed:3,draft:Object.freeze([0,1]),solved:true,assisted:false});
    let current=win;
    for(let i=1;i<=30;i++){
      const last=order(n,current.seed);
      current=practiceOrder(current,'practice');
      assert.notEqual(last.proof,order(n,current.seed).proof,'same order, stage '+n);
      assert.equal(current.practice,i);
      assert.equal(current.awarded,0);
      assert.equal(current.assisted,false);
      assert.equal(current.solved,false);
      assert.deepEqual(current.draft,[]);
      current=practiceOrder(current,'edit',[1]);
      assert.deepEqual(current.draft,[1]);
      if(i%2){
        current=practiceOrder(current,i%3?'wrong':'hint');
        assert.equal(current.assisted,true);
      }
      current=practiceOrder(current,'correct');
      assert.equal(current.solved,true);
      assert.equal(current.awarded,0);
      assert.equal(current.hits,2);
      assert.equal(current.done,true);
    }
    assert.equal(win.seed,3);
    assert.equal(win.awarded,1);
    assert.deepEqual(win.draft,[0,1]);
  }
});

test('extra practice cannot advance or interrupt a mandatory order',()=>{
  for(const [done,solved] of [[false,false],[true,false],[false,true]]) {
    const state={done,solved,seed:2};
    assert.equal(practiceOrder(state,'practice'),state);
  }
});
