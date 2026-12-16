// Original anatomical teaching model. Y up from the soles, +Z anterior.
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
function sculpt() {
  const verts=[], indices=[];
  function surface(rings,n,color) {
    const first=verts.length/9, paint=rgb(color);
    for(let i=0;i<rings.length;i++) {
      const row=rings[i], prev=rings[i-1]||row, next=rings[i+1]||row;
      for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        const p=row[j],q=row[(j+n-1)%n],r=row[k];
        const x=next[j][0]-prev[j][0],y=next[j][1]-prev[j][1],z=next[j][2]-prev[j][2];
        const u=r[0]-q[0],v=r[1]-q[1],w=r[2]-q[2];
        const a=y*w-z*v,b=z*u-x*w,d=x*v-y*u,l=Math.sqrt(a*a+b*b+d*d)||1;
        const f=p[3]??1;
        verts.push(p[0],p[1],p[2],a/l,b/l,d/l,paint[0]*f,paint[1]*f,paint[2]*f);
        if(!i) continue;
        const start=first+(i-1)*n+j,end=start-j+k;
        indices.push(start,start+n,end,end,start+n,end+n);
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
  return {loft,oval,tube,surface,finish:()=>({data:new Float32Array(verts),index:new Uint16Array(indices)})};
}
const skin=0xfcb07c, peach=0xe17658, hair=0x293051, hairTip=0x42527a, ink=0x15213e;
const top=0x1eb3ab, trim=0x95fae6, sea=0x1a6688, navy=0x244579, gold=0xffb442;
const bone=0xffefc8, joint=0xe4bd8c, enamel=0xfff9e4, vein=0x3d90f5, artery=0xe8414d;
const coral=0xe97680, pink=0xff9f98, amber=0xf29952, lemon=0xffdf62;

// A full opaque pair of sports shorts is present on every layer, including
// rotations, close-ups and the software renderer. No pelvic anatomy is built.
function cover({loft,oval,tube}) {
  loft(navy,[[73.4,.1,.1],[73.9,14,7.3],[76,18.96,10.1],[80,19.65,11.14],[89,19.1,11.75],[98,17,11],[99,16,10.8]],40,3,.7);
  loft(sea,[[94,18.35,11.9],[98.6,17.6,11.6],[99,16,11.2]],32,2,.71);
  loft(gold,[[97,18,11.87],[98,17.9,11.84]],32,2,.71);
  for(const s of sides) {
    const x=s*10;
    loft(navy,[[68.9,.1,.1,x],[69.3,9.26,9.45,x],[72,9.59,9.8,x],[75,9.7,10,x],[78,9.5,9.7,x],[82,8.2,8.4,x]],32,2,.72);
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
function ribs({tube,oval}) {
  // Twelve pairs. Pairs 8–10 curve into the costal margin. The final
  // two pairs end free at the side of the torso.
  for(let i=0;i<12;i++) for(const s of sides) {
    const side=s*[8.5,11.5,14.5,16.6,17.7,18.3,18.6,18.4,17.9,16.5,14.1,11.8][i];
    const y=140-i*2.48,front=Math.min(9.4,5+i);
    const arc=[[s*1.4,y,-7],[side*.54,y+.2,-7.9],[side*.9,y-1,-4.25],[side,y-3,.25]];
    if(i<10) arc.push([side*.87,y-4.2,front*.66],[side*.52,y-3.5+Math.max(0,i-6)*.6,front*.95],
      [s*(1.15+Math.max(0,i-6)*1.7),y-1.75+Math.max(0,i-6)*.91,front+.3,.54]);
    tube(bone,.77,arc,9,4);
    if(i>=10) oval(bone,...arc.at(-1),.83,.83,.83,10);
  }
  tube(bone,1.52,[[0,139,6,1.9],[0,134,9,1.5],[0,126,9.8,1.45],[0,119,9.35,.35]]);
}
function skeleton(m) {
  const {loft,oval,tube}=m;
  loft(bone,[[151,.2,.2,0,2],[152.5,6,7,0,2],[156,9.1,9,0,2],[161,11.2,11.5],[169,11.4,11.65],[175,8,8.7],[177.5,4.1,4.2],[178,.1,.1]],32,3);
  oval(joint,0,154,8,7.4,2.2,3.43);
  oval(bone,0,151.27,8.6,6.08,1.39,3.2,22);
  tube(bone,1.05,[[-8.9,158,4],[-7,152,7],[-3.5,150.2,9.7],[0,150,10],[3.5,150.2,9.7],[7,152,7],[8.9,158,4]],12);
  loft(ink,[[155.7,.35,.5,0,10.8],[157,1.5,1,0,11.1],[160,.09,.1,0,11.4]],16);
  for(const s of sides) {
    oval(ink,s*4.7,161.6,10.1,3.44,3.55,1.59,24);
    tube(bone,.95,[[s*2,164,11.34],[s*5,165,10.95],[s*7.8,164,9.12],[s*9,161,7.2]]);
    oval(bone,s*7.4,157.66,8.1,2.74,1.84,1.35);
    for(let row=0;row<2;row++) for(let i=0;i<7;i++) {
      const t=(i+.5)*Math.PI/14;
      const x=s*6.65*Math.sin(t),y=154.25-row*1.65,z=6+5.96*Math.cos(t);
      loft(enamel,[[y-.89,.2,.25,x,z],[y-.66,.69,.79,x,z],[y+.51,.73,.83,x,z],[y+.94,.2,.2,x,z]],10,2,.72);
    }
    tube(bone,1.15,[[0,139.7,5.9],[s*7,139.9,6.3],[s*14.7,140,3.45],[s*20.5,139,.2]],12);
    loft(bone,[[123,.12,.1,s*9,-8.7],[132,5,1.56,s*12,-8],[137,7.3,2.32,s*13,-6.7],[139,.1,.1,s*12,-7]],16);
    oval(bone,s*20.8,135,0,3.7,3.9,3.7);
    rod(m,[s*21.7,134,0],[s*28.8,112,-.65],1.87);
    oval(joint,s*28.9,111.3,-.55,2.9,2.3,2.6);
    for(const n of [-1,1]) rod(m,[s*(29+n*1.05),110.7,-.54],[s*(35+n*1.14),89,.54],.88);
    for(let i=-1;i<2;i++) oval(bone,s*(35+i*1.65),88,.62,1.31,1.35,1.29,10);
    fingers(s,p=>{for(let i=0;i<3;i++) rod(m,p[i],p[i+1],.54-i*.068);});
    rod(m,[s*9.84,78,0],[s*11.6,43,0],2.42);
    for(const off of [-1,1]) oval(bone,s*11.65+off*1.6,42.4,0,2.7,2.6,3.6);
    oval(0xb4e1de,s*11.65,40,.1,4,.85,3.55);
    rod(m,[s*10.9,37.8,0],[s*11.4,7,-.78],1.85);
    rod(m,[s*14.35,37,-1],[s*14.25,6,-1.15],.92);
    oval(bone,s*11.7,38,0,4.32,2.2,3.46);
    oval(bone,s*11.7,41,4.1,2.6,3,1.39);
    oval(bone,s*12,4,-1.4,3.61,3.44,4.8);
    for(let j=0;j<5;j++) {
      const x=s*(8.2+j*2.04);
      rod(m,[s*(10.2+j),4.8,.63],[x,2.2,9.2-j*.44],.78-j*.055);
      rod(m,[x,2.2,9.1-j*.44],[x,1.55,13.5-j*.78],.79-j*.06);
    }
  }
  for(let i=0;i<24;i++) {
    const y=151-i*2.22,z=-6+2.35*Math.cos(i*.31);
    const r=2.4+i*.055;
    oval(bone,0,y,z,r,1.36,r*.81,12);
    oval(joint,0,y-1.1,z,r*.88,.44,r*.74,10);
    oval(bone,0,y,z-1.84,1.55,1.07,2.08,10);
  }
  ribs(m);
}

function cerebrum(m) {
  const {oval,tube,surface}=m;
  for(const s of sides) {
    // Two hemispheres separated by a sagittal cleft. Continuous dimples
    // create illustrative gyri; individual folds are not a cortical map.
    const n=94;
    surface(around(61,i=>{
      const t=(i/60-.5)*3.136;
      return around(n,j=>{
        const a=TAU*j/n;
        const u=Math.cos(t)*Math.cos(a),v=Math.sin(t),w=Math.cos(t)*Math.sin(a);
        const dx=Math.sign(u)*Math.abs(u)**(s*u<0 ? .52 : .87);
        const x=5.91*dx, y=8.45*v, z=11.46*w;
        const g=Math.sin(x*.9+.92*Math.sin(.89*y+s)+.88*Math.sin(.96*z));
        const f=Math.cos(.69*y+.84*Math.sin(.78*x+.43*z)+.43*Math.cos(.62*z));
        const b=Math.sin(.71*z+.82*Math.cos(.86*y+.31*x));
        const groove=Math.exp(-4*g*g)*(1-u*u)+Math.exp(-4*f*f)*(1-v*v)+Math.exp(-4*b*b)*(1-w*w);
        const cut=.078*groove;
        return [s*6.03+x*(1-cut),168.76+y*(1-cut)-.75*Math.max(0,-w),-.33+z*(1-cut),1.01-.18*groove];
      });
    }),n,pink);
    oval(coral,s*3.63,160.8,-6.8,4.95,3,4,16);
    for(let j=0;j<5;j++) oval(0xf08867,s*3.63,159+j*.91,-6.8,4.95-((j-2)**2)*.25,.68,4.18,18);
  }
  tube(amber,1.65,[[0,166,-3],[0,160,-5],[0,154,-4],[0,149,-4]]);
}
function cardiac(m) {
  const {loft,oval,tube}=m;
  // The apex inclines to the subject’s left (the viewer’s right).
  loft(0xd33951,[[115.4,.12,.1,5.55,7.6],[116.7,2.55,2.55,4.65,7.2],[120.5,5.7,4.56,2.75,6.2],
    [124.6,6.23,4.5,1.8,5.85],[127.7,4.5,3.12,1.65,5.15],[129,.1,.1,1.9,4.85]],24,3);
  oval(0xf15c66,-1.56,125.45,7.16,3.17,3.26,3.14,18);
  oval(0xef6b60,5.7,125.6,6.3,2.83,3.38,3.26,18);
  tube(artery,1.76,[[.94,126.9,6.7],[.54,132,5.46],[2.75,134.2,3.56],[5,132.6,1.38],[4.5,126.8,-.66]],14,4);
  tube(vein,1.42,[[.43,123,7],[.62,125.34,9.4],[2.4,129.6,8.1],[5.9,130.1,4.6],[7.85,130,2.2,.4]],14,4);
  tube(vein,1.34,[[-2.8,125,6.74],[-3.64,129,5.32],[-3.1,133.7,3.36]]);
  for(let j=0;j<3;j++) {
    const x=1.24+j*1.4;
    tube(artery,.57,[[x,133.45,4.8-j*.72],[x,135.4,5.12-j*.72],[x+(j-1)*.6,136.5,4.8-j*.72]],10);
  }
  tube(0xffa56d,.34,[[-3.4,123.7,9.63],[.7,122.5,10.65],[4.3,122,10.63],[5.6,119.2,10.53],[5.82,117.42,10,.13]]);
  tube(0xffa56d,.28,[[3.2,122.1,10.83],[2.2,120.52,10.95],[2.67,118.37,10,.14]]);
}
function organs(m) {
  const {loft,oval,tube,surface}=m;
  cerebrum(m);
  tube(amber,1.01,[[0,155,4,.1],[0,154,3],[0,144,-1.1],[.3,126,-1],[4.8,116,-.6],[7,115,1]]);
  tube(0x95ced5,1.96,[[0,148,3],[0,139,2],[0,133,2]]);
  oval(0xa6dce3,0,147,3.11,2.58,2.3,2.23);
  for(let j=0;j<9;j++) oval(0x5c939e,0,144-j*1.26,2.5-j*.057,2.08,.29,2.11,14);
  for(const s of sides) {
    // The subject's right lung has a third lobe. The left leaves a notch
    // for the heart. Draw the larger airways through the anterior wall.
    const rows=smooth([[113.3,.1,.1,13],[114,5,5,12.36],[116,7.35,6.94,11.18],[122,8.1,7.55,10.66],
      [130,7.39,7.21,10],[135,5.78,5.5,9.3],[138,3.13,3.53,8.6],[138.84,.1,.1,8.17]],6);
    surface(rows.map(([y,rx,rz,x])=>around(34,i=>{
      const a=TAU*i/34,u=Math.cos(a),v=Math.sin(a);
      const oblique=y-120.8+v*2.7;
      const horizontal=y-125.42-s*u*1.03;
      const dip=Math.exp(-1.4*oblique*oblique)+(s<0?Math.exp(-1.5*horizontal*horizontal):0);
      const notch=s>0?Math.max(0,-u)*Math.exp(-.028*(y-122)**2)*2.47:0;
      return [s*x+(rx-dip*.54)*u+notch,y,(rz-dip*.54)*v-.61,1-.21*dip];
    })),34,0xf58880);
    tube(0xafdfda,1.45,[[0,133,2],[s*3,131,4.2],[s*7,129,6.17,1],[s*11.5,125,6.87,.55],[s*14,119,6.36,.12]]);
    for(const path of [
      [[7,129,6.17],[9,131,6.38],[10,134,5.48]],
      [[11,125.9,6.76],[13,126,6.32],[15,124,5]],
      [[12,123,6.78],[10,121,7],[9.5,119,6.63]],
      [[13,121,6.7],[15,121,5.93],[16,119,5.34]],
    ]) tube(0x9edbdc,.45,path.map(([x,y,z],j)=>[s*x,y,z,.53-j*.19]));
    oval(0xad4859,s*8.54,107.35,-6.3,3.8,5.73,3.54);
  }
  cardiac(m);
  loft(0xad4e42,[[106,.15,.12,-9,1],[107,6.96,4.54,-8,1],[111,10.23,7.45,-6.65,1.5],
    [115,8.13,5.41,-7.48,1.5],[116.7,.1,.1,-7.9,1]],24,3);
  oval(0x7bd484,-6.8,107.6,7.08,1.41,2,.93);
  tube(0xfb9775,3.5,[[6.3,115,0,1.21],[9.5,113.4,3.7,3.58],[9,110.65,4.9,4.52],[6.3,108.25,5.37,3.58],[2.66,106.75,5.1,2.08],[-.5,104.62,4.91,1.26]],24,5);
  const intestine=[[-.5,104.62,4.91],[3.3,103.96,6.17],[7.7,104.36,7.25],[7.1,101.94,7.92],[4.4,102.45,7.83],
    [2.4,103.76,8.34],[.55,103.03,8.33],[-1.44,104,8.14],[-3.84,103.34,8.74],[-6.6,104.3,8.01],
    [-8.8,102.6,7.36],[-7.53,100.57,8.46],[-5.33,101.36,8.69],[-3.46,100.53,8.64],
    [-.63,101.15,8.76],[2.17,100.4,8.67],[4.86,100.28,8.71],[6.54,99.42,8],[1,98,7],[-11,98.5,5]];
  tube(0xffb96a,1.03,intestine,12,4);
  const colon=smooth([[-11,98,5],[-12.5,103.7,4.2],[-10.7,106.1,5.44],[-6,106.7,6.4],[0,105.91,7.62],
    [5,106.3,8.82],[10,106.49,6.5],[12.7,103,5],[10,98,4.7]],4);
  tube(0xd96e52,1.34,colon,10,1);
  colon.forEach(p=>oval(0xed8c63,...p,1.56,1.55,1.59,10));
  muscles(m);
}

// Selected superficial muscle groups. The paler tendons cross joints and
// the fibre bundles run lengthwise, from one attachment towards the next.
function muscles({tube,oval}) {
  const tendon=0xffd1a8, red=0xc53e4e;
  for(const s of sides) {
    const bundle=(color,path,n=14)=>tube(color,1,path.map(([x,...rest])=>[s*x,...rest]),n,4);
    oval(0xe06754,s*20,134,0,5.73,5.82,5.16);
    bundle(tendon,[[21,136,1,1.26],[24,128,1,1.48],[28.65,113,1,1.55],[30.32,107,1,.73]]);
    bundle(red,[[22,133,-1.87,.54],[24.7,125,-1.66,3],[27.35,117,-1.38,2.41],[29,112,-1.21,.56]]);
    bundle(0xf07564,[[22,133,1.8,.48],[24,128,1.73,2.38],[26,121,1.75,3.3],[27.6,116,1.74,2.37],[28.67,112,1.5,.64]]);
    for(const n of [-1,0,1]) {
      bundle(0xffa587,[[22,132,2.45,.13],[24+n,128,4.06,.22],[26+1.5*n,121,4.98-.29*Math.abs(n),.25],
        [27.6+n,116,4.09,.16],[28.76,112.34,2,.08]],7);
    }
    bundle(tendon,[[29,112,0,1.7],[32.45,100,.3,2],[35,88,.7,1.27]]);
    for(const d of [-1,1]) {
      bundle(d===1?red:coral,[[28.81,111,.45,.93],[31.4+d*1.43,104,.1,2.41],[33+d,98,.45,1.82],[34.64+d,91,.81,.46]]);
      bundle(d===1?red:coral,[[9.8+d*2.66,74,1,3],[10.6+2.45*d,63,1.11,4.19],[11.13+2*d,50,.87,3.04],[11.66+1.41*d,44,.6,.77]]);
    }
    bundle(red,[[9.71,76,-3.54,4.2],[10.08,59,-3.09,4.35],[11.65,44,-2.2,1.7]]);
    bundle(tendon,[[10.5,49,1.74,1.94],[11.62,41,1.86,2.37],[12.12,35,1,1.73]]);
    bundle(0xe15a51,[[10.2,74,3.23,1.5],[10.21,61,4.42,3.81],[11,52,3.72,3.27],[11.5,44,2,1.22]]);
    oval(tendon,s*11.7,41.3,3.47,2.49,3,1.82);
    bundle(tendon,[[11.69,40,-.56,2.6],[12.21,25,-1.11,2.95],[12.05,8,-2.1,1.23]]);
    bundle(red,[[11.61,41,-2,.9],[12.21,32,-2.71,3.5],[12.15,25,-3.61,3.98],[12,13,-2.38,.91]]);
    bundle(0xed7364,[[13,36,1.43,1.42],[14.11,29,1.63,2.61],[13.5,21,1.19,2],[12,8,1,.8]]);
  }
}

// Schematic pathways. Branches taper into the peripheral network. These
// illustrate major routes, not an exhaustive map of individual vessels.
function peripheral(m,neural) {
  const {tube,oval}=m;
  if(neural) {
    cerebrum(m);
    tube(lemon,1.48,[[0,159,-4.5],[0,148,-5.33],[0,133,-7],[0,117,-7.66],[0,104,-5.3,.87],[0,99,-4.1,.53]]);
    for(let i=0;i<15;i++) oval(amber,0,145-2.88*i,-5.92,1.96,.74,1.93,12);
  } else {
    cardiac(m);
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
      tube(lemon,.76,[[0,162,-2.4],[s*2.9,162.45,4.2],[s*4.7,161.7,10.23]]);
      oval(enamel,s*4.7,161.5,10.43,2.13);
      oval(sea,s*4.7,161.5,12.21,1.15,1.18,.67);
      tube(amber,.46,[[0,162,-1.4],[s*8.5,160,-1.6],[s*12.7,159.8,.71]]);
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
      fingers(s,p=>tube(c,.3,[[s*35.7,84,.88],...p.slice(1).map(([x,y,z])=>[x+.27*d,y,z])],7,2));
    }
  }
}

export function makeMeshes() {
  const cache=new Map();
  const parts={
    body:exterior, shell:m=>exterior(m,true), shorts:cover, bones:skeleton, organs,
    nerves:m=>peripheral(m,true), vessels:m=>peripheral(m,false),
  };
  return name=>{
    if(!cache.has(name)) {
      const m=sculpt();
      parts[name](m);
      cache.set(name,m.finish());
    }
    return cache.get(name);
  };
}
