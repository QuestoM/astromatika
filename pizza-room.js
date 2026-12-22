import { stageState, updateStage, report } from './workshop-progress.js';
import { flavours, pizzaOrder, recipeLine, pizzaCheck, pizzaHelp, pizzaFeedback, pizzaCoach, pizzaLines, pizzaEnd } from './pizza-orders.js';

import { practiceOrder } from './market-model.js';

const colours=['#e3a02f','#564172','#cd432d','#85512c'];
const garnish=[
  '',
  '<circle r="9" cy="2" stroke="#90431e" opacity=".55" stroke-width="8" fill="none"/><circle r="9" fill="none" stroke="#2c1e39" stroke-width="8"/><path d="M-9 3Q-11 -7 -3 -9" fill="none" stroke="#88748b" stroke-width="2.4" stroke-linecap="round"/>',
  '<circle r="14" cy="1.5" fill="#8b2017"/><circle r="13" fill="#df4028" stroke="#a82720"/><path d="M0 -11V0L-10 5M0 0L10 5" stroke="#ff8b47" stroke-width="3" fill="none"/><g fill="#ffe897"><ellipse cx="6" cy="-5" rx="2.5" ry="1.1"/><ellipse cx="-6" cy="-4" rx="1" ry="2.4"/><ellipse cx="0" cy="8" rx="2.3" ry="1.1"/></g>',
  '<path d="M-5 4Q-18 8 -15 -2A16 14 0 0 1 15 -2Q18 7 5 4L7 12Q0 17 -7 12Z" fill="#ffe7c2" stroke="#8a4629" stroke-width="2"/><path d="M-14 1Q0 -6 14 1L6 4H-6Z" fill="#92552f"/><path d="M-10 -4Q-9 -9 -3 -10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
];
export const dishIcon=i=>`<svg viewBox="-18 -18 36 36" aria-hidden="true">${i===3?
  '<circle r="16" fill="#ffcd60" stroke="#bf5721" stroke-width="3"/><path d="M0 -16V16M-16 0H16" stroke="#ba5721"/><circle r="4" cx="7" cy="-7" fill="#cf3328"/><circle r="4" cx="-6" cy="6" fill="#cf3328"/>':
  garnish[i+1]}</svg>`;
const artwork=()=>`<defs>
  <radialGradient id="pz-bake" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="125"><stop stop-color="#fff3a3"/><stop offset=".74" stop-color="#ffd059"/><stop offset=".96" stop-color="#ffb941"/><stop offset="1" stop-color="#d77824"/></radialGradient>
  <linearGradient id="pz-pan" x2=".26" y2="1"><stop stop-color="#f6dfb9"/><stop offset=".45" stop-color="#edac64"/><stop offset="1" stop-color="#ae592e"/></linearGradient>
  <radialGradient id="pz-rim" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="149"><stop offset=".8" stop-color="#a73010"/><stop offset=".86" stop-color="#db6e29"/><stop offset=".92" stop-color="#ffcc73"/><stop offset=".985" stop-color="#c85b22"/><stop offset="1" stop-color="#7d2b15"/></radialGradient>
  ${garnish.map((shape,id)=>`<g id="pz-food-${id}">${shape}</g>`).join('')}
</defs>`;
const point=(r,a)=>[Math.sin(a)*r,-Math.cos(a)*r].map(x=>x.toFixed(3)).join(' ');
const cut=(r,a,b)=>'M0 0L'+point(r,a)+'A'+r+' '+r+' 0 0 1 '+point(r,b)+'Z';
function wheel(o,draft,lit,finished){
  const slice=2*Math.PI/o.slices;
  const sectors=draft.map((food,i)=>{
    const a=slice*i, center=a+slice/2;
    const herbs=Array.from({length:5},(_,j)=>{
      const x=point(25+(i*27+j*37)%98,a+(.17+.67*((j*7+i*5)%11)/10)*slice);
      return `<path d="M${x}q-4 -7 7 -4q8 4 0 8q-6 1 -7 -4" fill="${j%3?'#cb601e':'#fffde3'}" opacity=".42"/>`;
    }).join('');
    const fillings=food ? [[104,-.13],[61,.045],[103,.15]].map(([r,f],j)=>{
      const k=point(r,center+f*Math.min(1.55,slice));
      return `<use href="#pz-food-${food}" transform="translate(${k}) rotate(${i*37+47*j-40}) scale(${j===1?.95:1})"/>`;
    }).join(''):'';
    return `<g data-wedge="${i}" class="pz-piece" role="button" aria-label="פרוסה ${i+1} · ${flavours[food]}" aria-disabled="${finished}" tabindex="${finished?-1:0}" ${i===lit?'data-lit':''}>
      <path d="${cut(149,a,a+slice)}" fill="url(#pz-rim)"/>
      <path d="${cut(129,a,a+slice)}" fill="#c1411e"/>
      <path d="${cut(125,a,a+slice)}" fill="url(#pz-bake)"/>
      ${herbs}<g class="pz-garnish">${fillings}</g>
      <path class="pz-edge" d="${cut(149,a,a+slice)}" stroke="#743808" stroke-width="1.7" stroke-linejoin="round" fill="transparent"/>
    </g>`;
  }).join('');
  return `<svg viewBox="-170 -170 340 340" class="pz-wheel" role="group" aria-label="פיצה חתוכה ל־${o.slices} פרוסות שוות">
    ${artwork()}<circle cy="5" r="165" fill="#54291c"/><circle r="165" fill="url(#pz-pan)" stroke="#d28a51" stroke-width="2"/>
    <circle r="155" fill="#783417" stroke="#ffcc78" stroke-width="2"/>
    ${sectors}</svg>`;
}
const ratio=({a,b})=>`<bdi class="pz-fraction" dir="ltr"><span>${a}</span><span>${b}</span></bdi>`;
const family=['קפלר','פיפ','ניצה','לירה','רוני','לומה'];
const crew=['kepler','pip','nitza','lyra','roni','luma'];
const goodbye=[
  'קפלר הסתיר פרוסה מתחת לכובע. עכשיו הכובע מטפטף גבינה.',
  'פיפ ביקש קופסה לשאריות. ואז נזכר שהוא אכל גם אותן.',
  'ניצה מדדה את אורך חוט הגבינה. שיא חדש!',
  'לירה הציצה בטלסקופ. ״רגע, זה הירח או הפיצה שלי?״',
  'רוני שכחה לכבות את המיקרופון. כל התחנה שמעה קראנץ׳.',
  'לומה פתחה את הקופסה. ״מישהו ראה את הגלגל של האופניים שלי?״',
];
const act=(id,text,primary=false)=>`<button type="button" data-pz="${id}" class="${primary?'mk-go':'pz-lite'}">${text}</button>`;
const amounts=(o,t)=>{
  const {part,special,food}=t;
  const value=special==='rest'?'השאר':special==='double'?'פי 2':ratio(part);
  const word=!special&&part.label?part.label:special==='without'?'בלי':special==='double'?'מ'+flavours[o.toppings[0].food]:'';
  return `<span class="pz-need">${value}${word?' <small>'+word+'</small>':''}</span><span>${flavours[food]}</span>`;
};
const buttonName=(o,t)=>recipeLine(t,o.toppings[0].food);
function example(o){
  return o.toppings.flatMap(t=>Array(t.count).fill(t.food)).concat(Array(o.slices).fill(0)).slice(0,o.slices);
}
function worked(o){
  const first=o.toppings[0], actual=o.toppings.length>1 && o.toppings[1].special==='double'?o.toppings[1]:first;
  if(actual.special==='double')return 'לכל פרוסה עם '+flavours[first.food]+' יש שתיים עם '+flavours[actual.food]+'.';
  if(actual.special==='without')return o.slices-actual.count+' בלי תוספת, '+actual.count+' עם '+flavours[actual.food]+'.';
  const how=first.part.label||first.part.a+' מתוך '+first.part.b;
  return first.count+' מתוך '+o.slices+' עם '+flavours[first.food]+'. זה '+how+' מהפיצה.';
}
// Said when an empty pizza is sent. It names what is on the pizza and nothing else.
const emptyPizza='הפיצה עדיין ריקה. געי בפרוסה כדי להוסיף תוספת.';
export function mountPizzeria(frame,api,n,back){
  const ctrl=new AbortController(),opts={signal:ctrl.signal};
  let state=stageState(api.load(),n),demo=!api.load()?.slots?.[n],chosen,updating=false,error,bare=false;
  // As at the fruit stall, a mistake explains itself first. The next slice
  // is only pointed out in the shared first order or after asking for a hint.
  let helping=state.assisted;
  const nextStage=n===pizzaEnd?'#market/pizza':'#market/'+(n+1);
  const nextLabel=n===pizzaEnd?'לכל השולחנות':'לשולחן הבא';
  const update=(op,value)=>{
    if(state.practice || op==='practice'){
      state=practiceOrder(state,op,value);
      return;
    }
    updating=true;
    try{state=updateStage(api,n,op,state.seed,value)}finally{updating=false}
  };
  if(!demo)update('enter');
  let o,draft;
  function draw(auto=false,focus,added=-1){
    o=pizzaOrder(n,demo?0:state.seed);
    const frozen=demo||state.solved;
    draft=demo?example(o):Array.from({length:o.slices},(_,i)=>o.toppings.some(t=>t.food===state.draft[i])?state.draft[i]:0);
    chosen ||= o.toppings[0].food;
    const {ok,entries}=pizzaCheck(o,draft);
    const coached=state.assisted&&helping&&!frozen&&!error;
    const guide=coached?pizzaCoach(o,draft):null;
    if(guide)chosen=guide.entry.food;
    const customer=(n+state.seed)%crew.length;
    const complete=state.solved && state.done;
    const all=complete&&report(api.load(),'market').done===pizzaEnd;
    const ready=ok&&coached;
    const won=complete?(state.awarded?(all?'finish':'star'):'replay'):state.assisted?'practice':'first';
    const intro=o.kind==='שארית'?'left':o.toppings[1]?.special==='double'?'twice':o.toppings.length===3?'three':o.toppings.length===2?'both':'part';
    const cue=demo?'demo':state.solved?won:error?error.now<error.count?'more':'less':ready?'check':guide?(state.seed===1?'guide':'hint'):intro;
    const response=demo||state.solved?worked(o):error?pizzaFeedback(o,error):bare?emptyPizza:ready?'מוכן! עכשיו שלחי לשולחן.':
      guide?guide.remove?'געי בפרוסה המסומנת כדי להוריד את התוספת.':'געי בפרוסה המסומנת. '+pizzaHelp(o,guide.entry):intro==='part'?'געי בפרוסה כדי להוסיף או להסיר.':intro==='left'?'השאירי את החלק המבוקש ריק.':'בחרי תוספת ואז געי בפרוסות.';
    const buttons=demo?act('start','תורי להכין',true):state.solved?complete?
      '<a class="mk-go" href="'+nextStage+'">'+nextLabel+' ←</a>'+act('practice','עוד תרגול')
      :act('next',state.assisted?'עכשיו בעצמי':'להזמנה הבאה ←',true):
      act('serve','לשלוח לשולחן',true)+(guide||ready?act('reset','לנקות'):act('hint','רמז'));
    const progress=state.practice?(complete?'✓ תרגול '+state.practice:
      '<a class="mk-advance" href="'+nextStage+'">'+nextLabel+' ←</a>'):demo?'דוגמה':complete?'★ הצלחת':state.solved?state.assisted?'תרגול':'אחת משתיים':state.seed===1?'ננסה יחד':state.assisted?'עם עזרה':state.hits?'שנייה לכוכב':'בעצמי';
    frame.innerHTML=`<header>${back('#market/pizza','לשלבים')}<h1>${n} · ${o.title}</h1><strong class="mk-stars">${progress}</strong></header>
    <section class="pz" data-status="${demo?'demo':state.solved?'sent':'baking'}">
      <div class="pz-board">${wheel(o,draft,guide?.index,frozen)}</div>
      <div class="pz-ticket">
       <div class="pz-person"><img alt="" src="./assets/crew-${crew[customer]}.webp">
         <h2>${state.solved?'בתיאבון, '+family[customer]+'!':state.practice?'תרגול '+state.practice+' · '+family[customer]:'ההזמנה של '+family[customer]}</h2>
         <span>${o.slices} פרוסות</span>
       </div>
       <div class="pz-flavours" role="group" aria-label="התוספות בהזמנה">
        ${entries.map(t=>`<button data-food="${t.food}" style="--food:${colours[t.food]}" aria-pressed="${!frozen&&chosen===t.food}" aria-label="${buttonName(o,t)}. כרגע ${t.now} מתוך ${o.slices}" ${frozen?'disabled':''}>
          <svg viewBox="-16 -16 32 32" aria-hidden="true">${garnish[t.food]}</svg>
          ${amounts(o,t)}
          <small class="pz-count">יש <bdi dir="ltr">${t.now} / ${o.slices}</bdi></small></button>`).join('')}
       </div>
       <div class="pz-answer" role="status" data-error="${!!error}">${response}</div>
       ${state.solved?'<p class="pz-after">'+goodbye[customer]+'</p>':''}
       <div class="pz-act">${buttons}</div>
      </div>
    </section>`;
    if(added>=0) frame.querySelector('[data-wedge="'+added+'"] .pz-garnish').classList.add('pz-drop');
    if(focus)frame.querySelector(focus)?.focus({preventScroll:true});
    const id='pizza-'+cue;
    const after=[!frozen&&!error?o.toppings.map(t=>buttonName(o,t)).join('. '):'',response,state.solved?goodbye[customer]:''].filter(Boolean).join('. ');
    api.setNarration({speaker:'luma',id:id+'-'+n+'-'+state.seed,guideId:id,recordingId:id,text:pizzaLines[cue],auto,spokenAfter:after});
  }
  function choose(e){
    const button=e.target.closest('[data-wedge],[data-food],[data-pz]');
    if(!button||button.disabled)return;
    const {food,wedge,pz}=button.dataset;
    const keyboard=e.type==='keydown'||!e.detail;
    let focus,auto=false;
    bare=false;
    if(pz){
      auto=true;
      error=undefined;
      if(pz==='start'){demo=false;update('enter');chosen=undefined}
      if(pz==='practice'){update('practice');chosen=undefined}
      if(pz==='next'){update('next',pizzaOrder(n,state.seed+1).proof);chosen=undefined}
      if(pz==='reset')update('edit',[]);
      if(pz!=='reset')helping=pz==='hint'||state.seed===1;
      if(pz==='hint')update('hint');
      if(pz==='serve'){
        // Sending a bare pizza is a slip of the finger, not an answer. Nothing
        // is judged, and nothing about the order is explained either: advice
        // on how to read the fraction belongs to a real attempt or to a hint,
        // and both of those turn the order into practice.
        bare=!draft.some(Boolean);
        if(!bare){
          const {ok,gap}=pizzaCheck(o,draft);
          if(!ok)error=gap;
          update(ok?'correct':'wrong',o.proof);
        }
      }
      focus=state.solved?'.pz-act .mk-go':'[data-wedge]';
    }else if(!state.solved&&!demo){
      api.stopNarration();
      error=undefined;
      if(food){chosen=Number(food);focus='[data-food="'+food+'"]'}
      if(wedge!==undefined){
        const next=draft.slice();
        next[wedge]=next[wedge]===chosen?0:chosen;
        update('edit',next);
        focus='[data-wedge="'+wedge+'"]';
      }
    }else return;
    draw(auto,keyboard&&focus,Number(wedge));
  }
  frame.addEventListener('click',choose,opts);
  frame.addEventListener('keydown',e=>{
    if(!e.target.closest('[data-wedge]')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key===' '||e.key==='Enter'){e.preventDefault();choose(e)}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const j=(Number(e.target.dataset.wedge)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+o.slices)%o.slices;
      frame.querySelector('[data-wedge="'+j+'"]').focus();
    }
  },opts);
  function dispose(){ctrl.abort()}
  dispose.refreshProgress=()=>{
    if(updating||ctrl.signal.aborted||state.practice)return;
    const current=stageState(api.load(),n);
    if(current.seed===state.seed&&current.hits===state.hits&&current.assisted===state.assisted&&current.solved===state.solved&&current.draft.join()===state.draft.join())return;
    state=current;demo=false;helping=state.assisted;bare=false;error=chosen=undefined;draw();
  };
  draw(true);
  return dispose;
}
