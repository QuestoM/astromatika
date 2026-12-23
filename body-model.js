import {anatomy,bodyModelLines} from './body-model-lines.js';
import {atlasFor,loadAtlas} from './body-atlas.js';
import {makeMeshes} from './body-model-mesh.js';
import {gpu,software} from './body-model-render.js';

// Coordinates on the model, then local camera height, preferred viewing
// angle, and preferred label side. Positive X is the subject’s left. Six
// labels on each side leave room for all the organs at once.
const landmarks={
  skin:[-31,104,3.7,46,13,-1], brain:[5,169,2,32,-66,1],
  eye:[4.55,161,12.6,33,-8,1], ear:[-13.2,159,2.4,32,55,-1],
  teeth:[-2,154.75,12.4,30,5,-1], nose:[.45,158.6,13.6,30,-26,1],
  lungs:[-11,126,6,52,4,-1], heart:[3,123,9,27,-11,1],
  belly:[5.8,108,8,38,0,1], muscle:[-26,120,5,49,12,-1],
  knee:[-11.7,41,5.3,49,14,-1], hand:[35.8,83,3.4,34,-6,1],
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
// In percent the names keep their place on a figure that is still stretched,
// between the moment a phone turns and the next drawing.
function place(button,{width,height},x,y) {
  button.style.left=100*x/width+'%';
  button.style.top=100*y/height+'%';
}
function drawPins(ctx,keys,view,focus) {
  const {width:w,height:h,floor,scale,c,project}=view;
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
    labels.push({id,x,y,side,button,fw,fh,bx:clamp(natural,fw+6,w-fw-6),by:clamp(y,fh+7,floor-fh-7)});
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
    edge=floor-5;
    for(const item of group.reverse()) {
      item.by=Math.min(item.by,edge-item.fh);
      edge=item.by-item.fh-5;
    }
    // In a window too low for all of them they close up evenly instead.
    if(edge<-4&&group.length>1) {
      const {fh}=group[0],step=(floor-4-2*fh)/(group.length-1);
      group.forEach((item,i)=>{item.by=floor-2-fh-i*step;});
    }
  }
  for(const {id,button,x,y,bx,by,fw,side} of labels) {
    place(button,view,bx,by);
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


// Keep silhouettes as a frame of reference. A second, depth-independent
// pass makes the selected organ easy to follow, including around the back.
function spotlight(part,id) {
  if(!['lungs','heart','belly','brain'].includes(id)) return;
  const i=part.groups.findIndex(g=>g.id===id);
  if(i<0) return;
  const start=part.groups[i].start;
  return {start,count:(part.groups[i+1]?.start??part.index.length)-start};
}

// Orthographic ray hit. Use the very triangles being drawn, so a tap can
// reach an organ even when its text pin belongs to a different page.
export function pickStructure(part,view,px,py,focus) {
  const {c,s,dx,dy,scale}=view;
  const x=(px-dx)/scale,y=(dy-py)/scale;
  const {data:v,index,groups}=part;
  if(y<0||y>183||Math.abs(x)>45) return;
  const front=spotlight(part,focus);
  let hit=-1,depth=-Infinity;
  for(let i=0;i<index.length;i+=3) {
    const a=9*index[i],b=9*index[i+1],d=9*index[i+2];
    const ya=v[a+1],yb=v[b+1],yd=v[d+1];
    if(y<Math.min(ya,yb,yd)||y>Math.max(ya,yb,yd)) continue;
    const xa=c*v[a]+s*v[a+2],xb=c*v[b]+s*v[b+2],xd=c*v[d]+s*v[d+2];
    if(x<Math.min(xa,xb,xd)||x>Math.max(xa,xb,xd)) continue;
    const det=(xb-xa)*(yd-ya)-(xd-xa)*(yb-ya);
    if(Math.abs(det)<1e-8) continue;
    const u=((x-xa)*(yd-ya)-(y-ya)*(xd-xa))/det;
    const t=((y-ya)*(xb-xa)-(x-xa)*(yb-ya))/det;
    if(u<0||t<0||u+t>1) continue;
    const z=(1-u-t)*(c*v[a+2]-s*v[a])+u*(c*v[b+2]-s*v[b])+t*(c*v[d+2]-s*v[d]);
    const score=z+(front&&i>=front.start&&i<front.start+front.count?100:0);
    if(score>depth){depth=score;hit=i;}
  }
  if(hit<0) return;
  let id;
  for(const group of groups) {if(group.start>hit) break; id=group.id;}
  const side=Math.abs(x*c-depth*s);
  if(y>=69&&y<99&&side<22) return;
  if(Object.hasOwn(landmarks,id)) return id;
  if(y<70) return 'knee';
  if(y>149) {
    if(y>165) return 'brain';
    if(side>10.9) return 'ear';
    if(y<156) return 'teeth';
    return side<2.45?'nose':'eye';
  }
  if(side>19) return y<91?'hand':y<114?'skin':'muscle';
  if(y<115) return 'belly';
  if(y<141) return side<5?'heart':'lungs';
}


// The points are real landmarks on the starting view, not arbitrary offsets
// from the camera. Hide them when they would mark the wrong side of the
// anatomy, and let the primary controls win on narrow screens.
const captions={
  organs:{
    heart:[['aorta',.8,132.4,5,-1],['apex',8.8,118.7,6,-1]],
    lungs:[['windpipe',0,140.1,1.8,1],['bronchi',8.3,128.2,9,1]],
    belly:[['liver',-8,114.6,9,-1],['stomach',9,113.3,9,1],['bowel',-4,104.4,8,-1]],
    muscle:[['shoulder',-22,134,5,1]],
  },
  nerves:{
    brain:[['balance',4,161.4,-6,-1],['spine',0,155.1,-4.9,1]],
    hand:[['nerve',37.4,77.2,1.6,-1]],
  },
  bones:{
    teeth:[['incisors',1.3,154.8,11,1],['jaw',3.6,151.5,9,-1]],
    knee:[['femur',-11.4,51,1,-1],['tibia',-11.9,31,2,-1]],
  },
  body:{
    ear:[['ear',-13.2,160.4,2.6,1]],
    eye:[['pupil',-4.4,161.2,12.8,-1]],
    nose:[['nose',-.46,158.02,13.26,-1]],
    skin:[['elbow',-28.8,112,3.1,1]],
  },
};

function makeCaptions(el) {
  const controls=new Map();
  const card=document.createElement('div');
  card.className='body-caption';
  card.setAttribute('role','group');
  card.hidden=true;
  const close=document.createElement('button');
  close.type='button';
  close.textContent='×';
  close.setAttribute('aria-label','סגירת ההסבר');
  const title=document.createElement('strong'),text=document.createElement('div');
  text.setAttribute('aria-live','polite');
  card.append(close,title,text);
  el.append(card);
  let opener;
  function dismiss(restore=false) {
    if(!opener) return;
    window.AstroVoice?.clearLayer(card);
    card.hidden=true;
    opener.setAttribute('aria-expanded','false');
    if(restore) opener.focus({preventScroll:true});
    opener=null;
    return true;
  }
  close.onclick=()=>dismiss(true);
  function buttonFor(id) {
    if(controls.has(id)) return controls.get(id);
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='body-note';
    btn.dataset.anatomy=id;
    btn.textContent=anatomy[id][0]+' ＋';
    btn.setAttribute('aria-label','על '+anatomy[id][0]);
    btn.setAttribute('aria-expanded','false');
    btn.onclick=()=>{
      if(opener===btn) {dismiss(true);return;}
      dismiss();
      opener=btn;
      btn.setAttribute('aria-expanded','true');
      const [name,fact]=anatomy[id];
      title.textContent=name;
      text.textContent=fact;
      const high=btn.offsetTop<el.clientHeight/2;
      card.style.top=high?'auto':'6px';
      card.style.bottom=high?'6px':'auto';
      card.setAttribute('aria-label',name);
      card.hidden=false;
      close.focus({preventScroll:true});
      const key='body-model-'+id;
      window.AstroVoice?.setNarration({id:key,text:bodyModelLines[key],speaker:'nitza',guideId:key,auto:true,exactOnly:true},card);
    };
    el.append(btn);
    controls.set(id,btn);
    return btn;
  }
  function layout(ctx,view,layer,focus,pins) {
    const {width:w,height:h,floor,project,c,s}=view;
    const angle=(landmarks[focus]?.[4]||0)*DEG;
    const notes=c*Math.cos(angle)+s*Math.sin(angle)>.99?captions[layer]?.[focus]:null;
    const visible=new Set(),labels=view.taken?[...pins,view.taken]:pins.slice();
    const em=clamp(Math.floor(Math.min(h*.039,w*.036)),14,19);
    for(const [id,a,b,d,side] of notes||[]) {
      const [x,y]=project([a,b,d]);
      if(x<0||x>w||y<0||y>h) continue;
      const btn=buttonFor(id);
      btn.style.display='';
      btn.style.fontSize=em+'px';
      const fw=btn.offsetWidth*.5,fh=btn.offsetHeight*.5;
      const bx=side<0?6+fw:w-6-fw;
      const end=bx-side*fw;
      if((end-x)*side<11) continue;
      const by=[y,y-2*fh-7,y+2*fh+7].map(p=>clamp(p,fh+6,floor-fh-6))
        .find(p=>!labels.some(l=>Math.abs(l.by-p)<l.fh+fh+5&&Math.abs(l.bx-bx)<l.fw+fw+6));
      if(by===undefined) continue;
      place(btn,view,bx,by);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(end,by);
      ctx.lineWidth=3.3;
      ctx.strokeStyle='#0d3148bc';
      ctx.stroke();
      ctx.lineWidth=1.35;
      ctx.strokeStyle='#bcfff7';
      ctx.stroke();
      ctx.fillStyle='#f1fffa';
      ctx.beginPath();
      ctx.arc(x,y,3.1,0,2*Math.PI);
      ctx.strokeStyle='#0d3148';
      ctx.stroke();
      ctx.fill();
      visible.add(id);
      labels.push({bx,by,fw,fh});
    }
    for(const [id,btn] of controls) {
      if(visible.has(id)) continue;
      btn.style.display='none';
      if(opener===btn) dismiss();
    }
  }
  return {layout,dismiss,dispose() {dismiss();card.remove();controls.forEach(btn=>btn.remove());}};
}


export function mountModel(el,{select}) {
  const mesh=makeMeshes();
  const keys=new Map();
  const tips=makeCaptions(el);
  const controller=new AbortController();
  const events={signal:controller.signal};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const leads=sheet('body-leads');
  leads.style.pointerEvents='none';
  const ctx=leads.getContext('2d');
  let canvas,renderer,softwareMode=false;
  let pose=overview.slice(),target=pose,transition=null;
  let painted,layer='body',focus=null,frame=0,disposed=false,hits=[],tap;
  const contacts=new Map();

  function schedule() {
    if(!frame&&!disposed&&canvas) frame=requestAnimationFrame(render);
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
  // Paint the room first. Building the figure takes a slow phone a moment.
  requestAnimationFrame(()=>setTimeout(()=>{
    if(disposed) return;
    surface();
    // A short turn on arrival shows that this is a figure to look around.
    if(!focus&&!softwareMode&&!reduced.matches) {
      pose=overview.slice();
      pose[4]-=42;
      move(overview.slice(),1200);
    } else schedule();
  }));

  // The simple organs are complete, so nothing waits for the detailed ones.
  // Say that they are coming only when it takes a while.
  const files=new Map(),notice=document.createElement('div');
  notice.className='body-wait';
  notice.hidden=true;
  notice.setAttribute('role','status');
  el.append(notice);
  el.tabIndex=-1;
  let patience;
  function report() {
    const state=files.get(atlasFor(layer));
    clearTimeout(patience);
    if(!state||state==='ready') {
      notice.hidden=true;
      return;
    }
    const failed=state==='failed';
    patience=setTimeout(()=>{
      const line=document.createElement('span');
      line.textContent=failed?'הפרטים הקטנים לא הגיעו':'עוד רגע יופיעו כל הפרטים';
      notice.dataset.state=state;
      notice.replaceChildren(line);
      if(failed) {
        const again=document.createElement('button');
        again.type='button';
        again.textContent='לנסות שוב';
        again.onclick=()=>{
          el.focus({preventScroll:true});
          detail(true);
        };
        notice.append(again);
      }
      notice.hidden=false;
      schedule();
    },failed||!notice.hidden?0:700);
  }
  function detail(again=false) {
    const file=atlasFor(layer);
    if(file&&(!files.has(file)||again&&files.get(file)==='failed')) {
      files.set(file,'loading');
      loadAtlas(file).then(parts=>{
        if(disposed) return;
        const same=layers.filter(name=>atlasFor(name)===file);
        if(same.includes(layer)) melt();
        mesh.refine(parts,same);
        files.set(file,'ready');
        report();
        schedule();
      },()=>{
        if(disposed) return;
        files.set(file,'failed');
        report();
      });
    }
    report();
  }
  window.addEventListener('online',()=>detail(true),events);
  // A message with a button must not cover the names. They move up for it, and
  // where they cannot, the button alone fits between the two columns.
  function makeWay(view) {
    const {width:w,height:h}=view;
    const need=side=>[...keys].reduce((sum,[id,button])=>sum+(landmarks[id][5]===side?button.offsetHeight+5:0),5);
    notice.toggleAttribute('data-tight',h<290);
    if(Math.max(need(-1),need(1))>notice.offsetTop) notice.setAttribute('data-tight','');
    const {offsetTop:top,offsetWidth:width,offsetHeight:height}=notice;
    if(!notice.hasAttribute('data-tight')&&width>w*.45) view.floor=top;
    view.taken={bx:w/2,by:top+height/2,fw:width/2,fh:height/2};
  }
  // A picture of the simple organs fades over the detailed ones behind it.
  function melt() {
    if(reduced.matches||!painted||transition||contacts.size||painted.system!==mesh(layer)) return;
    // The pixels of a WebGL canvas can be copied only right after drawing.
    render(performance.now());
    const still=sheet('body-melt');
    still.style.pointerEvents='none';
    still.width=canvas.width;
    still.height=canvas.height;
    still.getContext('2d').drawImage(canvas,0,0);
    canvas.after(still);
    still.animate([{opacity:1},{opacity:0}],{duration:500,easing:'ease-out'}).onfinish=()=>still.remove();
  }

  function render(now) {
    if(frame) cancelAnimationFrame(frame);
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
    view.floor=h;
    if(!notice.hidden&&notice.dataset.state==='failed') makeWay(view);
    const pixel=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2600000/(w*h)));
    // Keep interaction responsive on devices doing all the lighting in JS.
    // Supersample the final still and keep the label overlay sharp throughout.
    const quality=softwareMode ? Math.min(moving ? .92 : Math.max(pixel,1.6),
      Math.sqrt((moving ? 220000 : 1100000)/(w*h))) : pixel;
    fit(canvas,w,h,quality);
    fit(leads,w,h,pixel);
    const parts=layer==='body'?[]:[{...mesh('shell'),shell:true}];
    const system=mesh(layer);
    const cut=spotlight(system,focus);
    if(cut) parts.push({...system,background:true},{...system,...cut,cutaway:true});
    else parts.push(system);
    parts.push(mesh('shorts'));
    renderer.draw(view,parts);
    ctx.setTransform(leads.width/w,0,0,leads.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    painted={view,system,focus};
    hits=drawPins(ctx,keys,view,focus);
    tips.layout(ctx,view,layer,moving?null:focus,hits);
  }
  function move(next,duration=390) {
    tips.dismiss();
    target=next;
    if(reduced.matches||!duration) {
      pose=next;
      transition=null;
    } else transition={from:pose,start:performance.now(),duration};
    schedule();
  }
  function frameLandmark(id) {
    const next=(landmarks[id]||overview).slice(0,5);
    // Frame both sides of the reference anatomy while retaining the
    // anatomical attachment point of the leader.
    if(['brain','lungs','belly'].includes(id)) next[0]=0;
    if(id==='heart') next[1]=125;
    if(id==='brain') next[1]=166;
    if(id==='lungs') next[1]=128;
    if(id==='belly') next[1]=109;
    // In a tall portrait viewport the pair of lungs still fits across it.
    if(['lungs','belly'].includes(id)) next[3]=Math.max(next[3],46*Math.min(el.clientHeight/Math.max(1,el.clientWidth),1.39));
    next[4]+=360*Math.round((pose[4]-next[4])/360);
    move(next,520);
  }
  function show({layer:wanted,focus:id=null,pins=[]}) {
    tips.dismiss();
    layer=layers.includes(wanted)?wanted:'body';
    const landmark=Object.hasOwn(landmarks,id)?id:null;
    if(focus!==landmark) {
      focus=landmark;
      frameLandmark(focus);
    }
    for(const [id,button] of keys) {
      if(!pins.some(pin=>pin.id===id)) {
        resizer.unobserve(button);
        button.remove();
        keys.delete(id);
      }
    }
    // Work backwards so that every new pin lands before the ones that follow
    // it, and the Tab key visits them in the given order.
    let next=notice;
    for(const {id,name,label=name,share=0} of pins.slice().reverse()) {
      let button=keys.get(id);
      if(!button) {
        button=document.createElement('button');
        button.type='button';
        button.className='body-pin';
        button.dataset.pin=id;
        button.style.visibility='hidden';
        button.append(document.createElement('span'));
        keys.set(id,button);
        el.insertBefore(button,next);
        resizer.observe(button);
      }
      next=button;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed',String(id===focus));
      button.style.setProperty('--share',share);
      button.toggleAttribute('data-found',share>0);
      button.toggleAttribute('data-all',share===1);
      button.firstChild.textContent=name;
    }
    detail();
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
  function zoomAt(base,factor,point,moved=point) {
    const r=canvas.getBoundingClientRect();
    const next=base.slice();
    next[3]=clamp(base[3]/factor,21,210);
    const {c,s,scale}=camera([r.width,r.height],base);
    const after=scale*base[3]/next[3];
    // The same anatomical point stays behind the fingers as they spread
    // or move together. A two-finger drag also pans a magnified cutaway.
    const mx=r.left+r.width*.5,my=r.top+r.height*.5;
    const dx=(point.x-mx)/scale-(moved.x-mx)/after;
    const dy=(my-point.y)/scale-(my-moved.y)/after;
    next[0]=clamp(next[0]+dx*c,-41,41);
    next[1]=clamp(next[1]+dy,1,179);
    next[2]=clamp(next[2]+dx*s,-16,16);
    return next;
  }
  function midpoint() {
    const [a,b]=contacts.values();
    return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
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
    if(closest||!painted) return closest;
    const px=e.clientX-rect.left,py=e.clientY-rect.top;
    const hit=pickStructure(painted.system,painted.view,px,py,painted.focus);
    // The gap between hemispheres or between nerve fibres is a natural
    // target for small fingers. Honour a tap on the silhouette there.
    return hit || (layer!=='body' && pickStructure(mesh('shell'),painted.view,px,py));
  }
  el.addEventListener('wheel',e=>{
    if(e.target!==canvas||e.ctrlKey||e.metaKey||contacts.size||!e.deltaY) return;
    const amount=e.deltaY*(e.deltaMode===0?1:e.deltaMode===1?18:el.clientHeight);
    const next=zoomAt(target,Math.exp(clamp(-amount*.002,-.28,.28)),{x:e.clientX,y:e.clientY});
    if(next[3]===target[3]) return;
    e.preventDefault();
    move(next,0);
  },{...events,passive:false});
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
    let next=pose.slice();
    if(contacts.size===2) {
      const before=distance(),center=midpoint();
      point.x=e.clientX;
      point.y=e.clientY;
      next=zoomAt(pose,distance()/before,center,midpoint());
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
    if(e.key==='Escape'&&tips.dismiss(true)) e.stopPropagation();
    else if(e.key==='ArrowRight') rotate(20);
    else if(e.key==='ArrowLeft') rotate(-20);
    else if(e.key==='+'||e.key==='=') zoom(1.25);
    else if(e.key==='-') zoom(.8);
    else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&target[3]<174) {
      const next=target.slice();
      next[1]=clamp(next[1]+(e.key==='ArrowUp'?1:-1)*next[3]*.16,1,179);
      move(next,200);
    }
    else if(e.key==='Home') frameLandmark(focus);
    else return;
    e.preventDefault();
  },events);
  // Redraw within the same frame, so a turned phone never shows a figure that
  // is stretched to its new shape. The names are watched too: their size
  // follows the size of this space, in some browsers one frame later.
  const resizer=new ResizeObserver(()=>{if(canvas) render(performance.now());});
  resizer.observe(el);
  document.fonts?.ready.then(schedule);
  schedule();
  return {
    show,rotate,zoom,closeCaption:tips.dismiss,
    reset(){frameLandmark(focus)},
    dispose(){
      disposed=true;
      clearTimeout(patience);
      if(frame) cancelAnimationFrame(frame);
      resizer.disconnect();
      controller.abort();
      tips.dispose();
      renderer?.dispose();
      canvas?.remove();
      leads.remove();
      notice.remove();
      keys.forEach(button=>button.remove());
    },
  };
}
