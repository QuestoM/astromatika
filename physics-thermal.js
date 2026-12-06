import { line, roundBox, sky, text } from './space-art.js';

const TAU = Math.PI * 2;
const COUNT = 36;
const EDGE = [468, 211, 180];
const CENTER = [329, 179];
const MAGNIFY = 0.95;
const PITCH = 0.29;
const angles = [0.36, -0.58, 0.91];
const trailSeconds = 0.5;

export function heliumGas(temperature) {
  return {
    atomCount: atoms.length,
    meanKineticEnergy: 1.5 * 1.380649e-23 * temperature,
    rmsSpeed: Math.sqrt(3 * 8.314462618 * temperature / 0.004002602),
  };
}

function noise(i, k) {
  const n = Math.sin((i + 1) * 12.9898 + k * 31.317) * 43758.5453;
  return n - Math.floor(n);
}
function reflected(v) {
  const positive = ((v % 2) + 2) % 2;
  return positive <= 1 ? positive : 2 - positive;
}

// Seed all three Cartesian components before normalizing the finite sample to
// the same RMS velocity as the ideal-helium readout. A wall flips one component.
const atoms = Array.from({length:COUNT}, (_, i) => ({
  source:[noise(i,3), noise(i,4), noise(i,5)],
  velocity:[0,1,2].map(axis =>
    Math.sqrt(-2 * Math.log(Math.max(Number.EPSILON, noise(i,6+2*axis)))) *
    Math.cos(TAU * noise(i,7+2*axis))),
}));
for (let axis = 0; axis < 3; axis++) {
  const drift = atoms.reduce((sum, atom) => sum + atom.velocity[axis], 0) / COUNT;
  for (const atom of atoms) atom.velocity[axis] -= drift;
}
const sampleRms = Math.sqrt(atoms.reduce((sum, atom) => sum + Math.hypot(...atom.velocity) ** 2, 0) / COUNT);
for (const atom of atoms) {
  atom.speedRatio = Math.hypot(...atom.velocity) / sampleRms;
  atom.rate = atom.velocity.map((v, axis) => v / sampleRms * 0.00018 * EDGE[0] / EDGE[axis]);
}

function sample(atom, time, rms) {
  const elapsed = time * rms;
  return {
    x:reflected(atom.source[0] + elapsed * atom.rate[0]),
    y:reflected(atom.source[1] + elapsed * atom.rate[1]),
    z:reflected(atom.source[2] + elapsed * atom.rate[2]),
    speed:rms * atom.speedRatio,
  };
}
export function particleAt(index, time, temperature) {
  return sample(atoms[index], time, heliumGas(temperature).rmsSpeed);
}

function project(point, yaw) {
  const x = (point.x - 0.5) * EDGE[0];
  const y = (point.y - 0.5) * EDGE[1];
  const z = (point.z - 0.5) * EDGE[2];
  const side = x * Math.cos(yaw) + z * Math.sin(yaw);
  const depth = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return {
    x:CENTER[0] + MAGNIFY * side,
    y:CENTER[1] + MAGNIFY * (y * Math.cos(PITCH) + depth * Math.sin(PITCH)),
    depth:depth * Math.cos(PITCH) - y * Math.sin(PITCH),
  };
}

function face(ctx, points, fill, stroke) {
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.stroke(); }
}

function chamber(ctx, yaw) {
  const pt = (x,y,z) => project({x,y,z},yaw);
  const back = [pt(0,0,0),pt(1,0,0),pt(1,1,0),pt(0,1,0)];
  const floor = [pt(0,1,0),pt(1,1,0),pt(1,1,1),pt(0,1,1)];
  const front = [pt(0,0,1),pt(1,0,1),pt(1,1,1),pt(0,1,1)];
  const side = yaw < 0 ? 0 : 1;
  face(ctx,back,'#143a47','#59918d');
  face(ctx,[pt(side,0,0),pt(side,0,1),pt(side,1,1),pt(side,1,0)],'#254e55','#70a69c');
  face(ctx,floor,'#284c50','#72938b');
  for (let i = 1; i < 8; i++) {
    const v = i/8;
    const a = pt(v,1,0), b = pt(v,1,1);
    line(ctx,a.x,a.y,b.x,b.y,'#618f8f77',1.2);
    if (i % 2 === 0) {
      const c=pt(0,1,v), d=pt(1,1,v);
      line(ctx,c.x,c.y,d.x,d.y,'#618f8f77',1.2);
    }
  }
  const plinth = floor.map(p => ({x:p.x,y:p.y+9}));
  face(ctx,[floor[3],floor[2],plinth[2],plinth[3]],'#b58b57','#664c3b');
  face(ctx,[floor[side ? 1 : 0],floor[side ? 2 : 3],plinth[side ? 2 : 3],plinth[side ? 1 : 0]],'#806749','#635348');
  return () => {
    face(ctx,front,null,'#b8d8cf');
    for (const i of [0,1]) line(ctx,front[i].x,front[i].y,back[i].x,back[i].y,'#9cc6bc',2);
    for (const p of front) {
      ctx.fillStyle='#f4d4a0'; ctx.beginPath(); ctx.arc(p.x,p.y,3.5,0,TAU); ctx.fill();
    }
  };
}

function drawTrail(ctx, time, rms, yaw, tracked) {
  const start = Math.max(0, time - trailSeconds);
  const count = Math.ceil((time - start) * 80);
  let prev = project(sample(atoms[tracked],start,rms),yaw);
  for (let i = 1; i <= count; i++) {
    const p = project(sample(atoms[tracked], start + (time-start)*i/count,rms),yaw);
    line(ctx,prev.x,prev.y,p.x,p.y,'rgba(255,185,102,' + (0.22+0.76*i/count) + ')',3.8);
    prev = p;
  }
}

function paintSpheres(ctx, positions, yaw, tracked) {
  const visible = positions.map((point, index) => ({...project(point,yaw), index}))
    .sort((a,b) => a.depth-b.depth);
  for (const {x,y,depth,index} of visible) {
    const r = (index === tracked ? 10.5 : 6.6) * (1 + depth/900);
    const g = ctx.createRadialGradient(x-r*.36,y-r*.42,.3,x,y,r);
    g.addColorStop(0,index === tracked ? '#fff2c2' : '#e3fff3');
    g.addColorStop(.45,index === tracked ? '#ffb65a' : '#83d5c7');
    g.addColorStop(1,index === tracked ? '#bb5e2b' : '#386a72');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill();
  }
}

function thermometer(ctx, temperature) {
  const base=264, high=67, x=680;
  roundBox(ctx,615,30,158,333,16,'#152b38','#547178');
  text(ctx,'מדחום',691,49,'#e6f3ea',22);
  roundBox(ctx,x-9,high-5,18,base-high+10,8,'#263d45','#9aaba2');
  for (let kelvin = 100; kelvin <= 600; kelvin += 100) {
    const y=base-(kelvin-100)*(base-high)/500;
    line(ctx,693,y,703,y,'#c3cfb7',2);
    text(ctx,String(kelvin),730,y,'#c5d3c7',16);
  }
  const level=base-(temperature-100)*(base-high)/500;
  line(ctx,x,base,x,level,'#ffb16d',8);
  ctx.beginPath();ctx.arc(x,base+4,12,0,TAU);ctx.fillStyle='#ffb16d';ctx.fill();
  // Keep Celsius zero in the same physical position as 273.15 on the Kelvin scale.
  const celsiusZero = base - (273.15 - 100) * (base - high) / 500;
  line(ctx, 661, celsiusZero, x - 2, celsiusZero, '#acdbed', 3);
  text(ctx, '0°C', 639, celsiusZero, '#b5e4f1', 17);
  text(ctx,temperature+' K',693,303,'#ffdc9f',27);
  text(ctx,Number((temperature-273.15).toFixed(2))+' °C',693,338,'#cae6de',22);
}

export function createThermalView(redraw) {
  const view = {
    angle:0, tracked:0, gpu:null, closed:false,
    rotate() { this.angle=(this.angle+1)%angles.length; },
    nextAtom() { this.tracked=(this.tracked+1)%COUNT; },
    pickAtom(x,y,time,temperature,radius) {
      const rms=heliumGas(temperature).rmsSpeed;
      let nearest=radius;
      let chosen=-1;
      for (let i=0; i<COUNT; i++) {
        const point=project(sample(atoms[i],time,rms),angles[this.angle]);
        const distance=Math.hypot(point.x-x,point.y-y);
        if (distance < nearest) { nearest=distance;chosen=i; }
      }
      if (chosen < 0) return false;
      this.tracked=chosen;
      return true;
    },
    dispose() { this.closed=true;this.gpu?.dispose(); },
  };
  // First paint and context loss stay playable with the same projected model.
  import('./physics-thermal-gl.js').then(({createAtomRenderer}) => {
    if (view.closed) return;
    view.gpu = createAtomRenderer();
    if (view.gpu) redraw();
  }).catch(() => {});
  return view;
}

export function drawGas(ctx, params, time, view) {
  const rms=heliumGas(params.temperature).rmsSpeed;
  const yaw=angles[view?.angle || 0];
  const tracked=view?.tracked || 0;
  sky(ctx,'#142a39','#233e48');
  const front=chamber(ctx,yaw);
  const positions=atoms.map(atom => sample(atom,time,rms));
  drawTrail(ctx,time,rms,yaw,tracked);
  const scale=Math.min(1.5, Math.max(0.65, ctx.getTransform?.()?.a || 1));
  const rendered=view?.gpu?.draw(positions,yaw,PITCH,CENTER,EDGE,MAGNIFY,scale,tracked);
  if (rendered) ctx.drawImage(rendered,0,0,800,400);
  else paintSpheres(ctx,positions,yaw,tracked);
  front();
  const selected=project(positions[tracked],yaw);
  ctx.beginPath();ctx.arc(selected.x,selected.y,15,0,TAU);
  ctx.strokeStyle='#ffcc84';ctx.lineWidth=1.7;ctx.stroke();
  thermometer(ctx,params.temperature);
  // The digital speedometer describes the ensemble; the orange path belongs to one atom.
  roundBox(ctx,63,326,242,62,12,'#1c333b','#658c8b');
  text(ctx,'מהירות אופיינית',184,343,'#c2d6cc',17);
  text(ctx,Math.round(rms)+' מטר בשנייה',184,370,'#d7f6e7',22);
  line(ctx,343,351,385,351,'#eea856',4);
  ctx.fillStyle='#ffb968';ctx.beginPath();ctx.arc(386,351,5.8,0,TAU);ctx.fill();
  text(ctx,'שובל האטום',475,342,'#f7d3a3',23);
  text(ctx,'חצי שנייה',475,367,'#e3bc93',18);
  if (ctx.canvas?.dataset) {
    ctx.canvas.dataset.atomRenderer=rendered?'webgl':'canvas';
    ctx.canvas.dataset.trackedAtom=String(tracked);
  }
}
