import {makeMeshes} from './body-model-mesh.js';
import {gpu,software} from './body-model-render.js';

// Coordinates on the model, then local camera height, preferred viewing
// angle, and preferred label side. Positive X is the subject’s left.
const landmarks={
  skin:[-31,104,3.7,46,13,-1], brain:[4,169,8,39,-15,1],
  eye:[4.55,161,12.6,33,-8,1], ear:[-13.2,159,2.4,32,55,-1],
  teeth:[-2,154.75,12.4,30,5,-1], nose:[.45,158.6,13.6,30,-26,1],
  lungs:[-11,126,6,56,12,-1], heart:[3,123,10,42,-6,1],
  belly:[6,108,8,43,0,1], muscle:[-26,120,5,49,12,-1],
  knee:[11.7,41,5.3,49,-14,1], hand:[35.8,83,3.4,34,-6,1],
};
const DEG=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const overview=[0,90,0,196,0];
const layers=['body','bones','organs','nerves','vessels'];
function camera(size,pose) {
  const [width,height]=size,[x,y,z,span,angle]=pose;
  const c=Math.cos(angle*DEG),s=Math.sin(angle*DEG);
  const scale=Math.min(height,width*1.39)/span;
  const dx=width/2-scale*(x*c+z*s),dy=height/2+scale*y;
  return {width,height,c,s,scale,dx,dy,
    project:([a,b,d])=>[dx+scale*(a*c+d*s),dy-scale*b]};
}
function fit(canvas,width,height,dpr) {
  const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));
  if(canvas.width!==w) canvas.width=w;
  if(canvas.height!==h) canvas.height=h;
}
function sheet(name) {
  const canvas=document.createElement('canvas');
  canvas.className=name;
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{width:'100%',height:'100%',position:'absolute',inset:'0',display:'block'});
  return canvas;
}
function drawPins(ctx,keys,view,focus) {
  const {width:w,height:h,scale,c,project}=view;
  const labels=[];
  for(const [id,button] of keys) {
    const location=landmarks[id];
    const [x,y]=project(location);
    const hidden=x<0||x>w||y<0||y>h;
    button.hidden=hidden;
    button.style.display=hidden?'none':'';
    if(hidden) continue;
    const side=location[5]*(c<0?-1:1),fw=button.offsetWidth/2,fh=button.offsetHeight/2;
    const reach=clamp(49*scale,48,w*.30);
    const natural=side<0?Math.min(x-fw-27,w/2-reach-fw):Math.max(x+fw+27,w/2+reach+fw);
    labels.push({id,x,y,side,button,fw,fh,bx:clamp(natural,fw+6,w-fw-6),by:clamp(y,fh+7,h-fh-7)});
  }
  // On small screens move callouts apart, leaving their leader endpoints
  // on the original anatomy. Fixed left and right tracks avoid crossing.
  for(const side of [-1,1]) {
    const group=labels.filter(p=>p.side===side).sort((a,b)=>a.by-b.by);
    let edge=5;
    for(const item of group) {
      item.by=Math.max(item.by,edge+item.fh);
      edge=item.by+item.fh+5;
    }
    edge=h-5;
    for(const item of group.reverse()) {
      item.by=Math.min(item.by,edge-item.fh);
      edge=item.by-item.fh-5;
    }
  }
  for(const {id,button,x,y,bx,by,fw,side} of labels) {
    button.style.left=bx+'px';
    button.style.top=by+'px';
    const active=focus===id;
    const end=bx-side*fw;
    const radius=active?5:clamp(scale*1.25,1.8,4.2);
    const light=active?'#ffdf78':'#b9fff7';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo((x+end)*.5,by);
    ctx.lineTo(end+side*3,by);
    ctx.lineJoin='round';
    ctx.strokeStyle='#0d385bbd';
    ctx.lineWidth=radius<2.8?2:3;
    ctx.stroke();
    ctx.strokeStyle=light;
    ctx.lineWidth=radius<2.8?1.15:1.55;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.strokeStyle='#093047';
    ctx.lineWidth=radius<2.8?1.72:2.6;
    ctx.stroke();
    ctx.fillStyle=light;
    ctx.fill();
    if(active) {
      ctx.beginPath();
      ctx.arc(x,y,11,0,2*Math.PI);
      ctx.lineWidth=1.9;
      ctx.strokeStyle=light;
      ctx.stroke();
    }
    button.style.visibility='';
  }
  return labels;
}

export function mountModel(el,{select}) {
  const mesh=makeMeshes();
  const keys=new Map();
  const controller=new AbortController();
  const events={signal:controller.signal};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const leads=sheet('body-leads');
  leads.style.pointerEvents='none';
  const ctx=leads.getContext('2d');
  let canvas,renderer,softwareMode=false;
  let pose=overview.slice(),target=pose,transition=null;
  let layer='body',focus=null,frame=0,disposed=false,hits=[],tap;
  const contacts=new Map();

  function schedule() {
    if(!frame&&!disposed) frame=requestAnimationFrame(render);
  }
  function surface(forceCPU=false) {
    const previous=canvas;
    canvas=sheet('body-model');
    // Hardened browsers can throw on GPU access instead of returning null.
    try { renderer=forceCPU ? null : gpu(canvas); }
    catch { renderer=null; }
    softwareMode=!renderer;
    if(!renderer) {
      canvas=sheet('body-model');
      renderer=software(canvas);
    } else canvas.addEventListener('webglcontextlost',()=>{
      contacts.clear();
      surface(true);
      schedule();
    },events);
    Object.assign(canvas.style,{touchAction:'none',cursor:'grab',userSelect:'none'});
    canvas.dataset.renderer=softwareMode?'canvas':'webgl';
    if(previous) previous.replaceWith(canvas);
    else el.prepend(canvas,leads);
  }
  surface();
  function render(now) {
    frame=0;
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h) return;
    if(transition) {
      const t=reduced.matches?1:clamp((now-transition.start)/transition.duration,0,1);
      const f=t*t*(3-2*t);
      pose=transition.from.map((a,i)=>a+(target[i]-a)*f);
      if(t>=1) transition=null;
      else schedule();
    }
    const moving=contacts.size||transition;
    const view=camera([w,h],pose);
    const pixel=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2600000/(w*h)));
    // Keep interaction responsive on devices doing all the lighting in JS.
    // Supersample the final still and keep the label overlay sharp throughout.
    const quality=softwareMode ? Math.min(moving ? .92 : Math.max(pixel,1.6),
      Math.sqrt((moving ? 220000 : 1100000)/(w*h))) : pixel;
    fit(canvas,w,h,quality);
    fit(leads,w,h,pixel);
    const parts=layer==='body'?[]:[{...mesh('shell'),shell:true}];
    parts.push(mesh(layer),mesh('shorts'));
    renderer.draw(view,parts);
    ctx.setTransform(leads.width/w,0,0,leads.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    hits=drawPins(ctx,keys,view,focus);
  }
  function move(next,duration=390) {
    target=next;
    if(reduced.matches||!duration) {
      pose=next;
      transition=null;
    } else transition={from:pose,start:performance.now(),duration};
    schedule();
  }
  function frameLandmark(id) {
    const next=(landmarks[id]||overview).slice(0,5);
    next[4]+=360*Math.round((pose[4]-next[4])/360);
    move(next,520);
  }
  function show({layer:next,focus:id=null,pins=[]}) {
    layer=layers.includes(next)?next:'body';
    const landmark=Object.hasOwn(landmarks,id)?id:null;
    if(focus!==landmark) {
      focus=landmark;
      frameLandmark(focus);
    }
    for(const [id,button] of keys) {
      if(!pins.some(pin=>pin.id===id)) {
        button.remove();
        keys.delete(id);
      }
    }
    for(const {id,name} of pins) {
      if(!Object.hasOwn(landmarks,id)) continue;
      let button=keys.get(id);
      if(!button) {
        button=document.createElement('button');
        button.type='button';
        button.className='body-pin';
        button.dataset.pin=id;
        button.style.position='absolute';
        button.style.visibility='hidden';
        button.append(document.createElement('span'));
        keys.set(id,button);
        el.append(button);
      }
      button.setAttribute('aria-label',name);
      button.setAttribute('aria-pressed',String(id===focus));
      button.firstChild.textContent=name;
    }
    schedule();
  }
  function rotate(degrees) {
    const next=target.slice();
    next[4]+=degrees;
    move(next);
  }
  function zoom(factor) {
    const next=target.slice();
    next[3]=clamp(next[3]/factor,21,210);
    move(next,240);
  }
  function distance() {
    const [a,b]=contacts.values();
    return Math.max(4,Math.hypot(a.x-b.x,a.y-b.y));
  }
  function hotspot(e) {
    const rect=canvas.getBoundingClientRect();
    let closest,range=e.pointerType==='touch'?18:12;
    for(const {id,x,y} of hits) {
      const d=Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y);
      if(d<range && keys.has(id)) {
        closest=id;
        range=d;
      }
    }
    return closest;
  }
  el.addEventListener('click',e=>{
    const pin=e.target.closest('.body-pin');
    if(pin&&keys.get(pin.dataset.pin)===pin) select(pin.dataset.pin);
  },events);
  el.addEventListener('pointerdown',e=>{
    if(e.target!==canvas||e.button!==0||contacts.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    tap=contacts.size===1?hotspot(e):null;
    canvas.style.cursor='grabbing';
    move(pose,0);
  },events);
  el.addEventListener('pointermove',e=>{
    const point=contacts.get(e.pointerId);
    if(!point) {
      if(e.target===canvas&&!contacts.size) canvas.style.cursor=hotspot(e)?'pointer':'grab';
      return;
    }
    if(tap&&Math.hypot(e.clientX-point.x,e.clientY-point.y)<6) return;
    tap=null;
    const next=pose.slice();
    if(contacts.size===2) {
      const before=distance();
      point.x=e.clientX;
      point.y=e.clientY;
      next[3]=clamp(next[3]*before/distance(),21,210);
    } else {
      next[4]+=(e.clientX-point.x)*360/clamp(el.clientWidth,340,670);
      if(next[3]<174) {
        const {scale}=camera([el.clientWidth,el.clientHeight],next);
        next[1]=clamp(next[1]+(e.clientY-point.y)/scale,0,180);
      }
      point.x=e.clientX;
      point.y=e.clientY;
    }
    move(next,0);
  },events);
  for(const event of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(event,e=>{
    if(!contacts.delete(e.pointerId)) return;
    if(!contacts.size) canvas.style.cursor='grab';
    schedule();
    if(tap&&event==='pointerup'&&tap===hotspot(e)) select(tap);
    tap=null;
  },events);
  el.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.key==='ArrowRight') rotate(20);
    else if(e.key==='ArrowLeft') rotate(-20);
    else if(e.key==='+'||e.key==='=') zoom(1.25);
    else if(e.key==='-') zoom(.8);
    else if(e.key==='Home') frameLandmark(focus);
    else return;
    e.preventDefault();
  },events);
  const resizer=new ResizeObserver(schedule);
  resizer.observe(el);
  document.fonts?.ready.then(schedule);
  schedule();
  return {
    show,rotate,zoom,
    reset(){frameLandmark(focus)},
    dispose(){
      disposed=true;
      if(frame) cancelAnimationFrame(frame);
      resizer.disconnect();
      controller.abort();
      renderer.dispose();
      canvas.remove();
      leads.remove();
      keys.forEach(button=>button.remove());
    },
  };
}
