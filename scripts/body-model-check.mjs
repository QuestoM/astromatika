// Run with node scripts/body-model-check.mjs. The WebGL and CPU paths
// consume the same triangle data. Check actual fallback pixels in Node.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { unpackAtlas } from '../body-atlas.js';
import { makeMeshes } from '../body-model-mesh.js';
import { software } from '../body-model-render.js';

// Check the simple figure that opens the room and the detailed one after it.
const file=name=>unpackAtlas(inflateRawSync(readFileSync(new URL('../assets/body-model-'+name+'.bin',import.meta.url))));
const figures=[['simple',makeMeshes()],['detailed',makeMeshes(Object.fromEntries([...file('organs'),...file('bones')]))]];
let mesh,renderer;
const check=(title,run)=>{for(const [kind,built] of figures) test(kind+': '+title,()=>{
  mesh=built;
  renderer=software(canvas);
  run();
  renderer.dispose();
});};
const systems=['body','organs','nerves','vessels','bones'];
const width=226,height=392,scale=2;
const canvas={
  width,height,
  getContext() {
    return {
      createImageData(w,h) {return {width:w,height:h,data:new Uint8ClampedArray(4*w*h)}},
      putImageData(frame) {canvas.image=frame.data},
    };
  },
};
const view=(name,angle)=>{
  const parts=['body','shorts'].includes(name)?[]:[{...mesh('shell'),shell:true}];
  if(name!=='shorts') parts.push(mesh(name));
  parts.push(mesh('shorts'));
  renderer.draw({
    width,height,scale,dx:width/2,dy:height/2+90*scale,c:Math.cos(angle),s:Math.sin(angle),
  },parts);
  const out=canvas.image.slice();
  return (x,y)=>{
    const p=4*(Math.round(x*scale+width/2)+width*Math.round(height/2+(90-y)*scale));
    return out.subarray(p,p+4);
  };
};

check('all body systems contain valid indexed triangles and normalized normals',()=>{
  for(const id of [...systems,'shorts','shell']) {
    const {data,index}=mesh(id);
    const count=data.length/9;
    assert.ok(Number.isInteger(count)&&count>0&&count<65536,id);
    assert.ok(data.every(Number.isFinite),id);
    assert.equal(index.length%3,0,id);
    assert.ok(index.every(i=>i<count),id);
    for(let i=0;i<data.length;i+=9)
      assert.ok(Math.abs(1-Math.hypot(data[i+3],data[i+4],data[i+5]))<.002,id);
  }
});

check('camera changes preserve full coverage and framing on every layer',()=>{
  for(const id of [...systems,'shorts']) {
    for(let step=0;step<12;step++) {
      const pixel=view(id,step*Math.PI/6);
      for(let y=76;y<98;y++) for(let x=-7;x<=7;x++) {
        const [r,g,b,a]=pixel(x,y);
        assert.equal(a,255,id+' coverage');
        // A hand may cover the fabric in profile. Check the clothes also
        // on their own, so another object cannot hide any missing panels.
        if(id==='shorts') assert.ok(b>r||g>r||y>=94,[id,'fabric',step,x,y,r,g,b].join(' '));
      }
      if(id==='shorts') continue;
      for(let y=0;y<180;y++) {
        assert.equal(pixel(-50,y)[3],0,id);
        assert.equal(pixel(50,y)[3],0,id);
      }
      for(let x=-47;x<=47;x++) {
        assert.equal(pixel(x,185)[3],0,id);
        assert.equal(pixel(x,-4)[3],0,id);
      }
      assert.ok(pixel(0,169)[3]>0,id+' head');
      assert.ok(pixel(0,126)[3]>0,id+' chest');
    }
  }
});
