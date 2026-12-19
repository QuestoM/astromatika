import { address, books, image, labels, parseStory } from './dialogue-books.js';
import { spokenChoices } from './spoken-choices.js';
import { propIcon } from './dialogue-props.js';
import { faces } from './dialogue-find.js';
import { icon } from './dialogue-view.js';
import { deliveryKey, dispatchStatus, rotateChoices, updateAttempt } from './dialogue-dispatch.js';
import { readDeliveries, recordDelivery } from './dialogue-progress.js';
import { practiceCard, practiceRound } from './dialogue-drills.js';
import { districts, message } from './dialogue-deliveries.js';

const extras = {
  cup:'<path fill="#f89bb3" d="M14 35H86L75 86H25Z"/><path fill="#fff9cd" d="M18 35A18 18 0 0 1 48 18A23 22 0 0 1 82 35"/><path fill="#e25b89" d="M11 33H89V45H11Z"/><path fill="#fffbe4" d="M50 75C27 62 42 48 50 59C58 48 73 62 50 75"/>',
  pen:'<g transform="rotate(36 50 50)"><path fill="#4fbdf5" d="M40 66V14Q40 9 50 9T60 14V66Z"/><path fill="#f3c952" d="M40 66H60L50 89Z"/><path fill="none" d="M40 23H33V46M50 89V94M42 58H58"/></g>',
  book:'<path fill="#39bfa9" d="M18 11H84V89H18Z"/><path fill="#fff" d="M38 27H72V52H38Z"/><path fill="none" d="M28 11V88M12 24H22M12 42H22M12 60H22M12 78H22M45 35H65M45 44H54"/>',
  spin:'<path fill="#f9b847" d="M75 60A28 28 0 1 1 48 20V6L77 29L48 53V39A10 10 0 1 0 58 54Z"/>',
  slow:'<path fill="#84dcd1" d="M14 80Q12 69 23 67H64Q62 55 65 40Q93 34 87 62L77 80Z"/><circle cx="39" cy="50" r="27" fill="#ffcc71"/><path d="M38 49Q49 37 50 52Q44 67 29 57Q14 36 38 30M70 40L66 22M80 40L87 22" fill="none"/><circle cx="65" cy="22" r="5" fill="#fff"/><circle cx="88" cy="22" r="5" fill="#fff"/>',
  stop:'<path fill="#ee526d" d="M32 7L68 7L93 32L93 68L68 93L32 93L7 68L7 32Z"/><path fill="white" d="M33 33H67V67H33Z"/>',
};
const names={crab:'סרטן',pencil:'עיפרון',lantern:'עששית',ice:'גביע גלידה',cup:'כוס גלידה',spoon:'כפית',lemon:'לימון',berry:'תות',fish:'דג',hat:'כובע',shell:'צדף',camera:'מצלמה',slow:'לאט',spin:'סיבוב',stop:'עצירה',dog:'כלב',kitten:'חתול',owl:'ינשוף',pen:'עט',clock:'שעון',door:'דלת',book:'מחברת',key:'מפתח',moon:'ירח',star:'כוכב',feather:'נוצה',ribbon:'סרט',paw:'כף רגל',left:'שמאלה',right:'ימינה',straight:'ישר',radio:'רדיו',wheel:'גלגל ענק',cloud:'ענן',whale:'לווייתן',kite:'עפיפון',ticket:'כרטיס',up:'למעלה',down:'למטה'};
function parcel(id) {
  const rotation={left:-90,right:90,straight:0,up:0,down:180}[id];
  if (!extras[id] && rotation===undefined) return propIcon(id);
  return `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#212444" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    ${extras[id] || `<path d="M50 9L92 53H66V90H34V53H8Z" fill="#52d8b8" transform="rotate(${rotation} 50 50)"/>`}</svg>`;
}
const cue=id=>window.AstroVoiceLines?.['express-'+id];
const note=(id,fallback)=>(cue(id)?.text || fallback).replace(/^\[[^\]]+\]\s*/u,'');
const escaped=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const line=(text,lang)=>{
  const value=escaped(text);
  const bilingual=/[א-ת]/.test(text);
  return bilingual ? value.replace(/[a-zA-ZÀ-ÿ'’]+(?: [a-zA-ZÀ-ÿ'’]+)*[!?]?/gu,w=>`<bdi dir="ltr" lang="${lang}">${w}</bdi>`) :
    `<bdi dir="ltr" lang="${lang}">${value}</bdi>`;
};

function hebrewVoice() {
  try {
    if(window.SpeechSynthesisUtterance) {
      return window.speechSynthesis?.getVoices().find(v=>v.localService && /^(he|iw)(-|_|$)/i.test(v.lang));
    }
  } catch {}
}

// Each numbered reply keeps its own recording, even after a retry or shuffle.
// Cancellation also clears buffered speaker highlights.
function soundtrack(host,clips,pace=1) {
  return (audio,done,blocked)=>{
    let stopped=false,timer,watchdog,spoken;
    let i=0;
    const clear=()=>{
      clearTimeout(timer);
      clearTimeout(watchdog);
      if(spoken) {
        spoken.onstart=spoken.onend=spoken.onerror=null;
        spoken=null;
        try { window.speechSynthesis.cancel(); } catch {}
      }
      host.querySelectorAll('.dx-talking').forEach(el=>el.classList.remove('dx-talking'));
      audio.onended=audio.onplaying=audio.onerror=null;
    };
    function next() {
      if(stopped)return;
      clear();
      const item=clips[i++];
      if(!item)return done();
      const light=()=>{if(item.target)host.querySelector(item.target)?.classList.add('dx-talking');};
      // Only authored Hebrew goes to the local reader, never user data.
      // The prerecorded comic clips stand alone
      // when Hebrew synthesis is missing, interrupted or unavailable.
      if(item.local) {
        const local=hebrewVoice();
        if(!local)return next();
        try {
          spoken=new window.SpeechSynthesisUtterance(item.local);
          spoken.voice=local;
          spoken.lang=local.lang;
          spoken.onstart=light;
          spoken.onend=spoken.onerror=()=>{
            spoken=null;
            clear();
            timer=setTimeout(next,250);
          };
          watchdog=setTimeout(next,Math.max(3500,item.local.length*170));
          window.speechSynthesis.speak(spoken);
        } catch { next(); }
        return;
      }
      let retried=false;
      const fail=err=>{
        if(stopped||clips[i-1]!==item)return;
        if(err?.name==='NotAllowedError' && blocked)return blocked();
        if(item.backupSrc && !retried) {
          retried=true;
          audio.src=item.backupSrc;
          audio.play().catch(fail);
        } else done('ההקלטה לא נטענה. אפשר להמשיך בקריאה.');
      };
      audio.onplaying=()=>{
        if(stopped||clips[i-1]!==item)return;
        clearTimeout(watchdog);
        light();
      };
      audio.onended=()=>{
        if(stopped||clips[i-1]!==item)return;
        clear();
        timer=setTimeout(next,300);
      };
      audio.onerror=fail;
      audio.src=item.src;
      audio.playbackRate=pace;
      audio.preservesPitch=true;
      watchdog=setTimeout(fail,10000);
      audio.play().catch(fail);
    }
    next();
    return ()=>{stopped=true;clear();audio.pause();audio.playbackRate=1;};
  };
}

export function mountDispatch(root,parts) {
  const lang=parts[0]==='it'?'it':'en';
  const source=parseStory([lang,...parts.slice(2)]);
  const back=source.book ? address(lang,source.id,source.page) : address(lang);
  const voice=window.AstroVoice;
  const wrap=document.createElement('article');
  wrap.className='dt dx-post';
  root.classList.add('dt-host');
  root.replaceChildren(wrap);
  document.title='משחוק · דואר הקומיקס';
  const ctrl=new AbortController();
  const $=selector=>wrap.querySelector(selector);
  const course=()=>districts.map(d=>dispatchStatus(route,d.id));
  let route=readDeliveries(lang),district,index,mode,flyer,choices,mail,sending,justSent,reviewing;
  let byEar=false,drill=null,turn=0;
  const state=()=>route[deliveryKey(district.id,index)];
  const job=()=>drill?.card || district.jobs[index];
  const attemptNow=()=>drill?.attempt || state();
  // A side trip never becomes an account attempt. Keep the successful
  // district, index and review state intact, including after a wrong answer.
  function extra() {
    const card=practiceCard(district.id,index,turn);
    drill={card,attempt:{help:0,miss:0,done:false,best:0,round:practiceRound(turn),at:Date.now()}};
    turn++;
    justSent=false;
    paint();
  }
  function backToReceipt() {
    drill=null;
    mail=message(lang,district.id,job().request);
    outcome();
  }
  function record(action) {
    if(drill) {
      drill.attempt=updateAttempt(drill.attempt,index,action,Date.now());
      return;
    }
    const key=deliveryKey(district.id,index);
    const saved=recordDelivery(lang,district.id,index,action);
    if(saved[key])route=saved;
    else route[key]=updateAttempt(state(),index,action,Date.now());
  }
  function change(kind,markup) {
    voice.stop();
    flyer?.remove();
    flyer=null;
    mode=kind;
    wrap.dataset.mode=kind;
    wrap.toggleAttribute('data-practicing',!!drill);
    wrap.innerHTML=markup;
    wrap.tabIndex=-1;
    const title=$('h1');
    title.id='dx-title';
    wrap.setAttribute('aria-labelledby',title.id);
    wrap.focus({preventScroll:true});
  }
  function playlist(items,pace) {
    return {id:'dialogue-express-'+lang+'-'+(district?.id||'route')+'-'+index,speaker:'pip',
      perform:soundtrack(wrap,items.filter(Boolean),pace)};
  }
  const listen=(data,pace)=>{
    if(voice.muted)voice.enableSound();
    if(!voice.muted)voice.play(false,playlist(data,pace));
  };
  const link=`<a href="${back}" class="dx-exit">${icon('right')} ${source.book?'לסיפור':'לסיפורים'}</a>`;
  const backMap=`<button data-map>${icon('right')} למסלול</button>`;
  function home() {
    drill=null;
    byEar=false;
    const stats=course();
    const count=stats.filter(s=>s.stamped).length;
    const active=stats.findIndex(s=>s.pending>=0);
    let next=active>=0?active:stats.findIndex(s=>s.delivered<8);
    if(next<0)next=stats.findIndex(s=>!s.stamped);
    if(next<0)next=0;
    let title='express-start',story=note('start','הזמינו גביע גלידה. שלחתי גביע של אליפות. טוב שהגעת!');
    if(count===districts.length){
      title='express-complete';story=note('complete','כל החבילות הגיעו! מישהו שלח לי גרב אחת רטובה!');
    } else if(Object.keys(route).length) {
      title='express-'+districts[next].id;
      story=note(districts[next].id,'מחכה לך עוד הודעה!');
    }
    const trail=stats.map((s,i)=>{
      const d=districts[i];
      return `<button class="dx-station" data-route="${i}" data-place="${d.id}" ${i===next?'aria-current="step"':''}>
        <img src="${image(d.id,d.cover)}" alt="" draggable="false">
        <i>${i+1}</i>${s.stamped?`<em aria-label="קיבלת בול">${parcel(d.badge)}</em>`:''}
        <strong>${d.title}</strong><small>${s.stamped?'הבול באוסף ✓':s.delivered?'הגיעו '+s.delivered+' מתוך 8':books[lang][d.id].he}</small></button>`;
    }).join('');
    const chapter=districts[next];
    const destination=stats[next].pending>=0 || stats[next].delivered>0?'להמשיך':'לצאת לדרך';
    change('map',`<header>${link}<h1>דואר הקומיקס</h1>
      <a class="dx-lang" href="${address(lang==='en'?'it':'en','express')}" aria-label="להחליף שפה. עכשיו ${labels[lang]}">${labels[lang]} ⇄</a></header>
      <section class="dx-splash"><img src="./assets/crew-pip.webp" alt="פיפ">
        <div><strong>${story}</strong><p>הקשיבי להודעה ושלחי לדמויות את מה שחסר להן.</p></div>
        <button data-route="${next}" class="dx-gold">${count===districts.length?'סיבוב חדש':destination} ${icon('left')}</button>
      </section>
      <nav class="dx-stops" aria-label="יעדי המשלוח">${trail}</nav>
      <footer><b>${count} מתוך ${districts.length} בולים</b><span>היעד שלך · ${chapter.title}</span></footer>`);
    voice.setNarration({id:title,speaker:'pip',exactOnly:true,text:story});
  }
  function open(i,n) {
    drill=null;
    turn=0;
    district=districts[i];
    const stats=dispatchStatus(route,district.id);
    reviewing=stats.delivered===8 && !stats.stamped;
    index=n??stats.next;
    record('start');
    justSent=false;
    paint();
  }
  const progress=()=>`<div class="dx-route" aria-label="משלוח ${index+1} מתוך 8">${district.jobs.map((_,n)=>
    `<i ${n===index?'aria-current="step"':''} data-level="${route[deliveryKey(district.id,n)]?.best||0}">${n+1}</i>`).join('')}</div>`;
  function mast() {
    if(drill)return `<header><button data-end-practice>${icon('right')} חזרה</button><h1>עוד תרגול</h1><b>${labels[lang]}</b></header>`;
    const count=`<b>${labels[lang]} · <bdi dir="ltr">${index+1}/8</bdi></b>`;
    return `<header>${backMap}<h1>${district.title}</h1>${source.book?link:count}</header>`;
  }
  function portrait() {
    if(mail.sender===null) return parcel(district.badge);
    const sheet=faces[district.id].findIndex(row=>row[mail.sender]);
    if(sheet<0) return parcel(district.badge);
    const [x,y]=faces[district.id][sheet][mail.sender];
    const center=n=>Math.max(0,Math.min(100,(n*2.6-50)/1.6));
    return `<span class="dx-face" style="--pos-x:${center(x)}%;--pos-y:${center(y)}%;--pic:url('${image(district.id,sheet+1)}')"></span>`;
  }
  function paint() {
    const d=district.id;
    const task=job(), attempt=attemptNow();
    choices=rotateChoices(task.choices,index,attempt.round,d);
    mail=message(lang,d,task.request);
    sending=task.kind==='reply';
    const guided=attempt.help || attempt.miss;
    const chosen=choices[attempt.miss-1];
    const hidden=byEar && !attempt.miss && !attempt.help;
    const prompt=hidden ? 'לשמוע את ההודעה' : line(mail.text,lang);
    const reveal=hidden ? '<button data-reveal>לקרוא</button>' : '';
    const choicesUI=choices.map((value,i)=>{
      const target=task.choices[0]===value;
      const label=sending?line(message(lang,d,value).text,lang):parcel(value);
      return `<div class="dx-choice" ${value===chosen?'data-bounced':''} ${target && attempt.help?'data-guided':''}>
        ${sending?`<button data-hear="${i}" aria-label="לשמוע תשובה ${i+1}">${icon('speaker')}</button>`:''}
        <button data-send="${i}" ${sending?'':'aria-label="לשלוח '+names[value]+'"'} ${value===chosen?'disabled':''}>
          ${label}${sending?icon('left'):''}</button></div>`;
    }).join('');
    const detail = attempt.miss ? (sending?'התשובה חזרה. ':'החבילה חזרה. ')+task.tip :
      attempt.help ? task.tip : sending ? 'שמעי ברמקול. נגיעה במשפט שולחת אותו.' :
      (hidden?'שמעי את ההודעה ובחרי ציור.':'נגיעה בציור שולחת אותו.');
    const hint=attempt.help ? '' : `<button data-hint>${attempt.miss?'להראות לי':'רמז מפיפ'} ?</button>`;
    change('game',`${mast()}
      <div class="dx-window" data-place="${d}" data-type="${task.kind}">
        <section class="dx-inbox">
          <div class="dx-caller"><i>${portrait()}</i><strong>${mail.name}</strong></div>
          <button class="dx-message" data-audio>${icon('speaker')}<span>${prompt}</span></button>
          <div class="dx-belt">${hidden?reveal:progress()}<button data-slow>${icon('voice')} לאט</button>${hint}</div>
        </section>
        <section class="dx-work">
          <h2>${task.job}</h2>
          <p role="status" class="dx-hint ${guided?'dx-highlight':''}">${detail}</p>
          <div class="dx-options">${choicesUI}</div>
          <div class="dx-info"><span>${drill?'תרגול חופשי · ההתקדמות שלך שמורה':attempt.help===2?'ניסיון יחד עם פיפ':attempt.miss||attempt.help?'תרגול בעזרה':sending?'שליחת תשובה':'שליחת חבילה'}</span></div>
        </section>
      </div>`);
    const sounds=[];
    if(drill && !guided)sounds.push(cue(task.kind));
    else if(!attempt.miss && (!guided || attempt.help===2)) {
      if(index===0 && attempt.round===1)sounds.push(cue(d));
      if(attempt.round>1 && (!byEar || index===0))sounds.push(cue('repeat'));
      if(!attempt.miss && (index===0||index===4))sounds.push(cue(task.kind));
    }
    sounds.push({...mail,target:'[data-audio]'},{local:task.job});
    if(guided)sounds.push({local:detail});
    const options=choices.map((c,i)=>({
      value:c, target:`[data-send="${i}"]`,
      ...(sending?message(lang,d,c):{text:names[c],local:names[c]}),
    })).filter(option=>option.value!==chosen);
    // Use the same ordered, available choices for the text transcript and
    // the bilingual performance. Each line keeps its original actor.
    const text=spokenChoices(options.map(option=>option.text),task.job);
    if(sending || hebrewVoice()) {
      options.forEach((option,i)=>sounds.push(cue('choice-'+(i+1)),option));
    }
    voice.setNarration({...playlist(sounds,attempt.miss ? .85 : 1),text});
  }
  function outcome() {
    const d=district.id, task=job(), attempt=attemptNow();
    const response=sending?message(lang,d,task.choices[0]):null;
    const photo=response?.page||mail.page;
    const delivered=sending?line(response.text,lang):parcel(task.choices[0]);
    const practice=Boolean(attempt.help||attempt.miss);
    const sounds=[{...mail,target:'[data-audio]'}];
    if(response)sounds.push({...response,target:'[data-answer]'});
    change('win',`${mast()}
    <div class="dx-window" data-place="${d}">
      <div class="dx-reveal"><img src="${image(d,photo)}" alt="${books[lang][d].pages[photo-1].alt.replaceAll('"','&quot;')}">
        <strong>✓ ${drill?'התרגול הצליח!':'המשלוח הגיע!'}</strong>
        <a href="${address(lang,d,photo)}" data-open-story>לעמוד ${photo} בסיפור ${icon('left')}</a></div>
      <section class="dx-receipt">
        <button data-audio class="dx-message">${icon('speaker')}<span>${line(mail.text,lang)}</span></button>
        ${sending?`<button data-answer class="dx-message">${icon('speaker')}<span>${delivered}</span></button>`:
          `<span class="dx-token">${delivered}</span>`}
        <p role="status">${task.payoff}</p>
        <div class="dx-next"><small>${practice?'עם עזרה':'בעצמך'} ✓</small>
          <button data-extra>${drill?'עוד אחד':'עוד תרגול'}</button>
          <button data-next class="dx-gold">${index===7||reviewing?'לסיום':'למשלוח הבא'} ${icon('left')}</button></div>
      </section>
    </div>`);
    sounds.push({local:task.payoff});
    voice.setNarration(playlist(sounds));
    justSent=true;
  }
  function finish() {
    const {solo,stamped}=dispatchStatus(route,district.id);
    const last=district===districts.at(-1);
    const request=solo[0]<2?'עוד חבילה':'עוד תשובה';
    const body=stamped?'הבול שלך! שלחת לפחות שתי חבילות ושתי תשובות בלי עזרה.' :
      'כל המשלוחים הגיעו! לבול צריך לשלוח בלי עזרה שתי חבילות ושתי תשובות.';
    change('finish',`${mast()}<section class="dx-final">
      <div class="dx-stamp">${parcel(stamped?district.badge:'gift')}<b>${stamped?'בדואר מהיר':'נמסר'}</b></div>
      <p>${body}</p>
      <p>בלי עזרה · ${solo[0]} חבילות · ${solo[1]} תשובות</p>
      <div>${stamped?'<button data-listen-run>סיבוב בהאזנה</button>':`<button data-review>לנסות ${request}</button>`}
        <button data-next-stop class="dx-gold">${last?'לאוסף שלי':'ליעד הבא'} ${icon('left')}</button></div></section>`);
    voice.setNarration({id:'express-delivered',speaker:'pip',exactOnly:true,text:body});
  }
  function send(btn) {
    const i=+btn.dataset.send;
    const rect=btn.getBoundingClientRect();
    const right=choices[i]===job().choices[0];
    const glyph=sending?parcel('gift'):parcel(choices[i]);
    record(right?'sent':i+1);
    if(right)outcome();else paint();
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const aim=(right?$('.dx-reveal'):$('.dx-caller')).getBoundingClientRect();
    const target=Math.min(rect.width,rect.height,84);
    const pos=(r)=>[r.left+r.width/2-target/2,r.top+r.height/2-target/2];
    const [x,y]=pos(rect),[endX,endY]=pos(aim);
    const sprite=document.createElement('i');
    sprite.className='dx-flying';
    sprite.style.cssText=`left:${x}px;top:${y}px;width:${target}px;height:${target}px`;
    sprite.innerHTML=glyph;
    wrap.append(sprite);flyer=sprite;
    const travel=`translate(${endX-x}px,${endY-y}px)`;
    const path=[
      {transform:'scale(1)'},
      {transform:`translate(${(endX-x)/2}px,${(endY-y)/2-45}px) rotate(20deg)`},
      {transform:travel+' scale(.9) rotate(-15deg)'},
      {transform:right?travel+' scale(.4)':'scale(.8) rotate(-30deg)',opacity:0},
    ];
    sprite.animate(path,{duration:690,easing:'ease-in-out'}).onfinish=()=>sprite.remove();
  }
  function click(event) {
    const btn=event.target.closest('button');
    if(!btn||btn.disabled)return;
    const data=btn.dataset;
    const i=districts.indexOf(district);
    if('extra' in data && mode==='win')extra();
    else if('endPractice' in data && drill)backToReceipt();
    else if('map' in data)home();
    else if('route' in data)open(+data.route);
    else if('audio' in data || 'slow' in data)listen([{...mail,target:'[data-audio]'}],'slow' in data ? .78 : 1);
    else if('reveal' in data) {
      const call=$('[data-audio]');
      call.querySelector('span').innerHTML=line(mail.text,lang);
      btn.remove();
      call.focus({preventScroll:true});
    }
    else if('hint' in data){record('hint');paint();}
    else if('answer' in data)listen([{...message(lang,district.id,job().choices[0]),target:'[data-answer]'}]);
    else if('hear' in data)listen([{...message(lang,district.id,choices[+data.hear]),target:`[data-send="${data.hear}"]`}]);
    else if('send' in data && mode==='game')send(btn);
    else if('next' in data && justSent) {
      drill=null;
      const status=dispatchStatus(route,district.id);
      if(status.delivered===8 && (index===7||reviewing)) finish();
      else open(i,index<7?index+1:status.next);
    } else if('review' in data)open(i);
    else if('listenRun' in data){byEar=true;open(i,0);}
    else if('nextStop' in data){byEar=false;if(i===districts.length-1)home();else open(i+1);}
  }
  wrap.addEventListener('click',click,{signal:ctrl.signal});
  const preferred=districts.findIndex(d=>d.id===source.id);
  if(preferred>=0)open(preferred);
  else home();
  function dispose() {
    ctrl.abort();
    voice.stop();
    root.classList.remove('dt-host');
  }
  dispose.refreshProgress=()=>{
    const latest=readDeliveries(lang);
    if(JSON.stringify(latest)===JSON.stringify(route))return;
    const prev=district && state();
    route=latest;
    if(mode==='map')home();
    else if(drill && state()?.done)return;
    else if(state()?.at!==prev?.at){
      drill=null;
      if(!state())home();
      else if(state().done)outcome();
      else paint();
    }
  };
  return dispose;
}
