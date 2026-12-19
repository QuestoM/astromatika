import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { makeMeshes } from '../body-model-mesh.js';
import { pickStructure } from '../body-model.js';
import { anatomy, bodyModelLines } from '../body-model-lines.js';

const mesh=makeMeshes();
function tap(layer,x,y,angle=0,selected=null) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const view={c,s,dx:320,dy:741,scale:5};
  return pickStructure(mesh(layer),view,320+5*x,741-5*y,selected);
}
test('atlas surfaces can be explored directly, independently of the current pin group',()=>{
  for(const [layer,x,y,id] of [
    ['organs',3,169,'brain'],['organs',4,124,'heart'],['organs',-8,127,'lungs'],
    ['organs',-8,115,'belly'],['bones',11,40,'knee'],['nerves',-3,169,'brain'],
    ['organs',35,122,undefined],['body',1,80,undefined],
  ]) assert.equal(tap(layer,x,y),id);
});
test('selecting a cutaway brings the chosen surface forward through full rotations',()=>{
  assert.equal(tap('organs',-4,124,Math.PI),'lungs');
  assert.equal(tap('organs',-4,124,Math.PI,'heart'),'heart');
  assert.equal(tap('organs',0,127,Math.PI/2,'lungs'),'lungs');
  for(const name of ['organs','bones','vessels','nerves']) {
    const {index,groups}=mesh(name);
    assert.equal(groups[0].start,0);
    for(const [i,{start}] of groups.entries()) {
      assert.equal(start%3,0);
      assert.ok(start<(groups[i+1]?.start??index.length));
    }
  }
});
test('anatomical explanation text and voice clips are generated from the same copy',()=>{
  for(const [id,[name,text]] of Object.entries(anatomy)) {
    assert.ok(text.length>30);
    assert.equal(bodyModelLines['body-model-'+id],name+'. '+text);
  }
});
