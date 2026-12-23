// All distances in the drawing are centimetres. The moving assembly rotates about
// the same axle and through the same angle as the numerical lever model.
import { text, line, roundBox } from './space-art.js';

const scale = 4.05, pivot = { x:400, y:194 };
const cameras = {
  deck: { yaw:0, pitch:0.39 },
  side: { yaw:-0.47, pitch:0.28 },
};
export function leverCamera(side = false) {
  const {yaw, pitch} = side ? cameras.side : cameras.deck;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return ([x,y,z]) => {
    const depth = x*sy + z*cy;
    return {x:pivot.x + scale*(x*cy-z*sy), y:pivot.y - scale*(y*cp-depth*sp), depth:y*sp+depth*cp};
  };
}

export const leverVoice = {
  ready:'המטען הסגול כבר קשור משמאל. בחרי מסה למטען הירוק, גררי אותו לאורך הקורה ושחררי. תוכלי לאזן גם שני מטענים שונים?',
  left:'שמאל ירד. השאירי את המטען הסגול במקומו. לאיזה כיוון כדאי להזיז את המטען הירוק כדי לעזור לצד שלו לרדת?',
  right:'ימין ירד. נסי להשאיר את אותה מסה ולקרב את המטען הירוק אל הציר. שחררי שוב ובדקי מה השתנה.',
  level:'הבועה באמצע! בחרי מסה אחרת למטען הירוק. באיזה מרחק תוכלי לאזן אותה שוב?',
};
export function leverFeedback(params, released) {
  const balance = params.mass * params.arm - 60;
  const state = !released ? 'ready' : balance === 0 ? 'level' : balance < 0 ? 'left' : 'right';
  return {id:'lever-yard-'+state, speaker:'nitza', text:leverVoice[state], auto:false};
}

let dockPainting;
export function createLeverView(onReady) {
  if (typeof Image !== 'undefined' && !dockPainting) {
    dockPainting = new Image();
    dockPainting.src = new URL('./assets/lever-deck.webp', import.meta.url).href;
  }
  if (dockPainting && !dockPainting.complete && onReady)
    dockPainting.addEventListener('load', onReady, {once:true});
  return {
    side:false,
    dispose() {
      if (onReady) dockPainting?.removeEventListener('load', onReady);
    },
    rotate() { this.side = !this.side; },
    get cameraLabel() { return this.side ? 'מבט מלפנים' : 'מבט מהפינה'; },
  };
}

function onBeam(x, y, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x*c + y*s, y*c - x*s, z];
}

// Project the pointer onto the rail, including its tilt and the chosen camera.
// The six legal sockets lie on the positive axis 10 cm apart.
export function moveLeverWeight(x, y, params, view, angle = 0) {
  const project = leverCamera(view?.side);
  const start = project([0,0,0]), end = project(onBeam(60,0,0,angle));
  const dx = end.x-start.x, dy = end.y-start.y;
  const px = x*800-start.x, py = y*400-start.y;
  const length = Math.hypot(dx,dy);
  const along = (px*dx+py*dy)/length;
  const across = Math.abs(px*dy-py*dx)/length;
  if (along < 18 || along > length+36 || across > 64) return {};
  return {arm:Math.max(10, Math.min(60, Math.round(6*along/length)*10))};
}

function polygon(ctx, pts, fill, edge) {
  ctx.beginPath();
  for (let i=0; i<pts.length; i++) {
    const p=pts[i];
    if (i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
  }
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  if (edge) { ctx.strokeStyle=edge; ctx.lineWidth=1; ctx.stroke(); }
}

function pathLine(ctx, project, a, b, color, width=1) {
  const p=project(a), q=project(b);
  line(ctx,p.x,p.y,q.x,q.y,color,width);
}

function shade(rgb, factor) {
  return 'rgb('+rgb.map(c=>Math.min(255,Math.round(c*factor))).join(',')+')';
}

// Extrude a profile on the x/y plane. Paint the faces back-to-front in
// camera space. Beam, bearing, cargo plates and dock share this geometry.
function extrusion(ctx, project, outline, back, front, material, transform) {
  const point = (p,z) => project(transform ? transform(p[0],p[1],z) : [p[0],p[1],z]);
  const far = outline.map(p=>point(p,back)), near = outline.map(p=>point(p,front));
  const faces = [{pts:far, tint:.63}, {pts:near, tint:.91}];
  for (let i=0; i<outline.length; i++) {
    const j=(i+1)%outline.length;
    const dx=outline[j][0]-outline[i][0], dy=outline[j][1]-outline[i][1];
    const normalY = dx / Math.hypot(dx,dy);
    const normalX = -dy / Math.hypot(dx,dy);
    faces.push({pts:[far[i],far[j],near[j],near[i]],tint:.84+.19*normalY-.1*normalX});
  }
  for (const face of faces) face.depth=face.pts.reduce((n,p)=>n+p.depth,0)/face.pts.length;
  faces.sort((a,b)=>a.depth-b.depth);
  for (const face of faces) {
    const top = Math.min(...face.pts.map(p => p.y));
    const bottom = Math.max(...face.pts.map(p => p.y));
    const finish = ctx.createLinearGradient(0, top, 0, Math.max(top + 1, bottom));
    finish.addColorStop(0, shade(material, face.tint * 1.18));
    finish.addColorStop(.34, shade(material, face.tint));
    finish.addColorStop(1, shade(material, face.tint * .77));
    polygon(ctx, face.pts, finish, shade(material, .57));
  }
}
const rectangle = (left,bottom,right,top) => [[left,top],[right,top],[right,bottom],[left,bottom]];
const teal=[60,125,123], brass=[216,166,84], oak=[194,143,91];
function box(ctx, project, x0,y0,x1,y1,z0,z1,material) {
  extrusion(ctx,project,rectangle(x0,y0,x1,y1),z0,z1,material);
}
function cylinder(ctx, project, cx,cy,r,z0,z1,material, transform) {
  const points=[];
  for(let i=0;i<24;i++) {
    const a=-i*Math.PI/12;
    points.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);
  }
  extrusion(ctx,project,points,z0,z1,material,transform);
}

function sceneBackdrop(ctx, project) {
  if (dockPainting?.naturalWidth) {
    ctx.drawImage(dockPainting, 0, 0, 800, 400);
    ctx.fillStyle = 'rgba(9,33,42,.31)';
    ctx.fillRect(0,0,800,400);
    return;
  }
  const bg=ctx.createLinearGradient(0,0,0,400);
  bg.addColorStop(0,'#162d39');bg.addColorStop(.64,'#314d54');bg.addColorStop(1,'#162b32');
  ctx.fillStyle=bg;ctx.fillRect(0,0,800,400);
  // Dock windows and their soft light stay behind the measuring apparatus.
  ctx.save();ctx.globalAlpha=.19;
  for(const x of [-38,178,394,610]) {
    roundBox(ctx,x,-56,184,162,28,'#496c73','#80999a');
    roundBox(ctx,x+8,-50,168,146,22,'#6c9392');
    line(ctx,x+8,58,x+176,58,'#314f59',5);
  }
  ctx.restore();
  const deck=[[-112,-27,-28],[112,-27,-28],[112,-27,34],[-112,-27,34]];
  polygon(ctx,deck.map(project),'#385458','#4f6d6d');
  for(let z=-25;z<=32;z+=8) pathLine(ctx,project,[-112,-27,z],[112,-27,z],'#698081',.9);
  for(let x=-100;x<=100;x+=20) pathLine(ctx,project,[x,-27,-28],[x,-27,34],'#496365',.9);
}

function cargo(ctx, project, x, mass, angle, fixed) {
  const mount=(a,b,z)=>onBeam(x+a,b,z,angle);
  const palette=fixed?[167,143,185]:[87,193,162];
  // Identical one-kilogram plates stack along the axle direction (depth), so
  // the position and the moment arm do not change when one plate is added.
  const profile=[[-4.1,6.2],[3,6.2],[5.2,3.9],[5.2,-4.7],[3.3,-6.2],[-3.8,-6.2],[-5.2,-4.5],[-5.2,4.5]];
  for(let i=0;i<mass;i++) {
    const z=-mass*2.65+i*5.3;
    extrusion(ctx,project,profile,z+.2,z+5.1,palette,mount);
  }
  const front=mass*2.65;
  const facePoint = p => project(mount(...p));
  for (const edge of [-3.6,3.6]) {
    pathLine(ctx,facePoint,[edge,3.9,front+.08],[edge,-3.9,front+.08],shade(palette,.77),1);
  }
  cylinder(ctx,project,0,0,2.1,front,front+.55,brass,mount);
  pathLine(ctx,p=>project(mount(...p)),[-1.15,0,front+.6],[1.15,0,front+.6],'#73522e',1.4);
  const top=project(mount(0,7,front));
  const y=top.y-23;
  line(ctx,top.x,y+13,top.x,top.y-1,fixed?'#eedcff':'#cef7e2',1.8);
  roundBox(ctx,top.x-35,y-14,70,28,10,'#172f39',fixed?'#c4a5d9':'#a0e0c7');
  text(ctx,mass+' ק״ג',top.x,y+1,fixed?'#f8e7ff':'#c1f7de',19);
}

function level(ctx, angle, released) {
  const cx=400, y=37;
  roundBox(ctx,cx-116,7,232,80,16,'rgba(22,41,46,.89)','#94a49b');
  ctx.save();
  ctx.translate(cx,y);
  ctx.rotate(angle);
  roundBox(ctx,-67,-11,134,22,10,'#c7a069','#6e614a');
  roundBox(ctx,-58,-7,116,14,7,'#82997b');
  // The bubble goes to the high end. The housing tilts with the real beam.
  const bubble=-46*Math.sin(angle)/Math.sin(Math.PI/15);
  roundBox(ctx,bubble-9,-6,18,12,6,'#e3f39a');
  for(const sign of [-1,1]) line(ctx,sign*12,-9,sign*12,9,'#233d36',2);
  ctx.restore();
  text(ctx,released?'פלס הקורה':'פלס · לפני השחרור',cx,68,'#edf5e7',17);
}

function dimensions(ctx, project, arm) {
  roundBox(ctx,104,329,592,64,13,'rgba(24,42,46,.93)','#96a99e');
  const pivot=project([0,0,0]);
  for(const side of [-1,1]) {
    const at=side<0?30:arm;
    const edge=project([side*at,0,0]);
    const color=side<0?'#e6c7fa':'#b5f1d6', y=347;
    line(ctx,pivot.x+side*4,y,edge.x,y,color,2);
    for(const x of [pivot.x,edge.x]) line(ctx,x,y-5,x,y+5,color,2);
    const labelX=pivot.x + side*Math.max(90,Math.abs(edge.x-pivot.x)/2);
    text(ctx,(side<0?'שמאל':'ימין')+' · '+at+' ס״מ',labelX,373,color,20);
  }
}

export function drawLeverYard(ctx, params, t, sample, view, showState = true) {
  const project=leverCamera(view?.side), angle=sample.angle;
  ctx.save();
  ctx.lineJoin='round';
  sceneBackdrop(ctx,project);
  const anchor=project([0,-27,0]);
  ctx.fillStyle='rgba(9,27,31,.32)';ctx.beginPath();ctx.ellipse(anchor.x,anchor.y+4,155,12,0,0,2*Math.PI);ctx.fill();
  box(ctx,project,-15,-26.9,15,-23.5,-10,13,teal);
  const support=[[-12,-23],[0,2],[3,1],[13,-23]];
  extrusion(ctx,project,support,-8,-4.5,teal);
  for (const sign of [-1,1]) {
    const x=sign*70;
    // The stop height follows the fixed 12-degree end stop, not the current tilt.
    const [endX, stopHeight] = onBeam(sign * 70, -1.65, 0, sign * Math.PI / 15);
    box(ctx,project,endX-2,-26.8,endX+2,stopHeight-1.5,-3,3,teal);
    box(ctx,project,endX-3,stopHeight-1.5,endX+3,stopHeight,-3.5,3.5,brass);
    if(t>0 && Math.abs(angle)>.016) {
      ctx.save();ctx.setLineDash([5,5]);pathLine(ctx,project,[x,0,0],[0,0,0],'#8aa5a1',1.5);ctx.restore();
    }
  }
  const mount=(x,y,z)=>onBeam(x,y,z,angle);
  extrusion(ctx,project,rectangle(-70,-1.65,70,1.65),-2.8,2.8,oak,mount);
  for(let cm=-60;cm<=60;cm+=10) {
    pathLine(ctx,project,mount(cm,1.68,-2.9),mount(cm,1.68,2.9),'#624d39',1.6);
    pathLine(ctx,project,mount(cm,1.65,2.9),mount(cm,-.5,2.9),'#624d39',1.3);
  }
  cargo(ctx,project,-30,2,angle,true);
  cargo(ctx,project,params.arm,params.mass,angle,false);
  extrusion(ctx,project,support,4.5,7,teal);
  const inset = [[-8,-20.7],[.8,-2.8],[9,-20.7]];
  polygon(ctx,inset.map(([x,y])=>project([x,y,7.05])), '#487778', '#789a8b');
  for (const x of [-10,10]) cylinder(ctx,project,x,-21.8,.7,7,7.3,brass);
  cylinder(ctx,project,0,0,3.3,6.95,8.05,brass);
  cylinder(ctx,project,0,0,1.05,8.05,8.15,[82,91,85]);
  level(ctx,angle,t>0);
  dimensions(ctx,project,params.arm);
  if(showState) {
    const state=t<=0?'הקורה מוחזקת':sample.balanced?'מאוזנת':angle>0?'ימין למטה':'שמאל למטה';
    roundBox(ctx,590,17,172,36,13,'rgba(22,41,46,.89)','#94a49b');
    text(ctx,state,676,34,'#edf5e7',19);
  }
  ctx.restore();
}
