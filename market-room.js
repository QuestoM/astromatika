import { pizzaAisles, pizzaEnd, pizzaFirst, pizzaLines, recipes } from './pizza-orders.js';
import { mountPizzeria, dishIcon } from './pizza-room.js';
import {stageState, updateStage, report} from './workshop-progress.js';
import {orderFor, checkBasket, orderSlip, receipt, nextMove, marketStages, capacity, practiceOrder} from './market-model.js';
import {marketArt, illustration} from './market-art.js';
import {marketVoiceLines} from './market-prompts.js';
import {icon} from './icons.js';

const aisleNames=['הזמנות לסל','קנייה חכמה','עודף ללקוחות','אתגר התקציב'];
const glyphs=[['apple',1],['orange',5],['coin',0,5],['pear',1]];
const symbol = i => illustration({art:glyphs[i][0],count:glyphs[i][1],price:glyphs[i][2]});
const go = n => '#market/'+n;
const price = amount => `<bdi dir="rtl">${amount} ₪</bdi>`;
const money = s => s.replace(/(\d+) ₪/g, (_,n)=>price(n));
const spoken = s => s.replaceAll('₪','שקלים').replace(/\b1 שקלים/g,'שקל אחד');
const voice = Object.fromEntries(marketVoiceLines.map(v=>[v.id,v]));
const back = (href,label) => `<a class="mk-back" href="${href}" aria-label="${label}">${icon('right')}<span>${label}</span></a>`;
const button = (key,label,style='') => `<button type="button" class="${style}" data-mk="${key}">${label}</button>`;
const line = (id, count, text='') => {
  const clip=voice['market-'+id];
  return {...clip, recordingId:clip.id, guideId:clip.id, id:clip.id+'-'+count, auto:true, spokenAfter:spoken(text)};
};
const example = (o, info, result) => {
  if (o.change) return 'מוסיפות '+o.due+' ₪ למחיר הקנייה כדי להגיע ל־'+o.paid+' ₪.';
  if (o.rebate) return result.text;
  if (o.reserve) return 'אחרי ששמרנו '+o.reserve+' ₪, נשארו לקנייה '+o.budget+' ₪.';
  if (o.extra) return result.text;
  if (o.maximise) return 'החבילות נותנות יחד '+info.pieces+' פירות ואפשר לשלם עליהן.';
  if (o.exact) return 'סופרות '+info.pieces+' פירות ומחברות את המחירים.';
  return 'שתי חבילות קטנות זולות יותר מקניית ארבעה בודדים.';
};

function mapHTML(raw,pizza) {
  const {done,last,stars}=report(raw,'market');
  const start=pizza?pizzaFirst:1;
  const list=pizza?recipes.map(([title])=>title):marketStages;
  const open=list.map((_,i)=>start+i);
  const current=open.includes(last)?last:open.find(n=>!stars.includes(n)) || start;
  const rows=(pizza?pizzaAisles:aisleNames).map((name,i)=>{
    const links = list.slice(i*3,i*3+3).map((title,j)=>{
      const n=i*3+j+start, hits=stageState(raw,n).hits;
      const mark=hits===2?'★':hits===1?'◐':'';
      return `<a class="mk-step" href="${go(n)}" aria-label="שלב ${n}, ${title}. ${hits} מתוך שתי הזמנות עצמאיות"
        ${n===current?'aria-current="step"':''} data-stars="${hits}"><b>${n}</b><span>${title}</span><i aria-hidden="true">${mark}</i></a>`;
    }).join('');
    return `<section aria-label="${name}"><h2>${pizza?dishIcon(i):symbol(i)}${name}</h2><div>${links}</div></section>`;
  }).join('');
  return `<header>${back('#home/classroom/market','למשחקים')}<h1>שוק השכונה</h1><strong class="mk-stars" aria-label="${done} מתוך ${pizzaEnd} כוכבים">★ <bdi dir="ltr">${done} / ${pizzaEnd}</bdi></strong></header>
    <div class="mk-map${pizza?' mk-moon':''}">
      <nav class="mk-stores" aria-label="דוכנים">
        <a href="#market" ${!pizza?'aria-current="page"':''}>דוכן הפירות <small dir="ltr">1–12</small></a>
        <a href="#market/pizza" ${pizza?'aria-current="page"':''}>פיצריית הירח <small dir="ltr">13–24</small></a>
      </nav>
      <div class="mk-welcome">
        <div class="mk-sign"><img src="${AstroCrew.portrait('classroom')}" alt="לומה">
          <div><b>${current===last?'נמשיך מההזמנה שלך?':done===pizzaEnd?'כל הכוכבים אצלך!':pizza?'מי תכין את הפיצה?':'מי תנהל את הדוכן?'}</b>
          <p>שתי הזמנות שונות שתפתרי לבד בשלב יזכו אותך בכוכב.</p></div>
        </div>
        <a class="mk-go" href="${go(current)}">${last===current?'להמשיך':'לשחק'} בשלב ${current} ${icon('left')}</a>
      </div>
      <div class="mk-ledger">${rows}</div>
    </div>`;
}

function offerHTML(o,item,id) {
  const label=money(item.label);
  const info = item.art==='coin' ? label : `${item.label}${price(item.price)}`;
  return `<button type="button" class="mk-offer" data-add="${id}" aria-keyshortcuts="${id+1}"
    aria-label="להוסיף ${spoken(item.label)}${o.change?'':' במחיר '+spoken(item.price+' ₪')}">
    <i aria-hidden="true">${id+1}</i>${illustration(item)}
    <span>${info}</span></button>`;
}

function trayHTML(order,draft,readOnly) {
  const items = order.offers.map((offer,id)=>{
    const n=draft.filter(value=>value===id).length;
    if(!n)return '';
    const description = spoken(offer.label)+', '+n+(order.change?' במגש':' בסל');
    return `<button type="button" data-take="${id}" ${readOnly?'disabled':''}
      aria-label="${readOnly ? description : description+'. לחצי כדי להחזיר אחד'}">
      ${illustration(offer)}<b dir="ltr">×${n}</b>${readOnly?'':'<i aria-hidden="true">−</i>'}</button>`;
  }).join('');
  return items || `<span>${order.change?'לחצי על מטבע למעלה':'לחצי על פריט למעלה'}</span>`;
}

// What was asked next to what is in the basket. The basket column stays open
// until the girl asks for a check, because adding it up is the exercise.
function slipHTML(order,draft,counted,judged) {
  const cell = (row) => row.have===undefined ? '' : counted ? money(row.have) : '?';
  const rows = orderSlip(order,draft).map(row=>{
    const verdict = judged && row.ok!==undefined;
    return `<tr${verdict?` data-ok="${row.ok}"`:''}><th scope="row">${row.name}</th><td>${money(row.want)}</td><td>${cell(row)}${
      verdict?`<i aria-hidden="true">${row.ok?'✓':'↻'}</i><span class="mk-sr">${row.ok?', מתאים':', עוד לא מתאים'}</span>`:''}</td></tr>`;
  }).join('');
  return `<thead><tr><td></td><th scope="col">בהזמנה</th><th scope="col">${order.change?'במגש':'בסל'}</th></tr></thead><tbody>${rows}</tbody>`;
}

export function mountMarket(panel, api) {
  const ctrl = new AbortController(), {signal}=ctrl;
  const $ = s=>panel.querySelector(s);
  const n=Number(api.path[0]);
  const pizza=api.path[0]==='pizza';
  const isMap=!Number.isInteger(n) || n<1 || n>marketStages.length;
  panel.classList.add('mk');
  panel.innerHTML=marketArt+'<div class="mk-frame"></div>';
  const frame=$('.mk-frame');
  if(Number.isInteger(n)&&n>=pizzaFirst&&n<=pizzaEnd) return mountPizzeria(frame,api,n,back);
  let state= isMap ? null : stageState(api.load(),n);
  let demo=!isMap && !api.load()?.slots?.[n];
  let order, draft, message='', checked=false, updating=false;
  // Lighting the next move is a choice. After a mistake she first gets the
  // reason and room to repair the basket alone; the hint button stays there.
  let helping=!isMap && state.assisted;
  const nextStage=n===12?'#market/pizza':go(n+1);
  const nextLabel=n===12?'לפיצרייה':'לשלב הבא';
  function update(action,value) {
    if(state.practice || action==='practice') {
      state=practiceOrder(state,action,value);
      return;
    }
    updating=true;
    try { state=updateStage(api,n,action,state.seed,value); }
    finally { updating=false; }
  }
  function showMap() {
    const focused=document.activeElement?.getAttribute('href');
    frame.innerHTML=mapHTML(api.load(),pizza);
    if (focused) [...frame.querySelectorAll('a')].find(a=>a.getAttribute('href')===focused)?.focus({preventScroll:true});
    api.setNarration(pizza?{speaker:'luma',id:'pizza-map',recordingId:'pizza-map',guideId:'pizza-map',text:pizzaLines.map,auto:true}:line('welcome','map'));
  }
  function showRound(keyboard=false) {
    order=orderFor(n,demo ? 0 : state.seed);
    message='';
    checked=false;
    frame.innerHTML=`<header>${back('#market','לשלבים')}<h1>${n} · ${marketStages[n-1]}</h1>
      <strong class="mk-stars" aria-label="הזמנות עצמאיות"></strong></header>
      <div class="mk-game">
        <div class="mk-order"><b class="mk-phase"></b><h2>${money(order.ask)}</h2>
        ${order.rule?'<p>'+money(order.rule)+'</p>':''}</div>
        <div class="mk-stall">
          <div class="mk-offers" role="group" aria-label="${order.change?'המטבעות בקופה':'הדוכן'}">
          ${order.offers.map((item,i)=>offerHTML(order,item,i)).join('')}</div>
          <div class="mk-basket"><div class="mk-totals" role="status"></div>
          <div class="mk-items" role="group" aria-label="${order.change?'מגש העודף':'הסל שלי'}"></div></div>
        </div>
        <aside><div class="mk-note" role="status"></div><table class="mk-slip" aria-label="ההזמנה לעומת ${order.change?'המגש':'הסל'}"></table><div class="mk-actions"></div></aside>
      </div>`;
    paint(true);
    if(keyboard) (demo || state.solved ? $('.mk-go') : $('[data-add]'))?.focus({preventScroll:true});
  }

  function paint(speak, keyboardFocus) {
    draft = demo ? order.answers[0] : state.draft.filter(id=>order.offers[id]);
    const shown=demo || state.solved;
    const info=receipt(order,draft);
    const result=checkBasket(order,draft);
    const assisted=!shown && state.assisted;
    const guided=assisted && helping && !message;
    const help=guided && nextMove(order,draft);
    const phase = demo ? 'דוגמה פתורה' : checked ? 'כמעט! מה צריך לשנות?' : message ? (order.change?'המגש מלא':'הסל מלא') : state.practice ?
      (state.solved?'התרגול הצליח!':guided?'תרגול עם עזרה':'תרגול נוסף · '+state.practice) : state.solved ? (state.awarded?'כוכב חדש!':state.assisted?'הצלחת בתרגול!':'פתרת בעצמך!') :
      guided?'מנסות יחד':assisted?'תורך לנסות':state.done?'עוד הזמנה':'הזמנה עצמאית';
    const status=demo ? 'demo':state.solved?'win':message?'retry':guided?'guided':'play';
    const mark=$('.mk-stars');
    mark.innerHTML=state.done?'★':'☆ <bdi dir="ltr">'+state.hits+' / 2</bdi>';
    mark.setAttribute('aria-label',state.done?'כוכב בשלב הזה':state.hits+' מתוך שתי הזמנות עצמאיות לכוכב');
    if(state.practice && !state.solved) {
      mark.removeAttribute('aria-label');
      mark.innerHTML='<a class="mk-advance" href="'+nextStage+'">'+nextLabel+' ←</a>';
    }
    $('.mk-game').dataset.state=status;
    $('.mk-phase').textContent=phase;
    $('.mk-items').innerHTML=trayHTML(order,draft,shown);
    for(const b of panel.querySelectorAll('[data-add]')) b.disabled=shown || draft.length===capacity;
    const hint=help.check ? '[data-mk=check]' : Number.isInteger(help.add) ? '[data-add="'+help.add+'"]' :
      Number.isInteger(help.remove) ? '[data-take="'+draft[help.remove]+'"]' : '';
    for(const b of panel.querySelectorAll('[data-lit]')) b.removeAttribute('data-lit');
    const showTotals=shown || assisted;
    const display=order.change?'במגש':'בסל';
    const amount=order.change?'':info.pieces===1?'פרי אחד':info.pieces+' פירות';
    const total=showTotals ? price(info.cost) : '';
    $('.mk-totals').innerHTML=`<b>${display}</b>${showTotals?'<strong>'+amount+'</strong>'+total:'<small>להסרה לחצי על פריט כאן</small>'}`;
    const text=demo ? example(order,info,result) : state.solved ? result.text : message ||
      (guided ? help.text : order.change ? 'הניחי מטבעות במגש ובדקי את העודף.' : 'בחרי מהדוכן. אפשר להוסיף אותו פריט שוב.');
    const note=$('.mk-note');
    note.innerHTML = `<p>${money(text)}</p>${shown && result.equation?'<bdi dir="ltr">'+result.equation+' ₪</bdi>':''}`;
    $('.mk-slip').innerHTML=slipHTML(order,draft,showTotals,shown || checked);
    let controls;
    if (demo) controls=button('start',state.draft.length || state.seed>1?'חזרה להזמנה':'ננסה יחד '+icon('left'),'mk-go');
    else if (state.solved) {
      controls=state.done ? `<a class="mk-go" href="${nextStage}">${nextLabel} ${icon('left')}</a>`+button('practice','עוד תרגול') :
        button('next',state.assisted?'עכשיו לבד '+icon('left'):'עוד אחת לכוכב '+icon('left'),'mk-go');
    } else {
      controls=button('check','בדיקה','mk-go')+button('sample','דוגמה');
      if (!guided) controls+=button('hint','רמז');
    }
    $('.mk-actions').innerHTML=controls;
    if(!shown) $('[data-mk=check]').disabled=!draft.length;
    if(hint) $(hint)?.setAttribute('data-lit','');
    if(keyboardFocus) ($(keyboardFocus) || $('.mk-go'))?.focus({preventScroll:true});
    const kind=order.change?'coins':order.maximise?'max':order.exact?'order':'value';
    const cue=demo?'sample':state.solved ? state.awarded?'star':state.done||state.assisted?'practice':'first':
      message?'again':guided?(state.seed===1?'guide':'tip'):kind;
    const shelf=order.offers.map(x=>order.change?x.label:x.label+' במחיר '+x.price+' ₪').join('. ');
    const contents=order.offers.map((x,i)=>{
      const times=draft.filter(id=>id===i).length;
      return times ? x.label+' כפול '+times : '';
    }).filter(Boolean).join('. ');
    const after=message || (!demo && state.solved ? text : [order.ask,order.rule,shelf+'.',contents && display+' '+contents+'.',text].filter(Boolean).join(' '));
    // Changing one item interrupts stale narration. Replay now describes
    // the current basket without reading the entire order after every tap.
    api.setNarration({...line(cue,n+'-'+state.seed,after),auto:speak});
  }
  function edit(id, adding, keyboard) {
    if(demo || state.solved || !order.offers[id]) return;
    const value=[...draft];
    if(adding) {
      if(value.length>=capacity)return;
      value.push(id);
    } else if (value.includes(id)) value.splice(value.lastIndexOf(id),1);
    else return;
    api.stopNarration();
    update('edit',value);
    checked=false;
    message=value.length===capacity && !checkBasket(order,value).ok?'אין עוד מקום. הוציאי פריט או בדקי את ההזמנה.':'';
    const target=adding || !value.includes(id)?'[data-add="'+id+'"]':'[data-take="'+id+'"]';
    paint(false,keyboard && (value.length===capacity ? '[data-mk=check]' : target));
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const from=$('[data-add="'+id+'"] .mk-art');
    const to=$('[data-take="'+id+'"] .mk-art');
    if(adding && to?.animate) {
      const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
      const dx=a.x+a.width/2-b.x-b.width/2, dy=a.y+a.height/2-b.y-b.height/2;
      to.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(1.25)'},{transform:'translate(0,0)'}],{duration:290,easing:'cubic-bezier(.25,.76,.42,1.18)'});
    }
  }
  function act(event) {
    const btn=event.target.closest('button');
    if(!btn || btn.disabled)return;
    const keyboard=event.detail===0;
    const {add,take,mk}=btn.dataset;
    if (add!==undefined || take!==undefined) return edit(Number(add ?? take),add!==undefined,keyboard);
    if(mk==='check') {
      const result=checkBasket(order,draft);
      message=result.ok?'':result.text;
      checked=!result.ok;
      helping=state.seed===1;
      update(result.ok?'correct':'wrong',order.proof);
      paint(true,keyboard && (result.ok?'.mk-go':'[data-add]:enabled, [data-take]:enabled'));
      return;
    }
    if(mk==='hint') {
      update('hint');
      message='';
      checked=false;
      helping=true;
      paint(true,keyboard && '[data-lit]');
      return;
    }
    if(mk==='sample') {
      update('hint');
      demo=true;
    } else if(mk==='start') {
      update('enter');
      demo=false;
    } else if(mk==='practice') update('practice');
    else if(mk==='next') update('next',orderFor(n,state.seed+1).proof);
    else return;
    helping=state.seed===1;
    showRound(keyboard);
  }
  if(isMap) showMap();
  else {
    if(!demo)update('enter');
    showRound();
    panel.addEventListener('click',act,{signal});
    window.addEventListener('keydown',e=>{
      if(!/^[1-3]$/.test(e.key) || e.repeat || e.altKey || e.metaKey || e.ctrlKey ||
        document.querySelector('dialog[open]') || !panel.contains(e.target) && !e.target.contains(panel))return;
      $('[data-add="'+(+e.key-1)+'"]')?.click();
    },{signal});
  }
  function dispose(){ctrl.abort();}
  dispose.refreshProgress=()=>{
    if(updating || signal.aborted)return;
    if(isMap) return showMap();
    if(state.practice) return;
    const latest=stageState(api.load(),n);
    if(Object.keys(latest).some(k=>JSON.stringify(latest[k])!==JSON.stringify(state[k]))) {
      state=latest;
      demo=false;
      helping=state.assisted;
      showRound();
    }
  };
  return dispose;
}
