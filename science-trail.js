import { icon } from './icons.js';
import { scienceLessons } from './science-lessons.js';
import { stationMapCue, voyagePrompts } from './science-voyage-prompts.js';

export const trailVoices = {
  physics: {
    id:'voyage-physics-trail', speaker:'nitza',
    text:'בואי נטייל בין הניסויים! החליקי לאורך השביל או בחרי תחנה בעזרת החיצים. סימנתי בכוכב את התחנה שלך. כשתנבאי בעצמך שתי תוצאות שונות באותו ניסוי, תקבלי חותם שיקרב אותך לפרק הבא.',
  },
  astronomy: {
    id:'voyage-astronomy-trail', speaker:'lyra',
    text:'רואה את הכוכב הזהוב? שם מתחיל המסע שלך הערב. החליקי לאורך השביל או בחרי תצפית בעזרת החיצים. כל התחנות פתוחות, מהירח שלנו ועד לאור שמגיע מכוכב רחוק.',
  },
};

const scenery = {
  physics:['journeys/physics-atlas','journeys/area-skills','journeys/area-math','journeys/area-classroom','journeys/area-thinking','flight-observatory'],
  astronomy:['journeys/astronomy-atlas','times-relay','sky-gallery'],
};
const trailMark = '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
  '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/><path d="M15 5H8a3.5 3.5 0 0 0 0 7h8a3.5 3.5 0 0 1 0 7H9"/></svg>';
const arrow = (key, delta, label) => '<button type="button" data-' + key + '="' + delta +
  '" aria-label="' + label + '">' + icon(delta < 0 ? 'right':'left') + '</button>';

export function trailLink(base, count, station) {
  return '<a class="voy-trek" data-trail-entry href="' + base + '/map/trail' + (station ? '/' + station : '') + '">' +
    trailMark + 'שביל ' + count + ' התחנות</a>';
}

// A pin only previews a stop. Only an open stop receives a playable destination,
// computed by the atlas from the actual learning record, never from the URL.
export function trailView({area, chapters, stops, home, selected, starred, escape}) {
  const lands = scenery[area];
  const terrain = chapters.map((chapter, i) => '<div class="tr-land" aria-hidden="true" data-size="' +
    chapter.ids.length + '" style="background-image:url(./assets/' + lands[i % lands.length] + '.webp)"></div>').join('');
  const pins = stops.map(({id, title, chapter, target, earned, state}, i) => {
    const mark = !target ? '<i class="voy-lock"></i>' : earned ? '✓' : '';
    const status = !target ? 'נעולה' : earned ? 'הושלמה' : 'פתוחה';
    return '<button type="button" class="tr-pin" data-stop="' + id + '" data-leg="' + (chapter+1) +
      '" data-place="' + escape(chapters[chapter].name) + '" data-state="' + escape(state) + '"' +
      (target ? ' data-play="' + target.href + '" data-action-label="' + target.label + '"' : '') +
      ' data-earned="' + earned + '" data-home="' + (id===home) + '" tabindex="' + (id===selected ? 0:-1) +
      '" aria-pressed="' + (id===selected) + '" aria-label="תחנה ' + (i+1) + ' · ' + escape(title) +
      ' · ' + status + (id===home ? ' · התחנה שלי' : '') + '">' +
      '<b>' + (i+1) + (mark ? '<em>' + mark + '</em>' : '') + '</b><span>' + escape(title) + '</span>' +
      (id===home ? '<i class="tr-star" aria-hidden="true">★</i>' : '') + '</button>';
  }).join('');
  return '<section class="sc-map tr-map" data-journey-view="trail" data-field="' + area + '">' +
    '<header class="voy-head"><a class="voy-back" href="#' + area + '/map">' + icon('right') +
    'מפת הפרקים</a><h1 tabindex="-1">שביל ' + stops.length + ' התחנות</h1>' + starred + '</header>' +
    '<div class="tr-frame">' +
    '<div class="tr-window" dir="ltr" role="group" aria-label="בחירת תחנה בחיצים או בהחלקה">' +
      '<div class="tr-strip">' + terrain + '<svg class="tr-path" aria-hidden="true"></svg>' +
      '<div dir="rtl">' + pins + '</div><div class="tr-ship" aria-hidden="true">' +
      '<img alt="" src="./assets/crew-' + (area==='physics' ? 'nitza' : 'lyra') + '.webp"></div></div>' +
    '</div>' +
    '<nav class="tr-chapters" aria-label="דילוג בין פרקים">' + arrow('leg-shift',-1,'לפרק הקודם') +
      '<span><small></small><strong></strong></span>' + arrow('leg-shift',1,'לפרק הבא') + '</nav>' +
    '<button type="button" class="tr-home" aria-label="בחזרה לתחנה שלי"><span aria-hidden="true">★</span> התחנה שלי</button>' +
    '<div class="tr-dock">' +
      '<div class="tr-text" aria-live="polite" aria-atomic="true"><small></small><h2></h2><p></p><p class="tr-short"></p></div>' +
      '<nav class="tr-steps" aria-label="מעבר בין תחנות">' + arrow('stop-shift',-1,'לתחנה הקודמת') +
      '<bdi dir="ltr"></bdi>' + arrow('stop-shift',1,'לתחנה הבאה') + '</nav>' +
      '<div class="tr-cta"></div></div>' +
    '</div></section>';
}

const stopSpacing = width => width < 415 ? Math.max(99,Math.round(width/3)) : Math.max(126,Math.min(256,Math.round(width/5.3)));

// The same smooth curve drives the cartography and the little travelling guide.
// Each step is as wide as its longest label, even on the smallest phone.
export function trailPoints(count, width, height, ceiling = 90, below = 96) {
  // Three full stops on a phone, including labels for the neighbours. At the
  // end of a chapter the next landscape peeks through behind the last pin.
  const step = stopSpacing(width);
  const margin = width < 415 ? width/2-step : Math.max(68, Math.min(width * .23, step * .85));
  const total = Math.max(width, (count-1) * step + margin*2);
  const bottom = height-below;
  const top = Math.min(bottom, Math.max(ceiling, height*.28));
  const wave = [.55,.05,.58,.98,.32,.04,.72,.9,.2,.45,.97];
  const points = Array.from({length:count},(_,i)=>({
    x:total-margin-i*step,
    y:Math.round(top + (bottom-top)*wave[i%wave.length]),
  }));
  return {step, total, points};
}

const bounded = (v, lo, hi) => Math.min(hi,Math.max(lo,v));
const mounted = new WeakMap();
export function paintTrail(map, byId) {
  // The account sync rebuilds this view without changing its URL or host.
  // Keep browsing in place unless a different stop is ready to resume.
  const root = map.closest('.sc-host') || map.parentNode;
  const previous = mounted.get(root);
  if (previous?.map !== map) {
    const cursor = previous && {current:previous.current,home:previous.home};
    mounted.set(root, attach(map, byId, cursor));
  }
  mounted.get(root).layout();
}

function attach(map, byId, previous) {
  const q = s => map.querySelector(s);
  const all = s => [...map.querySelectorAll(s)];
  const area = map.dataset.field;
  const pins = all('.tr-pin'), lands = all('.tr-land');
  const view = q('.tr-window'), strip = q('.tr-strip'), path = q('.tr-path'), ship = q('.tr-ship');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const home = pins.findIndex(p => p.dataset.home === 'true');
  let current = pins.findIndex(p => p.tabIndex === 0);
  let points, total, frame, timer, drag, lastWidth, lastHeight, travelling = current;
  const state = {map, home:pins[home].dataset.stop, current:pins[current].dataset.stop};
  function visiblePins() {
    const left = view.scrollLeft, right = left + lastWidth;
    for (let i=0; i<points.length; i++) {
      const pin=pins[i], point=points[i];
      const space = Math.min(point.x-left,right-point.x);
      // A partial pin at the edge hints at the next step, but its clipped
      // label should never be a focus or tap target.
      const offscreen = space<point.radius && i!==current;
      if (offscreen!==pin.inert) pin.inert=offscreen;
      const clipped = space<point.label;
      if (clipped!==pin.hasAttribute('data-clipped')) pin.toggleAttribute('data-clipped',clipped);
    }
  }
  function position(t) {
    travelling = t;
    const a = points[Math.floor(t)], b = points[Math.ceil(t)];
    const u = t-Math.floor(t);
    const dx = u*(1.5-u*(1.5-u)), dy = u*u*(3-2*u);
    const x = a.x+(b.x-a.x)*dx, y = a.y+(b.y-a.y)*dy;
    ship.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    view.scrollLeft = x-view.clientWidth*.5;
  }
  function fly(index, animate) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    const from = travelling;
    const finish = () => {
      frame = 0;
      position(index);
      visiblePins();
      ship.classList.remove('flying');
    };
    if (!animate || reduced.matches || from===index) return finish();
    position(from);
    const start = performance.now(), duration = Math.min(880,340+Math.abs(index-from)*57);
    ship.classList.add('flying');
    const tick = now => {
      if (!map.isConnected) return;
      const t = bounded((now-start)/duration,0,1);
      if (t===1 || reduced.matches) return finish();
      position(from+(index-from)*t*t*(3-2*t));
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }
  function select(index, keyboard=false, animate=true) {
    const next = bounded(index,0,pins.length-1);
    const pin = pins[next], stop = pin.dataset;
    const changed = current!==next;
    pins[current].tabIndex = -1;
    pins[current].setAttribute('aria-pressed','false');
    current = next;
    state.current = stop.stop;
    pin.inert = false;
    pin.tabIndex = 0;
    pin.setAttribute('aria-pressed','true');
    const chapter = Number(stop.leg);
    q('.tr-chapters small').textContent='פרק ' + chapter + ' מתוך ' + lands.length;
    q('.tr-chapters strong').textContent=stop.place;
    q('.tr-steps bdi').textContent=(next+1)+' / '+pins.length;
    for (const arrow of all('[data-stop-shift]')) arrow.disabled = !pins[next+Number(arrow.dataset.stopShift)];
    for (const arrow of all('[data-leg-shift]')) arrow.disabled = !lands[chapter-1+Number(arrow.dataset.legShift)];
    const scene = byId.get(stop.stop), cue = stationMapCue(area, scene);
    q('.tr-text h2').textContent=scene.title;
    q('.tr-text small').textContent=stop.play ? stop.state || (next===home ? 'התחנה שלי' : 'תחנה פתוחה') : 'פרק נעול · ' + stop.state;
    const story=q('.tr-text p'), short=q('.tr-short');
    story.textContent=stop.play
      ? voyagePrompts[scene.id] || scene.intro
      : 'כדי לקבל חותם, נבאי בעצמך שתי תוצאות שונות באותו ניסוי פתוח.';
    // The lowest windows show the question alone, as the chapter map does.
    short.textContent=stop.play && scienceLessons[scene.id]?.question || story.textContent;
    const action = document.createElement(stop.play ? 'a' : 'button');
    action.className='voy-launch';
    if (stop.play) {
      action.href=stop.play;
      action.dataset.journeyLaunch='';
      action.dataset.stationId=stop.stop;
      action.dataset.stationName=scene.title;
      action.textContent=stop.actionLabel;
    } else {
      action.type='button';
      action.dataset.goHome='';
      action.textContent='לתחנה שלי';
    }
    q('.tr-cta').replaceChildren(action);
    q('.voy-back').href='#'+area+'/map/'+chapter+(stop.play ? '/'+stop.stop : '');
    if ((changed || previous) && location.hash.startsWith('#'+area+'/map/trail')) {
      history.replaceState(history.state,'','#'+area+'/map/trail'+(current===home?'':'/'+stop.stop));
    }
    if (changed && points) {
      const line = stop.play ? cue : {id:'physics-locked',speaker:'nitza'};
      if (line) window.AstroVoice?.setNarration({...line, guideId:trailVoices[area].id});
    }
    if (keyboard) pin.focus({preventScroll:true});
    drawRoad();
    fly(next, animate);
  }
  function moveChapter(delta, keyboard) {
    const target = Number(pins[current].dataset.leg)+delta;
    const i = pins.findIndex(p=>Number(p.dataset.leg)===target);
    if (i>=0) select(i,keyboard);
  }
  map.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const key=button.dataset;
    if (key.stop) select(pins.indexOf(button),event.detail===0);
    else if (key.stopShift) select(current+Number(key.stopShift));
    else if (key.legShift) moveChapter(Number(key.legShift));
    else if (button.matches('.tr-home,[data-go-home]')) select(home,event.detail===0);
  });
  view.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const moves = {ArrowLeft:current+1,ArrowRight:current-1,Home:0,End:pins.length-1};
    if (Object.hasOwn(moves,event.key)) select(moves[event.key],true);
    else if (event.key==='PageDown' || event.key==='PageUp') moveChapter(event.key==='PageDown'?1:-1,true);
    else return;
    event.preventDefault();
  });
  // Let the native compositor handle touch and trackpad inertia. When it rests
  // on a different stretch of road, bring the nearest visible stop into focus.
  function manual() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame=0;
    ship.classList.remove('flying');
  }
  view.addEventListener('wheel',event=>{
    if (event.ctrlKey || event.metaKey) return;
    manual();
    if (Math.abs(event.deltaX)>=Math.abs(event.deltaY)) return;
    event.preventDefault();
    view.scrollLeft-=event.deltaY*(event.deltaMode===1?18:1);
  },{passive:false});
  view.addEventListener('pointerdown',event=>{
    manual();
    if (event.pointerType==='mouse' && !event.button) drag={x:event.clientX,left:view.scrollLeft};
    else if (travelling!==current) timer=setTimeout(settle,220);
  });
  view.addEventListener('pointermove',event=>{
    if (!drag || !event.buttons) return;
    if (!drag.moved && Math.abs(drag.x-event.clientX)>5) {
      drag.moved=true;
      view.setPointerCapture(event.pointerId);
    }
    if (drag.moved) view.scrollLeft=drag.left+drag.x-event.clientX;
  });
  function settle() {
    if (!map.isConnected || frame || drag) return;
    if (pins.length < 2) return;
    const first=points[0].x, last=points.at(-1).x;
    const aim=view.scrollLeft+view.clientWidth*.5;
    const target = view.scrollLeft<=1 ? pins.length-1 : view.scrollLeft>=total-view.clientWidth-1 ? 0 :
      Math.round((first-aim)/(first-last)*(pins.length-1));
    select(target,view.contains(document.activeElement),false);
  }
  function afterDrag() {
    if (drag && (drag.moved || travelling!==current)) {
      clearTimeout(timer);
      timer=setTimeout(settle,160);
    }
    drag=null;
  }
  view.addEventListener('pointerup',afterDrag);
  view.addEventListener('pointercancel',afterDrag);
  view.addEventListener('pointerleave',()=>{ if (!drag?.moved) afterDrag(); });
  view.addEventListener('scroll',()=>{
    if (!points) return;
    visiblePins();
    if (frame || drag) return;
    clearTimeout(timer);
    const target=bounded(points[current].x-view.clientWidth*.5,0,total-view.clientWidth);
    if (Math.abs(view.scrollLeft-target)>1) timer=setTimeout(settle,160);
  },{passive:true});
  function drawRoad() {
    const w=view.clientWidth,h=view.clientHeight;
    if (!w || !h || (lastWidth===w && lastHeight===h)) return;
    lastWidth=w;
    lastHeight=h;
    const img = ship.firstElementChild;
    const head = Math.max(q('.tr-chapters').getBoundingClientRect().bottom,q('.tr-home').getBoundingClientRect().bottom)
      - view.getBoundingClientRect().top;
    strip.style.setProperty('--stop-width',Math.min(146,stopSpacing(w)-10)+'px');
    const labels = all('.tr-pin span');
    const foot = Math.max(...labels.map(el=>el.getBoundingClientRect().bottom - el.parentNode.getBoundingClientRect().top));
    const pinRadius = pins[0].offsetHeight/2;
    const ceiling = head+6+(img.offsetHeight ? img.offsetHeight + parseFloat(getComputedStyle(img).bottom) : pinRadius+9);
    const geometry=trailPoints(pins.length,w,h,ceiling,Math.ceil(foot-pinRadius)+8);
    ({points,total}=geometry);
    points.forEach((p,i)=>{p.label=labels[i].offsetWidth/2+1;p.radius=pinRadius+1;});
    strip.style.width=total+'px';
    let cursor=0;
    for (const land of lands) {
      const start = cursor;
      cursor+=Number(land.dataset.size);
      const right=start ? points[start].x+geometry.step/2 : total;
      const left=cursor<pins.length ? points[cursor].x+geometry.step/2 : 0;
      land.style.left=left+'px';
      land.style.width=right-left+'px';
    }
    let segments='';
    for (const [i,pin] of pins.entries()) {
      const b=points[i];
      pin.style.left=b.x+'px';
      pin.style.top=b.y+'px';
      if (!i) continue;
      const a=points[i-1], mid=(a.x+b.x)/2;
      const d='M'+a.x+' '+a.y+' C'+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y;
      segments+='<g data-open="'+!!pin.dataset.play+'"><path d="'+d+'"/><path d="'+d+'"/></g>';
    }
    path.innerHTML=segments;
  }
  state.layout = () => {
    if (!view.clientHeight || !view.clientWidth) return;
    if (!points) {
      const saved = previous ? pins.findIndex(p=>p.dataset.stop===previous.current) : -1;
      const target = previous && state.home!==previous.home ? home : saved>=0 ? saved : current;
      travelling = saved>=0 ? saved : Math.max(0,target-2);
      select(target);
    } else if (lastHeight!==view.clientHeight || lastWidth!==view.clientWidth) {
      drawRoad();
      fly(current,false);
    }
  };
  return state;
}
