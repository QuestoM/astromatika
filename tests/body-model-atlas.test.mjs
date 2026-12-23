import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { atlasFor, loadAtlas, unpackAtlas } from '../body-atlas.js';
import { makeMeshes } from '../body-model-mesh.js';
import { pickStructure } from '../body-model.js';
import { anatomy, bodyModelLines } from '../body-model-lines.js';

const fileOf=name=>new URL('../assets/body-model-'+name+'.bin',import.meta.url);
const read=name=>Object.fromEntries(unpackAtlas(inflateRawSync(readFileSync(fileOf(name)))));
const atlas={organs:read('organs'),bones:read('bones')};
const layers=['body','organs','bones','nerves','vessels'];

function tap(mesh,layer,x,y,angle=0,selected=null) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const view={c,s,dx:320,dy:741,scale:5};
  return pickStructure(mesh(layer),view,320+5*x,741-5*y,selected);
}
// The figure works in the same way before the detailed surfaces arrive, after
// them, and when they never do.
const figures=[
  ['simple',makeMeshes()],
  ['detailed',makeMeshes({...atlas.organs,...atlas.bones})],
];

test('atlas surfaces can be explored directly, independently of the current pin group',()=>{
  for(const [kind,mesh] of figures) for(const [layer,x,y,id] of [
    ['organs',3,169,'brain'],['organs',4,124,'heart'],['organs',-8,127,'lungs'],
    ['organs',-8,115,'belly'],['bones',11,40,'knee'],['nerves',-3,169,'brain'],
    ['organs',35,122,undefined],['body',1,80,undefined],
  ]) assert.equal(tap(mesh,layer,x,y),id,[kind,layer,x,y].join(' '));
});
test('selecting a cutaway brings the chosen surface forward through full rotations',()=>{
  for(const [kind,mesh] of figures) {
    assert.equal(tap(mesh,'organs',-4,124,Math.PI),'lungs',kind);
    assert.equal(tap(mesh,'organs',-4,124,Math.PI,'heart'),'heart',kind);
    assert.equal(tap(mesh,'organs',0,127,Math.PI/2,'lungs'),'lungs',kind);
    for(const name of ['organs','bones','vessels','nerves']) {
      const {index,groups}=mesh(name);
      assert.equal(groups[0].start,0);
      for(const [i,{start}] of groups.entries()) {
        assert.equal(start%3,0);
        assert.ok(start<(groups[i+1]?.start??index.length));
      }
    }
  }
});

// Vertices, triangles and a fingerprint of the surface, taken from the atlas
// that BODY_MODEL_SOURCES.md credits. The fingerprint adds up one hash for each
// triangle, corner by corner in winding order, so only the order may change.
const surfaces={
  brain:[12805,25500,'59b9a23a'],heart:[7685,14592,'1e160ad7'],pulmonary:[4510,9000,'774b15af'],
  lungs:[5165,10300,'d964c5bb'],trachea:[737,1470,'369b5b8d'],belly:[11671,23078,'778650f3'],
  skull:[14478,28804,'fbc71cf8'],ribcage:[7447,14770,'252278b'],cartilage:[774,1440,'b09c56a4'],
  spine:[5252,10560,'cc7dad4d'],arm:[1121,2230,'64971004'],leg:[1743,3470,'4634ac85'],
  armMuscles:[3828,7560,'218456be'],legMuscles:[4591,8990,'3e272ea'],
};
function hash(text) {
  let h=0x811c9dc5;
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),0x01000193);
  return h>>>0;
}
test('the packed files hold every credited surface, corner for corner',()=>{
  const parts={...atlas.organs,...atlas.bones};
  assert.deepEqual(Object.keys(parts).sort(),Object.keys(surfaces).sort());
  for(const [name,[vertices,triangles,print]] of Object.entries(surfaces)) {
    const {data,index}=parts[name];
    assert.equal(data.length,9*vertices,name);
    assert.equal(index.length,3*triangles,name);
    const corner=i=>[0,1,2].map(k=>{
      const place=data[9*i+k]*160;
      assert.ok(Math.abs(place-Math.round(place))<1e-3,name);
      return Math.round(place);
    }).join();
    let sum=0;
    for(let i=0;i<index.length;i+=3) {
      const t=[index[i],index[i+1],index[i+2]].map(corner);
      sum=sum+hash([0,1,2].map(k=>[t[k],t[(k+1)%3],t[(k+2)%3]].join('|')).sort()[0])>>>0;
    }
    assert.equal(sum.toString(16),print,name);
    for(let i=0;i<data.length;i+=9) {
      const size=Math.hypot(data[i+3],data[i+4],data[i+5]);
      assert.ok(Math.abs(size-1)<1e-3,name+' has a normal of length '+size);
      for(let k=6;k<9;k++) assert.ok(data[i+k]>=0&&data[i+k]<=1,name+' has a colour out of range');
    }
  }
});

test('the simple and the detailed organs sit in the same places',()=>{
  const spread=(mesh,layer,id)=>{
    const {data,index,groups}=mesh(layer),i=groups.findIndex(g=>g.id===id);
    const low=[1e9,1e9,1e9],high=[-1e9,-1e9,-1e9];
    for(let n=groups[i].start;n<(groups[i+1]?.start??index.length);n++) for(let k=0;k<3;k++) {
      const v=data[9*index[n]+k];
      low[k]=Math.min(low[k],v);high[k]=Math.max(high[k],v);
    }
    return {middle:low.map((v,k)=>(v+high[k])/2),size:low.map((v,k)=>high[k]-v)};
  };
  const [[,simple],[,detailed]]=figures;
  for(const id of ['brain','lungs','heart','belly']) {
    const a=spread(simple,'organs',id),b=spread(detailed,'organs',id);
    for(let k=0;k<3;k++) {
      assert.ok(Math.abs(a.middle[k]-b.middle[k])<4,id+' moves by '+(a.middle[k]-b.middle[k]));
      assert.ok(a.size[k]>b.size[k]*.55&&a.size[k]<b.size[k]*1.6,id+' changes size '+a.size[k]+' '+b.size[k]);
    }
  }
});

test('a layer changes to the detailed surfaces in place, and only when its file is there',()=>{
  const mesh=makeMeshes();
  const count=layer=>mesh(layer).index.length;
  const before=Object.fromEntries(layers.map(layer=>[layer,count(layer)]));
  mesh.refine(atlas.organs,layers.filter(layer=>atlasFor(layer)==='organs'));
  for(const layer of ['organs','nerves','vessels']) assert.ok(count(layer)>before[layer]*1.5,layer);
  assert.equal(count('bones'),before.bones);
  assert.equal(count('body'),before.body);
  mesh.refine(atlas.bones,['bones']);
  assert.ok(count('bones')>before.bones*2);
  assert.equal(atlasFor('body'),undefined);
  // Nothing in the detailed figure still uses a simple shape.
  const full=makeMeshes({...atlas.organs,...atlas.bones});
  for(const layer of layers) assert.equal(count(layer),full(layer).index.length,layer);
});

test('a file is asked for once, and again after it failed',async t=>{
  const before=[globalThis.window,globalThis.fetch];
  t.after(()=>{[globalThis.window,globalThis.fetch]=before;});
  globalThis.window={fflate:{inflateSync:bytes=>new Uint8Array(inflateRawSync(bytes))}};
  let asked=[],answer=()=>Promise.reject(new TypeError('offline'));
  globalThis.fetch=url=>{asked.push(url);return answer(url);};
  await assert.rejects(loadAtlas('bones'),/offline/);
  answer=async()=>new Response('missing',{status:404});
  await assert.rejects(loadAtlas('bones'),/404/);
  answer=async()=>new Response(readFileSync(fileOf('bones')).subarray(0,90000));
  await assert.rejects(loadAtlas('bones'));
  answer=async()=>new Response(readFileSync(fileOf('bones')));
  const [first,second]=await Promise.all([loadAtlas('bones'),loadAtlas('bones')]);
  assert.equal(first,second);
  assert.equal(await loadAtlas('bones'),first);
  assert.deepEqual(asked,Array(4).fill('./assets/body-model-bones.bin'));
  assert.deepEqual(first.leg.index,atlas.bones.leg.index);
});

test('a phone receives a quarter of what the single atlas weighed',()=>{
  const [organs,bones]=['organs','bones'].map(name=>statSync(fileOf(name)).size);
  assert.ok(organs<270_000&&bones<170_000,organs+' '+bones);
});

test('anatomical explanation text and voice clips are generated from the same copy',()=>{
  for(const [id,[name,text]] of Object.entries(anatomy)) {
    assert.ok(text.length>30);
    assert.equal(bodyModelLines['body-model-'+id],name+'. '+text);
  }
});
