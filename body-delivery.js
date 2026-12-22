import { boardFor, circuits, circuitCount, destinations, guide, legFor, near, nextPracticeVariant, obstruction, oxygenTurn, side, stretch } from './body-oxygen.js';
import { oxygenBriefs, oxygenEvents, soloEvents } from './body-oxygen-lines.js';
import { mergeBody, storeOxygen } from './body-progress.js';
import { courier, organIcon, wholeHeart } from './body-oxygen-art.js';

const nameFor=(board,n)=>board.names[board.tiles[n]];
const along=(board,path)=>board.tiles[board.stops[legFor(board,path)]];
const cueFor=(board,path)=>!guide(board,path)?'trapped':legFor(board,path)?
  (board.index<2?'stop':'solo')+along(board,path):'route-'+(board.index+1);
const oxygenCue=(event)=>'body-tour-oxygen-'+event;
const clamp=(n)=>Math.max(0,Math.min(circuitCount-1,n));
const pos=n=>[n%side,Math.floor(n/side)];
const xy=n=>pos(n).map(v=>v*100+50).join(',');
const tools={
  undo:'M8 5 3 10l5 5M3 10h11a5 5 0 0 1 0 10H9',
  demo:'M6 4v16l13-8Z',
  clue:'M8 17C8 13 5 13 5 9a7 7 0 1 1 14 0c0 4-3 4-3 8ZM9 21h6',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
};
const tool=(id,label)=>`<button data-bo="${id}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${tools[id]}"/></svg>${label}</button>`;
const firstStep=(board)=>[board.stops[0]];
const solo=board=>board.index>=2;
const routeNo=board=>'משלוח '+(board.index+1)+' מתוך '+circuitCount;
const progress=({
  chart:'מפת המשלוחים',practice:'בואי ננסה בלי רמז',guided:'הסיבוב הושלם!',win:'המשלוח הגיע!',finish:'כל המשלוחים הגיעו!',
  example:'איך מציירים מסלול?',wrong:'חסרה תחנה',gap:'נקודה אחת בכל פעם',trapped:'הדרך חסומה',crossed:'כאן כבר עברנו',help:'חפשי את הזהב',
});
const bad=['gap','wrong','trapped','crossed'];
const backup=(board,path)=>{
  let length=path.length;
  while(length>1&&!guide(board,path.slice(0,length)))length--;
  return path.slice(0,length);
};
function net(board){
  const tracks=[];
  for(const [n,tile] of board.tiles.entries()){
    if(tile===-2)continue;
    for(const m of [n+1,n+side]){
      if(board.tiles[m]>=-1&&near(n,m))tracks.push('M'+xy(n)+'L'+xy(m));
    }
  }
  return `<svg class="bo-lines" viewBox="0 0 500 400" aria-hidden="true">
    <path d="${tracks.join('')}" fill="none" stroke="#264e68" stroke-width="14" stroke-linecap="round"/>
    <path d="${tracks.join('')}" fill="none" stroke="#97e0d2" stroke-opacity=".66" stroke-width="3" stroke-dasharray="6 6"/>
    <g data-trace></g>
  </svg>`;
}
function stations(board){
  return board.tiles.map((station,n)=>{
    if(station===-2)return '<span class="bo-gap"></span>';
    if(station===-1)return `<button type="button" data-site="${n}" class="bo-dot"></button>`;
    return `<button type="button" class="bo-site" data-site="${n}" dir="rtl">${organIcon(station,board.organ)}<span>${nameFor(board,n)}</span></button>`;
  }).join('');
}

const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const rich='#ff867b',spent='#d195f5';
const richCell='#bf1f3f',spentCell='#6f35ab';

// A lesson has one continuous spatial control. Taps, dragging and arrow
// keys all call move(). The training playback has its own board and clock.
export function launchOxygen(el,{api,speak,chartButton,goTour}){
  const controller=new AbortController(),{signal}=controller;
  const original=mergeBody(api.load()).oxygen;
  const owner=window.AstroAccounts?.scope();
  const $=s=>el.querySelector(s);
  let snapshot=original||{cleared:0,variant:0,trail:[],help:false};
  let board,trail,mode,event,assisted=false,showClue=false,drag,timer,demoBack,sequence;
  let suspended;
  const saved=()=>mergeBody(api.load()).oxygen||snapshot;
  const cancel=()=>{clearTimeout(timer);drag=null;};
  function persist(value){
    if(signal.aborted||!owner||window.AstroAccounts.scope()!==owner)return;
    snapshot=value;
    storeOxygen(value,api.save);
  }
  function save(){
    if(mode!=='play'||snapshot.cleared!==board.index)return;
    persist({cleared:board.index,variant:board.variant,trail,help:assisted});
  }
  function toggleChart(state) {
    chartButton.textContent=state?'חזרה למשחק':'המשלוחים';
    chartButton.setAttribute('aria-pressed',String(state));
  }
  function begin(level,variant=0){
    cancel();
    snapshot=saved();
    if(!Number.isInteger(level)||level<0||level>snapshot.cleared||level>=circuitCount)return;
    suspended=null;
    toggleChart(false);
    const resume=level===snapshot.cleared;
    board=boardFor(level,resume?snapshot.variant:variant);
    trail=resume&&snapshot.trail.length?[...snapshot.trail]:firstStep(board);
    mode='play';assisted=resume&&snapshot.help;showClue=false;
    save();
    frame();
    announce(cueFor(board,trail));
  }
  function chart(){
    cancel();
    if(mode==='chart'){
      mode=suspended.mode;
      el.replaceChildren(...suspended.children);
      suspended=null;
      toggleChart(false);
      announce(event);
      $(mode==='play'?'.bo-field':'h2').focus({preventScroll:true});
      return;
    }
    // Looking at the map and coming back should not discard a local
    // replay, a highlighted hint or the last delivery's result.
    suspended={mode,children:[...el.children]};
    snapshot=saved();
    mode='chart';toggleChart(true);
    el.innerHTML=`<div class="bo-course"><h2 tabindex="-1">מפת המשלוחים</h2>
      <div class="bo-levels">${circuits.map((c,i)=>{
        const locked=i>snapshot.cleared,solved=i<snapshot.cleared;
        return `<button data-level="${i}" ${locked?'disabled':solved?'class="bo-solved"':'aria-current="step"'}><b>${i+1}</b>${organIcon(2,c.organ)}<strong>${c.title}</strong>
          <small>${locked?'אחרי משלוח '+i:solved?'✓ לשחק שוב':'להמשיך כאן'}</small></button>`;
      }).join('')}</div></div>`;
    $('h2').focus({preventScroll:true});
    speak(oxygenCue('chart'));
  }
  function frame(){
    // The first, uncluttered board has room to show both halves of the
    // *same* heart. Later boards use this space for game junctions.
    const key=board.index===0&&board.variant===0?
      `<div class="bo-key">
        ${wholeHeart}
        <strong>לב אחד, שני צדדים</strong><small>כל נקודה בלב מסמנת צד אחר</small>
      </div>`:'';
    el.innerHTML=`<div class="bo-stage">
      <div class="bo-field" dir="ltr" role="group" tabindex="0" aria-label="מפת מסלול. כדי לזוז השתמשי בחיצים או געי בנקודה סמוכה. אפשר גם לגרור את הכדורית.">
      ${net(board)}${stations(board)}${key}<div class="bo-rider">${courier}<i></i><i></i><i></i></div></div>
    </div>
    <div class="bo-note">
      <div class="bo-tag"><b>${mode==='demo'?'הדגמה':routeNo(board)}</b><span data-type></span><span class="bo-fill"></span></div>
      <h2 tabindex="-1"></h2>
      <ol class="bo-stops" aria-label="התחנות בסיבוב"></ol>
      <p role="status"></p>
      <div class="bo-actions"></div>
    </div>`;
    controls();trace(0);$('.bo-field').focus({preventScroll:true});
  }
  function controls(){
    $('.bo-actions').innerHTML=mode==='demo'?
      '<button class="bo-cta" data-bo="return">חזרה למשלוח</button><button data-bo="step">צעד נוסף</button>':
      `<div class="bo-moves">${tool('undo','צעד אחורה')}${tool('reset','מהתחלה')}</div>
       <div class="bo-moves">${tool('demo','הדגמה')}${solo(board)?tool('clue','רמז'):'<strong>געי בנקודה זוהרת</strong>'}</div>`;
  }
  function announce(code){
    event=code;
    el.toggleAttribute('data-message',bad.includes(code));
    const title=progress[code]||board.title;
    $('h2').textContent=title;
    $('p').textContent=oxygenEvents[code]||(/^solo/.test(code)?soloEvents[Number(code.at(-1))]:oxygenBriefs[board.index]);
    speak(oxygenCue(code));
  }
  // The round as a row of stops. On her own routes a stop shows up only once
  // she has found it, so the row never tells her where to go next.
  function stopsRow(leg){
    return board.stops.map((n,i)=>{
      const station=board.tiles[n],known=i<=leg||mode==='demo'||!solo(board);
      const flow=i&&i<=leg?board.tiles[board.stops[i-1]]<2?'is-rich':'is-spent':'';
      return `<li class="${flow} ${i<=leg?'is-in':''}" ${i===leg?'aria-current="step"':''}>${known?organIcon(station,board.organ):'<b aria-hidden="true">?</b>'}
        <small ${known?'':'class="bo-unseen"'}>${known?board.names[station]:'עוד לא גילית'}</small></li>`;
    }).join('');
  }
  // The finished round comes alive. Cells keep circling along the route she
  // drew, and change colour where the oxygen is delivered and collected.
  function circulate(){
    if(calm())return;
    const total=trail.length-1,seconds=total*.34,changes=[[0,board.start<2?richCell:spentCell]];
    trail.forEach((n,i)=>{if(i&&i<total&&board.tiles[n]%2===0)changes.push([i/total,board.tiles[n]?spentCell:richCell]);});
    const loop='M'+trail.map(xy).join('L');
    $('.bo-lines').insertAdjacentHTML('beforeend',Array.from({length:8},(_,i)=>{
      const clock=`dur="${seconds}s" begin="${-seconds*i/8}s" repeatCount="indefinite"`;
      return `<g class="bo-cell" fill="${changes[0][1]}"><circle r="11"/><circle r="4.5" fill="#fff" opacity=".4"/>
        <animateMotion path="${loop}" ${clock}/>
        <animate attributeName="fill" calcMode="discrete" keyTimes="${changes.map(c=>c[0].toFixed(3)).join(';')}" values="${changes.map(c=>c[1]).join(';')}" ${clock}/></g>`;
    }).join(''));
  }
  function trace(steps=1){
    const now=trail.at(-1),leg=legFor(board,trail),stage=along(board,trail);
    const [col,row]=pos(now);
    const field=$('.bo-field');
    field.classList.toggle('bo-finished',mode==='win');
    const rider=$('.bo-rider');
    rider.style.setProperty('--x',col);
    rider.style.setProperty('--y',row);
    rider.style.setProperty('--steps',steps);
    rider.classList.toggle('bo-docked',board.tiles[now]>=0);
    rider.classList.toggle('bo-low',stage>1);
    const pieces=[];
    let stop=board.start;
    for(let i=1;i<trail.length;i++){
      const fresh=i-trail.length+steps;
      pieces.push(`<path d="M${xy(trail[i-1])}L${xy(trail[i])}" stroke="${stop<2?rich:spent}"${fresh<0?'':` class="bo-new" style="--n:${fresh}"`}/>`);
      if(board.tiles[trail[i]]>=0)stop=board.tiles[trail[i]];
    }
    $('[data-trace]').innerHTML=pieces.join('');
    const way=mode==='play'&&(!solo(board)||showClue)&&guide(board,trail)||[],next=way[0];
    // On the first routes the whole way to the next stop glows softly.
    const ahead=solo(board)?[]:way.slice(1,1+way.findIndex(n=>board.tiles[n]>=0));
    for(const b of field.querySelectorAll('[data-site]')){
      const n=Number(b.dataset.site);
      const location=board.tiles[n]===-1?'נקודה':({1:'צד שמאל של הלב',3:'צד ימין של הלב'})[board.tiles[n]]||nameFor(board,n);
      const marker=n===now?'כאן הכדורית. ':n===next?'הנקודה הזוהרת. ':'';
      b.setAttribute('aria-label',marker+location+' בשורה '+(1+pos(n)[1])+', טור '+(1+pos(n)[0])+' משמאל');
      b.setAttribute('aria-disabled',String(mode!=='play'));
      b.classList.toggle('bo-here',n===now);
      b.classList.toggle('bo-visit',trail.includes(n));
      b.classList.toggle('bo-near',near(now,n)&&(!trail.includes(n)||leg===3&&n===trail[0]));
      b.classList.toggle('bo-lit',next===n);
      b.classList.toggle('bo-ahead',ahead.includes(n));
      b.classList.remove('bo-no');
      b.tabIndex=mode==='play'&&near(now,n)?0:-1;
    }
    const repeating=board.index<snapshot.cleared&&mode==='play';
    $('[data-type]').textContent=mode==='demo'?'':assisted?'אימון עם רמז':repeating?'תרגול נוסף':!solo(board)?'ביחד':'בעצמך';
    $('.bo-fill').textContent=stage<2?'הרבה חמצן':'פחות חמצן';
    $('.bo-fill').classList.toggle('bo-low',stage>1);
    $('.bo-stops').innerHTML=stopsRow(leg);
    for(const control of el.querySelectorAll('[data-bo="undo"],[data-bo="reset"]'))control.disabled=trail.length===1;
  }
  function end(steps=1){
    cancel();
    mode='win';
    // Hints on a replay cannot revoke a previously earned unlock.
    const retry=board.index===snapshot.cleared&&solo(board)&&assisted;
    const last=board.index===circuitCount-1;
    const reward=retry?'practice':!solo(board)?'guided':last?'finish':'win';
    if(board.index===snapshot.cleared) {
      persist({cleared:board.index+Number(!retry),variant:retry?(board.variant+1)%4:0,trail:[],help:false});
    }
    const tour=last?'pulse':destinations[board.organ].tour;
    const label={effort:'איך שריר מקבל אנרגיה?',elbow:'איך היד מתכופפת?',memory:'איך נוצר זיכרון?',pulse:'מה קורה לדופק בריצה?'}[tour];
    $('.bo-actions').innerHTML=`<button class="bo-cta" data-bo="continue">${retry?'לנסות במפה חדשה':last?'למפת המשלוחים':'למשלוח הבא ←'}</button>
      ${retry?'':'<button data-bo="practice">עוד תרגול במפה חדשה</button>'}
      <button data-visit="${tour}">${label}</button>`;
    trace(steps);circulate();
    announce(reward);
    $('h2').focus({preventScroll:true});
  }
  function reset(path){
    trail=path;showClue=false;
    save();trace(0);
    // Going back over plain dots stays quiet.
    const cue=cueFor(board,trail);
    if(cue!==event)announce(cue);
  }
  function refuse(n,reason){
    const spot=$('[data-site="'+n+'"]');
    if(spot){
      spot.classList.remove('bo-no');
      void spot.offsetWidth;
      spot.classList.add('bo-no');
    }
    if(event!==reason||!drag)announce(reason);
  }
  function move(n){
    if(mode!=='play'||n===trail.at(-1))return;
    let way=[n],steps=0,result;
    if(!near(trail.at(-1),n)){
      way=stretch(board,trail,n);
      const reason=way.length?obstruction(board,[...trail,...way.slice(0,-1)],n):'gap';
      if(reason)return refuse(n,reason);
    }
    for(const site of way){
      result=oxygenTurn(board,trail,site);
      if(result.event==='undo')return reset(result.trail);
      if(trail===result.trail)return refuse(n,result.event);
      trail=result.trail;steps++;
      if(result.event==='trapped')break;
    }
    if(result.event==='finish')return end(steps);
    // A hint leads as far as the next stop.
    if(result.event)showClue=false;
    save();trace(steps);
    if(result.event)announce(solo(board)?result.event.replace('stop','solo'):result.event);
    else if(bad.includes(event))announce(showClue?'help':cueFor(board,trail));
  }
  function clue(){
    trail=backup(board,trail);
    assisted=true;showClue=true;save();trace(0);announce('help');
  }
  function demo(){
    cancel();
    demoBack={board,trail,showClue};
    mode='demo';board=boardFor(0);trail=firstStep(board);
    sequence=guide(board,trail);
    frame();announce('example');
    if(!calm())timer=setTimeout(()=>advanceDemo(true),1200);
  }
  function advanceDemo(auto=false){
    if(signal.aborted||mode!=='demo')return;
    clearTimeout(timer);
    if(!sequence.length){trail=firstStep(board);sequence=guide(board,trail);}
    else trail.push(sequence.shift());
    trace();
    $('[data-bo=step]').textContent=sequence.length?'צעד נוסף':'הדגמה חוזרת';
    if(auto&&sequence.length)timer=setTimeout(()=>advanceDemo(true),board.tiles[trail.at(-1)]>=0?1150:450);
  }
  function action(e){
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.visit)return goTour(d.visit);
    if(d.level!==undefined)return mode==='chart'&&begin(Number(d.level));
    if(d.site!==undefined){if(e.detail===0||!suppressClick)move(Number(d.site));return;}
    switch(d.bo){
      case 'practice':return begin(board.index,nextPracticeVariant(board));
      case 'continue': return event==='practice'?begin(board.index):board.index===circuitCount-1?chart():begin(board.index+1);
      case 'reset':return reset(firstStep(board));
      case 'undo':return reset(trail.slice(0,-1));
      case 'clue':return clue();
      case 'demo':return demo();
      case 'step':return advanceDemo();
      case 'return':
        cancel();mode='play';({board,trail,showClue}=demoBack);
        frame();return announce(cueFor(board,trail));
    }
  }
  el.addEventListener('click',action,{signal});
  el.addEventListener('keydown',e=>{
    if(mode!=='play'||!e.target.closest('.bo-field'))return;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-side,ArrowDown:side}[e.key];
    if(!delta)return;
    e.preventDefault();
    // At the edge the next number is a spot on the other side of the board.
    const now=trail.at(-1),next=now+delta;
    if(!e.repeat&&near(now,next)&&board.tiles[next]>=-1)move(next);
  },{signal});
  let suppressClick=false;
  el.addEventListener('pointerdown',e=>{
    suppressClick=false;
    if(mode!=='play'||e.button!==0||!e.isPrimary||!e.target.closest('.bo-here'))return;
    const field=$('.bo-field');
    field.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,bounds:field.getBoundingClientRect(),last:trail.at(-1)};
  },{signal});
  el.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id||mode!=='play')return;
    const b=drag.bounds,x=(e.clientX-b.x)*side/b.width,y=(e.clientY-b.y)*4/b.height;
    if(x<0||x>=side||y<0||y>=4||Math.abs(x%1-.5)>.42||Math.abs(y%1-.5)>.42)return;
    const n=Math.floor(y)*side+Math.floor(x);
    if(drag.last!==n){drag.last=n;suppressClick=true;if(near(trail.at(-1),n))move(n);}
  },{signal});
  el.addEventListener('lostpointercapture',()=>{drag=null;},{signal});
  begin(clamp(snapshot.cleared));
  return {chart,back(){if(mode==='chart'){chart();return true;}if(mode==='demo'){action({target:$('[data-bo="return"]')});return true;}return false;},
    dispose(){cancel();controller.abort();toggleChart(false);el.innerHTML='';el.removeAttribute('data-message');}};
}
