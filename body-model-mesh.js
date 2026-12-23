import {simple} from './body-model-simple.js';

// Original clothed exterior and schematic pathways. The detailed organs and
// bones arrive from body-atlas.js; until then simple shapes take their places.
// Y up from the soles, +Z anterior.
// The shell, opaque clothing and internal systems share one coordinate space.
// A ring surface is sampled once per layer, never during camera movement.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const normal=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
const around = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const TAU=2*Math.PI;
const sides=[-1,1];
const rgb=c=>[c>>16,c>>8&255,c&255].map(n=>n/255);
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);

// Catmull–Rom samples preserve hand-placed landmarks on a curved path.
function smooth(points,steps) {
  if(steps===1) return points;
  const samples=[];
  for(let i=0;i<points.length-1;i++) {
    const a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c;
    for(let k=0;k<steps;k++) {
      const t=k/steps;
      samples.push(b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j])))));
    }
  }
  return samples.concat([points.at(-1)]);
}
function roomFor(list,size) {
  if(size<=list.length) return list;
  const larger=new list.constructor(Math.max(size,2*list.length));
  larger.set(list);
  return larger;
}
function sculpt(atlas) {
  const groups=[];
  let verts=new Float32Array(9*4096),indices=new Uint16Array(3*8192),v=0,n=0;
  // Sections share one GPU buffer. Their ranges also drive precise picking
  // and allow one structure to be brought forward while the others fade.
  function mark(id) {
    if(groups.at(-1)?.id!==id) groups.push({id,start:n});
  }
  function add(name,mirror=false) {
    const part=atlas[name],first=v;
    if(!part) return simple[name](tools,mirror?1:-1);
    const {data,index}=part,at=9*v,end=at+data.length;
    verts=roomFor(verts,end);
    verts.set(data,at);
    if(mirror) for(let i=at;i<end;i+=9) {verts[i]*=-1;verts[i+3]*=-1;}
    v=end/9;
    indices=roomFor(indices,n+index.length);
    for(let i=0;i<index.length;i++) indices[n++]=first+index[i];
  }
  function surface(rings,size,color) {
    const first=v,paint=rgb(color);
    verts=roomFor(verts,9*(v+rings.length*size));
    indices=roomFor(indices,n+6*(rings.length-1)*size);
    for(let i=0;i<rings.length;i++) {
      const row=rings[i], prev=rings[i-1]||row, next=rings[i+1]||row;
      for(let j=0;j<size;j++) {
        const k=(j+1)%size;
        const p=row[j],q=row[(j+size-1)%size],r=row[k];
        const x=next[j][0]-prev[j][0],y=next[j][1]-prev[j][1],z=next[j][2]-prev[j][2];
        const a=r[0]-q[0],b=r[1]-q[1],c=r[2]-q[2];
        const nx=y*c-z*b,ny=z*a-x*c,nz=x*b-y*a,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
        const o=9*v++;
        verts[o]=p[0];verts[o+1]=p[1];verts[o+2]=p[2];
        verts[o+3]=nx/l;verts[o+4]=ny/l;verts[o+5]=nz/l;
        verts[o+6]=paint[0];verts[o+7]=paint[1];verts[o+8]=paint[2];
        if(!i) continue;
        const start=first+(i-1)*size+j,end=start-j+k;
        for(const corner of [start,start+size,end,end,start+size,end+size]) indices[n++]=corner;
      }
    }
  }
  // Horizontal elliptical cross sections [height, half-width, half-depth, x, z].
  function loft(color,rows,n=24,steps=2,power=1) {
    const round=v=>power===1?v:Math.sign(v)*Math.pow(Math.abs(v),power);
    surface(smooth(rows.map(([y,a,b,x=0,z=0])=>[y,a,b,x,z]),steps).map(([y,a,b,x,z])=>
      around(n,i=>[x+Math.max(.01,a)*round(Math.cos(TAU*i/n)),y,z+Math.max(.01,b)*round(Math.sin(TAU*i/n))])),n,color);
  }
  function oval(c,x,y,z,a,b=a,d=a,n=16) {
    const t=Math.max(6,Math.ceil(n*.55));
    loft(c,around(t+1,i=>{
      const f=Math.PI*(i/t-.5),r=Math.max(.003,Math.cos(f));
      return [y+b*Math.sin(f),a*r,d*r,x,z];
    }),n,1);
  }
  // Carry the previous transverse axis along the curve to prevent twists.
  function tube(color,r,points,n=9,steps=3) {
    const route=smooth(points.map(([x,y,z,w=r])=>[x,y,z,w]),steps);
    let u;
    const rings=route.map((p,i)=>{
      const axis=normal(sub(route[i+1]||p,route[i-1]||p).slice(0,3));
      u=u?normal(cross(cross(axis,u),axis)):normal(cross(axis,Math.abs(axis[2])>.8?[0,1,0]:[0,0,1]));
      const v=cross(u,axis),size=Math.max(.015,p[3]);
      return around(n,j=>{
        const t=TAU*j/n;
        return u.map((a,k)=>p[k]+size*(a*Math.cos(t)+v[k]*Math.sin(t)));
      });
    });
    surface(rings,n,color);
  }
  const tools={loft,oval,tube,mark,add,finish(){
    if(v>65535) throw new RangeError('Split this atlas layer before packing 16-bit indices');
    if(groups.at(-1)?.start===n) groups.pop();
    return {data:verts.slice(0,9*v),index:indices.slice(0,n),groups};
  }};
  return tools;
}
const skin=0xfcb07c, peach=0xe17658, hair=0x293051, hairTip=0x42527a, ink=0x15213e;
const top=0x1eb3ab, trim=0x95fae6, sea=0x1a6688, navy=0x244579, gold=0xffb442;
const bone=0xffefc8, enamel=0xfff9e4, vein=0x3d90f5, artery=0xe8414d;
const amber=0xf29952, lemon=0xffdf62;

// A full opaque pair of sports shorts is present on every layer, including
// rotations, close-ups and the software renderer. No pelvic anatomy is built.
function cover({loft,oval,tube}) {
  loft(navy,[[71.9,.1,.1],[72.3,18,9.7],[73,19.54,10.29],[80,19.65,11.14],[89,19.1,11.75],[98,17,11],[99,16,10.8]],40,3,.7);
  loft(sea,[[94,18.35,11.9],[98.6,17.6,11.6],[99,16,11.2]],32,2,.71);
  loft(gold,[[97,18,11.87],[98,17.9,11.84]],32,2,.71);
  for(const s of sides) {
    const x=s*10;
    loft(navy,[[68.9,.1,.1,x],[69.3,9.26,9.45,x],[72,9.59,9.8,x],[74,9.3,9.6,x],[77,8.2,8.15,x]],32,2,.72);
    loft(top,[[69,9.62,9.8,x],[70.5,9.74,10,x],[72,9.8,10.03,x]],32,2,.72);
    loft(trim,[[71.1,9.81,10.11,x],[71.7,9.84,10.14,x]],32,1,.72);
    tube(sea,.46,[[s*9.9,93.6,10.24],[s*13.8,89.3,9.16],[s*17.2,87,7.2],[s*19.1,86,4.6]]);
    tube(top,.61,[[s*17.8,94.1,1],[s*19.4,88,1.1],[s*19.93,81,1.5],[s*19.72,72,1.6]]);
  }
  oval(gold,0,96.2,11.65,1.4,1.25,.4);
}

const fingerLengths=[6.5,7.3,6.65,5.4];
function fingers(s,fn) {
  fingerLengths.forEach((l,i)=>{
    const x=33.5+1.65*i, dx=.32*(i-1);
    fn([[s*x,85,.3],[s*(x+.45),81,1],[s*(x+dx+1),80-l*.57,1.55],[s*(x+dx+1.3),80-l,2.2]]);
  });
  fn([[s*33.3,86,1],[s*32.1,83.1,1.7],[s*30.7,80,3.4],[s*30.6,78,4]]);
}

function exterior(m,ghost=false) {
  const {loft,oval,tube}=m;
  loft(skin,[[136,8,6],[142,6,6],[152,5.6,5.3],[157,6,6]],24);
  loft(top,[[91,16,10.2],[98,16.7,11.3],[108,16.6,10],[122,19.6,11],[132,21.3,11.1],[138,21.8,9.8],[142,14,8.2],[144,5,6.5],[144.1,.1,.1]],32);
  loft(skin,[[148.9,.15,.2,0,4],[150,5.5,6.5,0,3],[154.2,10.3,10,0,1.6],[161,12.2,12.4],[169,12.5,12],[175,9,9.9],[178.1,5,5],[178.7,.1,.1]],44,4);
  for(const s of sides) {
    oval(skin,s*12.2,159.2,.6,2.45,3.5,2.05);
    tube(skin,4,[[s*20,136,0,5],[s*22.3,131,0,5.3],[s*26.3,122,0,5.08],[s*28.8,112,-.6,4],[s*31.1,104,-.5,4.3],[s*34.7,90,.45,2.8],[s*35.7,84,.6,2.5]],18,3);
    oval(skin,s*35.9,84,.8,3.96,5.8,2.4);
    fingers(s,p=>{
      tube(skin,.91,p,9,2);
      oval(skin,...p.at(-1),.91,.93,.91,10);
    });
    loft(skin,[[6,3.2,3.3,s*12,-1],[13,3.7,3.9,s*12,-1],[26,5.8,6.5,s*12,-1.8],[33,5.2,5.5,s*12,-.6],[40,5.2,5.7,s*11.8,.45],[44,5.4,6.1,s*11.5],[62,7.8,8.5,s*10],[74,8.8,9.8,s*9.8]],22);
    if(ghost) {
      oval(skin,s*20,134,0,6.43,6,6.8);
      loft(skin,[[.2,.1,.1,s*12,3.8],[.65,5,10.8,s*12,3.8],[4.6,5.5,10.3,s*12,3.8],[8.2,4.4,5.2,s*12,-1]],22);
      continue;
    }
    tube(top,6.45,[[s*16,140.25,0,.15],[s*17.6,138.1,0,4.57],[s*19.7,135.6,0,6.39],
      [s*22,132,0,6.95],[s*24.2,127,0,6.72],[s*25.13,124.7,0,6.42]],24,3);
    tube(trim,6.91,[[s*24.51,126.1,0],[s*25.3,124.3,0],[s*25.34,124.2,0,4.35]],24,1);
    tube(sea,.48,[[s*7.63,142.74,4.38],[s*13.38,138.32,8.0],[s*16.62,133.62,7.45],[s*19.27,126.24,4.26]]);
    tube(gold,3.51,[[s*34,92.9,.2],[s*34.43,90.95,.3]],18,1);
    const x=s*12;
    loft(enamel,[[.35,5.75,10.55,x,3.9],[2.65,5.85,10.7,x,3.9],[3,5.2,9.8,x,3.8]],26);
    loft(top,[[2.8,5.72,10.5,x,3.9],[5.6,5.45,10,x,3.9],[8.8,4.8,7.5,x,1],[11,4.25,4.95,x,-1]],24);
    loft(trim,[[10.5,4.5,5.2,x,-1],[12.15,4.5,5.3,x,-1]],24);
    for(let i=0;i<3;i++) tube(enamel,.42,[[x-3,7+i,7.5-i],[x,7.9+i,8-i],[x+3,7+i,7.5-i]]);
  }
  if(ghost) return;
  loft(trim,[[142,8,7.8],[144.5,8,7.7],[145,6.1,5.95]],24);
  // Orbital badge and the face belong to the opaque outer costume only.
  oval(sea,0,127,10.9,6.4,6.4,.94,26);
  oval(trim,0,127,11.76,5.8,5.8,.35,26);
  oval(navy,0,127,12,5.25,5.25,.35,26);
  oval(enamel,0,127.4,12.5,3,3,.42);
  tube(gold,.55,[[-4.2,126,12.4],[-2.7,125.25,12.75],[2,127,13],[4.15,129,12.55]]);
  oval(gold,2.9,130.4,12.6,.66);
  face(m);
}

function face({tube,oval}) {
  for(const s of sides) {
    oval(peach,s*12.65,159.1,2.04,1.23,2.18,.73);
    tube(skin,.46,[[s*13.4,158.5,2.19,.16],[s*13.45,160.4,2.4],[s*12.3,161,2.5],[s*12,158.5,2.4,.21]]);
    oval(enamel,s*4.76,161,11.25,2.15,2.5,1.03,22);
    oval(hair,s*4.5,161.1,12.12,1.47,1.9,.58,20);
    oval(ink,s*4.45,161.2,12.53,.93,1.25,.31);
    oval(enamel,s*4.4-.42,161.95,12.81,.39);
    oval(enamel,s*4.4+.6,160.52,12.75,.16);
    tube(hair,.43,[[s*2.7,165,11.9,.2],[s*4.9,165.6,11.1,.54],[s*7.1,165,9.96,.2]]);
    for(let i=0;i<3;i++) oval(peach,s*(6.1+.66*i),157.83+(i%2)*.52,10.43-i*.46,.22,.22,.34);
  }
  oval(skin,0,158.55,12.05,1.35,1.18,1.58);
  for(const s of sides) oval(peach,s*.46,158.02,13.27,.21,.125,.15);
  tube(ink,.7,[[-3.65,155.35,11.48,.14],[-2.2,154.65,11.76,.67],[0,154.25,11.72,1.04],[2.2,154.65,11.76,.67],[3.65,155.35,11.48,.14]]);
  tube(enamel,.39,[[-2.82,155.1,11.97,.12],[-1.5,154.85,12.57],[0,154.71,12.69],[1.5,154.85,12.57],[2.82,155.1,11.97,.12]]);
  oval(hair,0,168.8,-3.45,13.8,11.3,11.95,32);
  for(const s of sides) {
    oval(hair,s*10.9,167,3.8,2.78,5.15,4.4,20);
    oval(hair,s*8,173.1,5.5,5.9,5.15,6.25,20);
  }
  for(let i=0;i<5;i++) {
    const x=-8+i*3.75;
    tube(hair,2.3,[[x-3,174,4.1,2.1],[x-.7,176.2,8,3.2],[x+2,172,11.4,2.6],[x+.7,168.1+Math.abs(x)/5,12.72,.14]],16,4);
    tube(hairTip,.19,[[x-.9,177,10,.08],[x+1.2,174,13,.33],[x+1.95,171.5,13.95,.07]]);
  }
}

// Rounded ends and narrower shafts distinguish joints from long bones.
function rod({tube,oval},a,b,r) {
  tube(bone,r,[[...a,r*1.38],[...mix(a,b,.22),r],[...mix(a,b,.74),r],[...b,r*1.32]],10,2);
  for(const p of [a,b]) oval(bone,...p,r*1.38,r*1.36,r*1.38,10);
}
function skeleton(m) {
  const {add,mark,oval}=m;
  mark('skull');
  add('skull');
  mark('bones');
  add('ribcage');
  add('spine');
  for(const s of sides) {
    add('cartilage',s===1);
    mark('muscle');
    add('arm',s===1);
    mark('hand');
    for(let i=-1;i<2;i++) oval(bone,s*(35+i*1.65),88,.62,1.31,1.35,1.29,10);
    fingers(s,p=>{for(let i=0;i<3;i++) rod(m,p[i],p[i+1],.54-i*.068);});
    mark('knee');
    add('leg',s===1);
    mark('bones');
    oval(bone,s*12,4,-1.4,3.61,3.44,4.8);
    for(let j=0;j<5;j++) {
      const x=s*(8.2+j*2.04);
      rod(m,[s*(10.2+j),4.8,.63],[x,2.2,9.2-j*.44],.78-j*.055);
      rod(m,[x,2.2,9.1-j*.44],[x,1.55,13.5-j*.78],.79-j*.06);
    }
  }
}

// Thin branches intentionally come forward in this cutaway so their
// subdivision is visible through both lungs, even without GPU acceleration.
function airways(m) {
  const {tube,oval,add}=m;
  add('trachea');
  for(let j=0;j<9;j++) oval(0x53929d,0,143-j*1.1,.08-j*.143,1.8,.26,1.3,12);
  for(const s of sides) {
    tube(0xa6e2de,1.18,[[0,134.7,-1],[s*1.4,132.9,2.7],[s*3.8,131,7.45],[s*6,130,8.8,1],[s*9,128,8.7,.7],[s*12.2,123,9.8,.48],[s*13.05,120.5,8.7,.14]]);
    for(const path of [
      [[6,130,8.8],[8.5,132,7.25],[10,135,4.75]],
      [[8,129,8.1],[10.7,130,8.14],[13.23,128.2,7.8]],
      [[11.5,124,9.55],[10.15,123.25,10.1],[9.25,122.2,10.1]],
      [[11,125,9.08],[13.4,125.4,9.3],[14.1,123.5,8.4]],
    ]) tube(0x9edbdc,.45,path.map(([x,y,z],j)=>[s*x,y,z,.49-j*.18]));
  }
}

function organs(m) {
  const {add,mark,tube}=m;
  mark('brain');
  add('brain');
  mark('lungs');
  add('lungs');
  airways(m);
  mark('heart');
  add('heart');
  mark('belly');
  add('belly');
  mark('muscle');
  for(const s of sides) {
    add('armMuscles',s===1);
    add('legMuscles',s===1);
    tube(0xffbc9e,.9,[[s*29,112,0,1.75],[s*32.4,101,.5,1.7],[s*35.2,87.6,.6,1]]);
    for(const n of [-1,1])
      tube(n===1?0xde5149:0xf88a77,1.5,[[s*29,112,-.86,.53],[s*(31.3+n*1.51),104,-.03,2.1],[s*(33.4+n),98,.1,1.53],[s*34.92,90,.6,.2]]);
    tube(0xffba97,1.4,[[s*10.95,49,2.8,1.4],[s*11.55,41,3.26,1.84],[s*11.65,36,2.45,.95]]);
  }
}

// Schematic pathways. Branches taper into the peripheral network. These
// illustrate major routes, not an exhaustive map of individual vessels.
function peripheral(m,neural) {
  const {tube,oval}=m;
  if(neural) {
    m.mark('brain');
    m.add('brain');
    m.mark('nerves');
    tube(lemon,1.48,[[0,159,-4.5],[0,148,-5.33],[0,133,-7],[0,117,-7.66],[0,104,-5.3,.87],[0,99,-4.1,.53]]);
    for(let i=0;i<15;i++) oval(amber,0,145-2.88*i,-5.92,1.96,.74,1.93,12);
  } else {
    m.mark('heart');
    m.add('heart');
    m.mark('lungs');
    m.add('pulmonary');
    m.mark('vessels');
    tube(artery,1.37,[[4.5,127,-.5],[2.2,121,-3.44],[2,109,-4.1],[1.86,105,-4]]);
    tube(vein,1.43,[[-2.54,124,6.22],[-2.7,119,2.45],[-2.4,110,-.53],[-2,105,-1.19]]);
  }
  for(const s of sides) {
    if(neural) {
      for(let i=0;i<11;i++) {
        const y=141-i*3.42;
        const x=17-5*Math.abs((i-5)/6);
        const color=i%2?amber:lemon;
        tube(color,.46,[[0,y,-6.88],[s*x*.55,y-1,-7.2],[s*x,y-3,-1.45],
          [x*.85*s,y-5.84,4.8,.31],[s*5,y-7.4,7.35,.13]],8);
        tube(color,.29,[[s*x*.55,y-1,-7.2],[s*x*.66,y-3,-7.5],[s*x*.72,y-5.46,-6.58,.09]],6);
        tube(color,.24,[[s*x*.85,y-5.84,4.8],[s*x*.86,y-8.26,5.03],[s*x*.79,y-9.7,6.22,.1]],6);
      }
      m.mark('eye');
      tube(lemon,.76,[[0,162,-2.4],[s*2.9,162.45,4.2],[s*4.7,161.7,10.23]]);
      oval(enamel,s*4.7,161.5,10.43,2.13);
      oval(sea,s*4.7,161.5,12.21,1.15,1.18,.67);
      m.mark('ear');
      tube(amber,.46,[[0,162,-1.4],[s*8.5,160,-1.6],[s*12.7,159.8,.71]]);
      m.mark('nerves');
      for(let i=0;i<3;i++)
        tube(lemon,.42,[[s*2,159,-1],[s*8.5,157.84,3.4],[s*(6.7-i),154.64+i,9,.16]]);
    }
    for(let strand=0;strand<2;strand++) {
      const c=neural?(strand?amber:lemon):(strand?vein:artery);
      const d=strand?1:-1;
      const route=(r,...ps)=>tube(c,r*(neural ? .82 : 1),ps.map(([x,y,z,k])=>[s*x,y,z,k]),8);
      if(!neural) {
        tube(c,.89,[[strand?-3.25:2.88,132.1,4],[s*(3.72+d*.86),143,d*1.73],[s*(3.16+d*1.06),152,1.3],[s*(6.68+d),158,2.35],[s*(8.1+d*1.5),168,-1.67,.4]]);
        for(let j=0;j<4;j++) {
          const y=158+j*2.64;
          route(.41,[6.68+d+.4*j,y,2.36-j],[9+d,y+1.77+d*.74,5],[4.3+d,y+3.4+d*.84,8,.15]);
          route(.38,[7+d+j*.4,y,2.3-j],[8+d,162+j*3.1,-3.8],[3+d,164+j*3,-7.3,.18]);
        }
        for(let j=0;j<4;j++) {
          const y=121-j*4.56+d*.7;
          const start=strand?[-2.46,y,2.79-j*1.32]:[2.15,y,-3.76];
          const tip=[s*(8.25+d),y+2,2.37+d];
          tube(c,.55,[start,tip,[s*13,y,3+d,.34],[s*15.1,y-1.2,2+d,.1]]);
          tube(c,.36,[tip,[s*11,y+3.92,2.66+d],[s*12.7,y+5.2,1.35+d,.11]]);
        }
      }
      const shoulder=neural?[0,142,-5]:[strand?-3.17:2.7,132.7,3.52];
      tube(c,neural ? .9 : 1.12,[shoulder,[s*10,139+d*1.38,d*2.27],[s*20,135+2*d,d*1.95],[s*(25+1.5*d),124,d*1.37],
        [s*(29+1.28*d),111,d],[s*(32+d*1.63),101,d*.91,.69],[s*(35+d),88,1.34,.57],[s*35.72,83,.87,.4]]);
      route(.48,[26+d,120,d],[28+d*2,112,-1],[32+d,99,-2.7,.23]);
      const root=neural?[0,104,-5.3]:strand?[-2*s,105,-1.19]:[1.86*s,105,-4];
      route(1.24,root,[5+d,98,-1],[9+d,81,d],[10.2+d*1.6,57,1.38*d],[12+d*1.5,40,1.2*d,.96],[12+d*1.7,31,1.6*d,.78],[12.2+d,12,d,.56],[12+d,5,3,.48]);
      route(.66,[10+d,56,1],[14+d,40,-1.6],[14+d*1.5,32,-2],[12+2*d,10,-2.7,.29]);
      for(let j=0;j<4;j++) {
        const legX=10.2+Math.min(j*.84,1.8),legY=57-j*8;
        route(.42,[legX+1.56*d,legY,1.3*d],[legX+3*d,legY-3,2.8*d],[legX+3.4*d,legY-6,3.03*d,.15]);
        const armX=27+j*1.73,armY=117-j*6;
        route(.41,[armX+1.45*d,armY,d],[armX+2.8*d,armY-2,d],[armX+1.47+2.75*d,armY-5,1.88*d,.16]);
      }
      for(let j=0;j<5;j++) route(.29,[12+d,5,3],[8.6+1.7*j+.4*d,4,8],[8.5+1.7*j+.4*d,2,13-.62*j,.13]);
      m.mark('hand');
      fingers(s,p=>tube(c,.3,[[s*35.7,84,.88],...p.slice(1).map(([x,y,z])=>[x+.27*d,y,z])],7,2));
      m.mark(neural?'nerves':'vessels');
    }
  }
}

export function makeMeshes(atlas={}) {
  const cache=new Map();
  const parts={
    body:exterior, shell:m=>exterior(m,true), shorts:cover, bones:skeleton, organs,
    nerves:m=>peripheral(m,true), vessels:m=>peripheral(m,false),
  };
  function mesh(name) {
    if(!cache.has(name)) {
      const m=sculpt(atlas);
      parts[name](m);
      cache.set(name,m.finish());
    }
    return cache.get(name);
  }
  // Swap simple shapes for the detailed surfaces that have just arrived.
  mesh.refine=(details,layers)=>{
    atlas={...atlas,...details};
    for(const name of layers) cache.delete(name);
  };
  return mesh;
}
