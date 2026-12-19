import assert from 'node:assert/strict';
import test from 'node:test';
import { scaleView } from '../five-scale-view.js';
import { balanceAlgebraView } from '../five-balance.js';
import { makeFiveProblem } from '../five-model.js';

const example = makeFiveProblem('balance',0,2792764217);
const first = {id:'balance',level:0,g:{leftBoxes:1,rightBoxes:0,leftUnits:1,rightUnits:2,mass:1}};
const labels = svg => Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), m => m[1]);
const count = (svg,pattern) => (svg.match(pattern) || []).length;
function pans(svg) {
  const sides = svg.split('<g data-pan="').slice(1);
  return sides.map((pan,i) => {
    assert.ok(pan.startsWith(i===0?'left':'right'));
    const boxes = count(pan, /class="fl-scale-box"/g);
    const units = Array.from(pan.matchAll(/data-mass="(\d+)"/g), m=>Number(m[1]))
      .reduce((sum,n)=>sum+n,0);
    assert.ok(pan.includes('data-boxes="'+boxes+'" data-units="'+units+'"'));
    return [boxes,units];
  });
}
function equation(svg) {
  const [left,right,symbol] = labels(svg);
  return [left,symbol.replace('&lt;','<'),right].join(' ');
}

test('first concrete experiment labels the closed box without revealing its value', () => {
  for (const [action, expected] of [
    ['start',[[1,1],[0,2]]],['left',[[1,0],[0,2]]],['both',[[1,0],[0,1]]]
  ]) {
    const svg=scaleView(first,'concrete',action);
    assert.deepEqual(pans(svg),expected);
    assert.deepEqual(labels(svg).slice(0,3),['כף שמאל','כף ימין','?']);
    assert.doesNotMatch(labels(svg).join(' '),/[x+=]|&lt;/);
    assert.match(svg,action==='left'?/כף ימין נמוכה יותר/:/שתי הכפות באותו גובה/);
  }
  assert.equal(equation(scaleView(first,'operation','both')),'x = 1');
});

test('subtracting only on the left tips the beam to the right, both symmetric moves preserve balance', () => {
  const saved=structuredClone(example);
  for (const [action, inventory, terms] of [
    ['start',[[3,4],[0,31]],'3x + 4 = 31'],
    ['left',[[3,0],[0,31]],'3x < 31'],
    ['both',[[3,0],[0,27]],'3x = 27'],
    ['add',[[3,8],[0,35]],'3x + 8 = 35']
  ]) {
    const svg=scaleView(example,'operation',action);
    assert.deepEqual(pans(svg),inventory);
    assert.equal(equation(svg),terms);
    assert.ok(svg.includes('data-balanced="'+(action!=='left')+'"'));
    if (action==='left') {
      assert.match(svg,/class="fl-scale-arm" transform="rotate\(6\)"/);
      assert.equal(count(svg,/class="fl-scale-tray" transform="rotate\(-6\)"/g),2);
    }
  }
  assert.deepEqual(example,saved);
});

test('actual objects, symbolic terms and proof labels follow each generated balance phase', () => {
  const sizes=new Set();
  for (const level of [0,1,2]) for (let seed=0;seed<60;seed++) {
    const p=makeFiveProblem('balance',level,seed);
    for (const phase of ['equation','operation','value','proof']) {
      // A stale preview selection must not leak into other phases or levels.
      const svg=scaleView(p,phase,phase==='operation'&&level===0?'start':'left');
      const {result:r,equation:expected}=balanceAlgebraView(p,phase);
      assert.deepEqual(pans(svg),[[r.lb,r.lu],[r.rb,r.ru]]);
      if (phase==='equation') assert.deepEqual(labels(svg).slice(0,2),['כף שמאל','כף ימין']);
      else assert.equal(equation(svg),expected);
      const crateLabels=labels(svg).slice(phase==='equation'?2:3);
      if (phase==='proof') {
        assert.ok(!crateLabels.includes('x'));
        assert.equal(crateLabels[0],String(p.g.mass));
      } else assert.equal(crateLabels.filter(label=>label==='x').length,r.lb+r.rb);
      sizes.add(r.lb);
    }
  }
  assert.equal(sizes.size,6);
});

test('each embedded scale owns its gradients and ignores unexpected preview actions', () => {
  const one=scaleView(first,'operation','"><script>'), two=scaleView(first,'operation');
  assert.doesNotMatch(one,/<script>/);
  assert.equal(equation(one),equation(two));
  const ids = Array.from((one+two).matchAll(/<linearGradient id="([^"]+)"/g), m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});
