import { launchOxygen } from './body-delivery.js';
import { courier } from './body-oxygen-art.js';
import { circuitCount } from './body-oxygen.js';
import { editFilm } from './body-films.js';
import { mountModel } from './body-model.js';
import { motion } from './body-motion.js';
import { senses } from './body-senses.js';
import { care } from './body-care.js';
import { daily } from './body-daily.js';
import { tours } from './body-tours.js';
import { bodyLines, names, layerIdeas, tourPairs, sectionsOfBody } from './body-prompts.js';
import { summary, stateFor, resumeHref, advance } from './body-progress.js';
import { icon } from './icons.js';

const scenes = {...motion,...senses,...care,...daily};
// From head to toe, which is also the order that the Tab key follows.
const organs = ['brain','eye','ear','nose','teeth','lungs','heart','muscle','belly','skin','hand','knee'];
const layers = [
  ['body','מבחוץ','#ffbd88','M5 20v-5a7 5 0 0 1 14 0v5M12 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 1 0 0 7'],
  ['organs','איברים','#ff9686','M12 20C-8 8 7-1 12 7 17-1 32 8 12 20Z'],
  ['bones','שלד','#fff0c8','M6 13 13 6C11 1 18 0 18 4 23 4 22 11 17 9L10 16C12 21 5 22 5 18 0 18 1 11 6 13Z'],
  ['nerves','עצבים','#ffda6d','M3 5 9 10 4 13M9 10 13 11 18 4M13 11 13 18 9 21M13 16 18 20M13 11 21 13'],
  ['vessels','כלי דם','#8fcfff','M8 21 8 13 2 7M8 13 12 9V2M16 21 16 14 22 8M16 14V8L19 4'],
];
const layerFor = id => ({teeth:'bones',muscle:'organs',heart:'organs',belly:'organs',brain:'nerves',lungs:'organs',knee:'bones',hand:'nerves'})[id] || 'body';
const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const find = id => tours.find(t => t.id === id);
// Link a familiar sensation to a different cause, or the same mechanism
// elsewhere. A completed question is never forced as the next stop.
const connections={
  itch:'dry',dry:'cream',cream:'sun',sun:'sweat',sweat:'flake',goose:'chill',
  pressure:'stuffy',stuffy:'runny',runny:'tears',tears:'blink',wax:'volume',
  pins:'elbow',elbow:'touch',wrinkle:'touch',chill:'effort',effort:'pulse',
  loose:'brush',brush:'sugar',voice:'breath',growl:'hunger',freeze:'pupil',
};
function relatedTour(current,stored) {
  const related=[find(connections[current.id]), ...tours.filter(t=>t.anchor===current.anchor && t!==current)].filter(Boolean);
  return [...related,...tours].find(t=>t!==current && !stored(t.id).solved) || related[0] || tours[0];
}
const fraction = (n,d) => `<bdi dir="ltr">${n} / ${d}</bdi>`;
const nav = (type,dir,label) => `<button type="button" data-${type}="${dir}" aria-label="${label}">${icon(dir<0?'right':'left')}</button>`;
const controls=[
  ['right','סיבוב ימינה','M4 11a8 8 0 0 1 15-3l2 4m0-7v7h-7M5 16l2 2 4 1'],
  ['in','הגדלה','M5 12h14M12 5v14'],['reset','מרכוז','M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 12h6M12 9v6'],
  ['out','הקטנה','M5 12h14'],['left','סיבוב שמאלה','M20 11a8 8 0 0 0-15-3l-2 4m0-7v7h7M19 16l-2 2-4 1'],
];
const playLabel = t => t>=1 ? 'שוב' : t>0 ? 'המשך' : 'הפעלה';
const picture = t => `<img alt="" src="data:image/svg+xml,${encodeURIComponent(scenes[t.id](.66,1))}">`;

export function mountBody(panel,api) {
  const controller = new AbortController(), {signal}=controller;
  const $ = selector => panel.querySelector(selector);
  const stored = id => stateFor(id,api.load());
  let page=-1, layer='organs', focus=null, tour, step=0, result='', earned=false;
  let pair=0, delivery;
  let mode, model, time=0, frame=0, busy=false, inspecting=false;
  panel.classList.add('ba');
  panel.innerHTML=`<section class="ba-shell">
    <header><button data-back>${icon('right')}<span>לגוף</span></button>
      <button data-explain>להסבר</button>
      <h1>גוף האדם</h1><button data-course hidden>המשלוחים</button><button class="ba-info" data-model-info aria-label="על הדגם" title="על הדגם">i</button><button data-enlarge></button><button data-directory>${svg('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}<span><span>כל ה</span>סיורים</span></button>
      <a href="#log/stars" class="ba-count" aria-label="תגליות בגוף האדם ביומן הכוכבים"></a>
    </header>
    <div class="ba-main">
      <div class="ba-stage">
        <div class="ba-atlas">
          <div class="ba-layers" role="group" aria-label="שכבות הגוף">${layers.map(([key,label,c,path])=>`<button data-layer="${key}" style="--layer:${c}">${svg(path)}${label}</button>`).join('')}</div>
          <div class="ba-space" role="group" aria-label="דגם לימודי תלת־ממדי. גררי לסיבוב או לחצי על כפתורי הסיבוב."></div>
          <div class="ba-tools" role="group" aria-label="מבט על הגוף">${controls.map(([key,title,path])=>`<button data-tool="${key}" aria-label="${title}" title="${title}">${svg(path)}</button>`).join('')}<button data-model-info aria-label="על הדגם" title="על הדגם">i</button></div>
        </div>
        <div class="ba-lab" hidden><div class="ba-sim"></div>
          <div class="ba-deck"><button data-play></button>
            <div class="ba-range"><input type="range" min="0" max="100" step="1" value="0" dir="ltr">
              <div><button data-moment="0"></button><button data-moment="1"></button></div>
            </div>
          </div>
        </div>
      </div>
      <aside class="ba-book"></aside>
    </div>
    <section class="ba-list" hidden></section>
    <section class="ba-oxygen" hidden></section>
    <section class="ba-film" hidden></section>
    <dialog class="ba-credit" aria-labelledby="body-model-help"><h2 id="body-model-help">איך חוקרים את הדגם?</h2>
      <p>גררי את הדגם לסיבוב. אפשר לגעת ישירות באיבר או לבחור בשם שלו. כפתורי השכבות מגלים מה מסתתר בפנים.</p>
      <p>חלק מהמבנים הותאמו וסומנו בצבע לצורכי המחשה.</p>
      <small dir="ltr" lang="en">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International</small>
      <form method="dialog"><button class="ba-next">חזרה לדגם</button></form>
    </dialog>
  </section>`;
  if(!CSS.supports('container-type','size')) import('./body-older.js').then(older=>older.measureRoom(panel,signal)).catch(()=>{});
  const shell=$('.ba-shell'), book=$('.ba-book'), range=$('input'), main=$('.ba-main'), directory=$('.ba-list');
  function speak(id,text=bodyLines[id]) {
    api.setNarration({id,text,speaker:'nitza',guideId:id,auto:true,exactOnly:true});
  }
  function progress() {
    const {done}=summary(api.load());
    $('.ba-count').innerHTML='✦ '+fraction(done,tours.length);
    $('.ba-count').setAttribute('aria-label',done+' תגליות מתוך '+tours.length+' בגוף האדם. ליומן הכוכבים');
  }
  function titleFocus() {
    const h=$('.ba-list:not([hidden]) h2') || $('aside h2');
    if (h) {h.tabIndex=-1;h.focus({preventScroll:true});}
  }
  function enlarge(on) {
    const b=$('[data-enlarge]');
    shell.toggleAttribute('data-large',on);
    book.hidden=on;
    b.setAttribute('aria-pressed',String(on));
    b.title=on?'לחזור להסבר':'הגדלת התצוגה';
    b.setAttribute('aria-label',b.title);
    b.innerHTML=on?svg('M10 4v6H4M14 4v6h6M14 20v-6h6M10 20v-6H4')+'<span>להקטין</span>':svg('M4 10V4h6M20 10V4h-6M20 14v6h-6M4 14v6h6');
  }
  function show(modeName,backLabel='לגוף') {
    model?.closeCaption?.();
    enlarge(false);
    const game=modeName==='oxygen', film=modeName==='film';
    if(!game && delivery){delivery.dispose();delivery=null;}
    $('header h1').textContent=game?'שליחות החמצן':'גוף האדם';
    $('[data-course]').hidden=!game;
    $('.ba-oxygen').hidden=!game;
    $('.ba-film').hidden=!film;
    if(!film)$('.ba-film').replaceChildren();
    $('[data-enlarge]').hidden=modeName==='list'||game||film;
    stop();
    mode=modeName;
    const list=mode==='list';
    shell.dataset.mode=mode;
    directory.hidden=!list;
    main.hidden=list||game||film;
    $('[data-directory]').hidden=list||game||film;
    $('[data-back] span').textContent=backLabel;
    $('[data-back]').setAttribute('aria-label',backLabel);progress();
  }
  function camera(){
    $('.ba-atlas').hidden=false;
    $('.ba-lab').hidden=true;
    model ??= mountModel($('.ba-space'),{select(id){
      if (tour || id===focus) {model.reset(); return;}
      focus=id;layer=layerFor(id);pair=0;
      overview();
    }});
    for (const b of panel.querySelectorAll('[data-layer]')) b.setAttribute('aria-pressed',String(layer===b.dataset.layer));
    model.show({layer,focus,pins:(focus?[focus]:organs).map(id=>{
      const visits=tours.filter(t=>t.anchor===id), done=visits.filter(t=>stored(t.id).solved).length;
      return {id,name:names[id],share:done/visits.length,label:names[id]+(done?'. '+done+' מתוך '+visits.length+' תגליות':'')};
    })});
  }
  // A question to open. A discovery she has made stays written on its card.
  function card(t,{label=t.title,go}={}) {
    const saved=stored(t.id);
    return `<button class="ba-card${go?' is-main':''}" data-tour="${t.id}">${picture(t)}
      <span><small>${label}${!saved.solved&&saved.step&&!go?' · להמשך':''}</small><strong>${t.question}</strong>
      ${saved.solved?`<em>✓ ${t.takeaway}</em>`:''}</span>
      ${go?`<b class="ba-go">${go}${icon('left')}</b>`:icon('left')}</button>`;
  }
  function questions(dir) {
    const pages=tourPairs(focus);
    pair=(pair+dir+pages.length)%pages.length;
    const {choices,id}=pages[pair];
    const flip=pages.length>1?
      `<div class="ba-flip">${nav('pair',-1,'לשאלות הקודמות')}<b>עוד שאלות · ${fraction(pair+1,pages.length)}</b>${nav('pair',1,'לשאלות הבאות')}</div>`:'';
    book.innerHTML=`<div class="ba-kicker"><span><i>מסע מקרוב · </i>${names[focus]}</span>${flip}</div>
      <h2>מה מסקרן אותך?</h2><div class="ba-pair" aria-live="polite">${choices.map(t=>card(t)).join('')}</div>
      <button class="ba-quiet" data-back>${icon('right')}לבחירת איבר אחר</button>`;
    speak(id);
    if(dir)book.querySelector('[data-pair="'+dir+'"]').focus({preventScroll:true});
  }
  function oxygenCard(run,lead){
    const all=run?.cleared===circuitCount;
    const detail=all?'כל המשלוחים הגיעו':run?'משלוח '+(run.cleared+1)+' מתוך '+circuitCount:'ציירי דרך לכדורית דם';
    return `<button class="ba-special${lead?' is-main':''}" data-oxygen>${courier}<span><strong>שליחות החמצן</strong><small>${detail}</small></span>
      <b class="ba-go">${all?'שוב':run?'להמשיך':'לשחק'}${icon('left')}</b></button>`;
  }
  function startOxygen(){
    history.replaceState(history.state,'','#body/oxygen');
    tour=null;
    show('oxygen');
    delivery=launchOxygen($('.ba-oxygen'),{api,speak,chartButton:$('[data-course]'),goTour:id=>enter(find(id))});
  }
  function film(){
    show('film','לסיור');
    editFilm($('.ba-film'),tour,scenes[tour.id],speak,playFilm);
  }
  function playFilm(){
    inspecting=false;time=0;lesson();
    play(true);
  }
  function overview() {
    tour=null;inspecting=false;
    if(focus) {
      show('organ');
      camera();
      questions(0);
    } else {
      show('start','למפה');
      camera();
      const saved=api.load(), waiting=find(resumeHref(saved).split('/')[1]), last=find(saved?.last?.id);
      const next=waiting || (last ? relatedTour(last,stored) : tours.find(t=>!stored(t.id).solved) || tours[0]);
      // One way forward at a time. A question she has opened comes first, then
      // the next delivery, and after the last delivery a new question.
      const visit=!!waiting || saved?.oxygen?.cleared===circuitCount;
      const cards=[oxygenCard(saved?.oxygen,!visit),
        card(next,{label:(waiting?'להמשך הסיור שלך · ':'סיור · ')+names[next.anchor],go:visit&&(waiting?'להמשיך':'לסיור')})];
      if(visit) cards.reverse();
      book.innerHTML=`<div class="ba-kicker">מעבדת הגוף של ניצה</div><h2>מה קורה בפנים?</h2>
        <p>געי באיבר שמסקרן אותך.<span> אפשר לסובב את הדגם ולהחליף שכבה כדי להציץ פנימה.</span></p>
        ${cards.join('')}`;
      speak('body-start');
    }
    titleFocus();
  }
  function topics() {
    show('list','חזרה');
    const unvisited=tours.filter(t=>!stored(t.id).solved);
    const pool=unvisited.length?unvisited:tours;
    const surprise=pool[Math.floor(Math.random()*pool.length)];
    directory.innerHTML=`<div class="ba-list-head"><h2>על מה תרצי לשאול?</h2></div>
      <div class="ba-grid ba-topics">
        ${sectionsOfBody.map(({rows,title},i)=>`<button class="ba-tile" data-topic="${i}" ${page===i?'aria-current="true"':''}>
          ${picture(rows[0])}
          <span><strong>${title}</strong><small><i aria-hidden="true">✦ </i>${fraction(rows.filter(t=>stored(t.id).solved).length,rows.length)}</small></span></button>`).join('')}
        <button class="ba-tile ba-surprise" data-tour="${surprise.id}"><b aria-hidden="true">?</b><span><strong>סיור בהפתעה</strong></span></button>
      </div>`;
    titleFocus();
    speak('body-tour-topics');
  }
  function shelf(dir=0) {
    show('list','לנושאים');
    const pages=sectionsOfBody.length;
    page=(page+dir+pages)%pages;
    const {rows,title,cue}=sectionsOfBody[page];
    directory.innerHTML=`<div class="ba-list-head"><h2>${title}</h2>
      <div class="ba-flip">${nav('page',-1,'לנושא הקודם')}<b>${fraction(page+1,pages)}</b>${nav('page',1,'לנושא הבא')}</div></div>
      <div class="ba-grid">${rows.map(t=>{
        const {solved,step}=stored(t.id);
        return `<button class="ba-tile" data-tour="${t.id}">${picture(t)}<span>
          <small>${names[t.anchor]}${!solved&&step?' · להמשך':''}</small>
          <strong>${t.title}</strong><span>${solved?'✓ '+t.takeaway:t.question}</span></span></button>`;
      }).join('')}</div>`;
    if(dir)directory.querySelector('[data-page="'+dir+'"]').focus({preventScroll:true});
    else titleFocus();
    speak(cue);
  }
  const sim=$('.ba-sim'), moments=[...panel.querySelectorAll('[data-moment]')];
  function paint(t) {
    time=t;
    sim.innerHTML=scenes[tour.id](t,Math.min(2,step));
    range.value=Math.round(t*100);
    range.style.setProperty('--passed', range.value+'%');
    moments.forEach((button,i)=>button.setAttribute('aria-pressed',String(t===i)));
    range.setAttribute('aria-valuetext',range.value+'% · '+(t===0?tour.from:t===1?tour.to:tour.from+' עד '+tour.to));
  }
  function playButton() {
    const glyph=frame?'M8 5v14M16 5v14':time===1?'M4 4v6h6M4 10a8 8 0 1 1 1 7':'M6 4l13 8-13 8Z';
    const button=$('[data-play]'), label=frame?'עצירה':playLabel(time);
    button.innerHTML=svg(glyph)+label;
    button.setAttribute('aria-label',label+' · הדמיה');
  }
  function stop() {
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    playButton();
  }
  function play(filmReplay=false){
    shell.removeAttribute('data-try');
    if(frame) return stop();
    if(time===1)paint(0);
    const stills=filmReplay&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now()-time*5200;
    let last=0;
    const tick=now=>{
      if(signal.aborted)return;
      const t=Math.max(0,Math.min(1,(now-start)/5200));
      if(stills){
        const shot=Math.floor(t*2)/2;
        if(shot!==time)paint(shot);
      } else if(now-last>32||t===1) {paint(t);last=now;}
      if(t>=1)return stop();
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    playButton();
  }
  function lab(){
    const t=tour;
    $('.ba-atlas').hidden=true;
    $('.ba-lab').hidden=false;
    moments[0].textContent=t.from;
    moments[1].textContent=t.to;
    range.setAttribute('aria-label',t.action);
    paint(time);playButton();
  }
  function lesson(){
    const t=tour, key='body-tour-'+t.id+'-', {quiz:q}=t;
    const solved=result==='why',retry=result==='retry',check=step===3;
    show(solved?'won':check?'quiz':'step');
    shell.toggleAttribute('data-try',step===0 && time===0);
    if(inspecting) camera();else lab();
    const steps=`<div class="ba-progress" aria-label="שלב ${step+1} מתוך 4">${Array.from({length:4},(_,i)=>`<i class="${i<=step?'is-lit':''}"></i>`).join('')}${fraction(step+1,4)}</div>`;
    const swap=`<button class="ba-quiet" data-swap>${inspecting?'להדמיה':'איפה בגוף?'}</button>`;
    const crumb=`<div class="ba-kicker"><span><b class="ba-mark">${fraction(step+1,4)} · </b>${names[t.anchor]} · ${t.title}</span>${swap}</div>`;
    const prev=`<button class="ba-quiet" data-prev>${icon('right')}${check?'להסבר':'הקודם'}</button>`;
    if(solved){
      const next=relatedTour(t,stored);
      book.innerHTML=`${crumb}<div class="ba-head"><h2>${earned?'תגלית חדשה! ✦':'נכון!'}</h2>
        <strong class="ba-win">${earned?'נוסף כוכב ליומן שלך':'הכוכב הזה כבר ביומן שלך'}</strong></div>
        <div class="ba-proof"><span>${q.ask}</span><strong>${svg('M4 13l5 5L20 6')}${q.choices[q.answer]}</strong></div>
        <p class="ba-why">${q.why}</p>
        ${card(next,{label:'הסיור הבא · '+names[next.anchor],go:'לסיור'})}
        <div class="ba-actions"><button class="ba-quiet" data-again>שוב מההתחלה</button><button class="ba-quiet" data-film>סדרי את הסרט</button><button class="ba-quiet" data-back>לגוף</button></div>`;
    } else if(check) {
      book.innerHTML=`${crumb}${steps}<h2>${q.ask}</h2>
        <div class="ba-options">${q.choices.map((c,i)=>`<button data-choice="${i}" ${result && i===wrong?'disabled':''}><b>${i+1}</b>${c}</button>`).join('')}</div>
        <p class="ba-retry" role="status">${retry?'עוד ניסיון · '+q.retry:'בחירה נכונה מזכה בכוכב אחד לסיור.'}</p>
        <div class="ba-actions">${prev}</div>`;
    } else {
      book.innerHTML=`${crumb}${steps}
        <h2>${step===0?t.question:t.steps[step].title}</h2>
        <p>${t.steps[step].text}</p>
        ${step===0?`<div class="ba-task">${svg('M3 6h18M3 17h18M8 3v6M16 14v6')}${t.action}</div>`:''}
        <div class="ba-actions">${step?prev:''}${step===2?'<button class="ba-quiet" data-film>סדרי את הסרט</button>':''}<button class="ba-next" data-next>${['מה קורה בפנים?','מה עוד קורה?','לחידה'][step]}${icon('left')}</button></div>`;
    }
    speak(key+(result||(check?'quiz':step)));
    titleFocus();
  }
  let wrong=-1;
  async function update(t,action) {
    busy=true;
    try { return await advance(t.id,action,api.save); }
    finally {busy=false;}
  }
  async function enter(t,again=false) {
    const saved=stored(t.id);
    await update(t,'enter');
    if(signal.aborted)return;
    tour=t;focus=t.anchor;layer=layerFor(focus);
    inspecting=false;result='';wrong=-1;
    step=again||saved.solved?0:saved.step;
    time=Math.min(step/2,1);
    history.replaceState(history.state,'','#body/'+t.id);
    lesson();
  }
  function back(){
    if(mode==='film')return lesson();
    if(delivery?.back())return;
    if(mode==='list') return !$('.ba-topics')?topics():tour?lesson():overview();
    if(mode==='start') return api.home();
    history.replaceState(history.state,'','#body');
    focus=null;layer='organs';overview();
  }
  async function click(e){
    const b=e.target.closest('button');
    if(!b||busy)return;
    const d=b.dataset;
    if(d.layer||d.pair||d.tool||'modelInfo' in d||'enlarge' in d||'swap' in d)model?.closeCaption?.();
    if('oxygen' in d) return startOxygen();
    if('course' in d)return delivery.chart();
    if('film' in d)return film();
    if('playFilm' in d)return playFilm();
    if('modelInfo' in d){
      const dialog=$('.ba-credit');
      dialog.showModal();
      const id='body-tour-model-info';
      window.AstroVoice?.setNarration({id,text:bodyLines[id],speaker:'nitza',guideId:id,auto:true,exactOnly:true},dialog);
      return;
    }
    if('enlarge' in d)return enlarge(!book.hidden);
    if('directory' in d) {
      const active=tour?.id || (focus && tourPairs(focus)[pair].choices[0].id);
      if(active) page=sectionsOfBody.findIndex(s=>s.rows.some(t=>t.id===active));
      return topics();
    }
    if('topic' in d){page=Number(d.topic);return shelf();}
    if('back' in d) return back();
    if(d.page)return shelf(Number(d.page));
    if(d.pair)return questions(Number(d.pair));
    if(d.tour) return enter(find(d.tour));
    if(d.layer) {
      layer=d.layer;
      if(mode==='start'){
        $('aside p').textContent=layerIdeas[layer];
        speak('body-tour-layer-'+layer);
      }
      return camera();
    }
    if(d.tool) {
      if(d.tool==='reset')return model.reset();
      if(d.tool==='in'||d.tool==='out')return model.zoom(d.tool==='in'?1.35:1/1.35);
      return model.rotate(d.tool==='right'?45:-45);
    }
    if(!tour)return;
    if('play' in d) return play();
    if('moment' in d) return seek(Number(d.moment));
    if('swap' in d) {
      stop();inspecting=!inspecting;
      if(inspecting)camera();else lab();
      b.textContent=inspecting?'להדמיה':'איפה בגוף?';return;
    }
    if('again' in d)return enter(tour,true);
    if('choice' in d) {
      const ok=Number(d.choice)===tour.quiz.answer;
      const saved=await update(tour,ok?'correct':'retry');
      if(signal.aborted)return;
      earned=!!saved.awarded;wrong=Number(d.choice);
      result=ok?'why':'retry';lesson();return;
    }
    if('next' in d||'prev' in d||'explain' in d){
      const next=step+('next' in d?1:-1);
      if(next>step)await update(tour,['enter','step1','step2','check'][next]);
      if(signal.aborted)return;
      inspecting=false;step=next;result='';wrong=-1;
      time=Math.min(step/2,1);lesson();
    }
  }
  panel.addEventListener('click',click,{signal});
  function seek(t) {
    shell.removeAttribute('data-try');
    if(frame)stop();
    paint(t);playButton();
  }
  range.addEventListener('input',()=>seek(Number(range.value)/100),{signal});
  // Drag the cutaway itself to replay a tiny movement. The stable wrapper
  // captures the pointer because each redraw replaces the SVG underneath.
  let drag;
  sim.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||busy)return;
    sim.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,start:time,width:sim.clientWidth};
  },{signal});
  sim.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved && Math.abs(dx)<5)return;
    drag.moved=true;
    seek(Math.max(0,Math.min(1,drag.start+dx/(drag.width*.65))));
  },{signal});
  sim.addEventListener('pointerup',e=>{
    if(drag?.id===e.pointerId&&!drag.moved)play();
  },{signal});
  sim.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;},{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();},{signal});
  $('.ba-credit').addEventListener('close',()=>{
    window.AstroVoice?.clearLayer($('.ba-credit'));
  },{signal});
  panel.addEventListener('keydown',e=>{
    if($('.ba-credit').open||busy||e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.key==='Escape'&&book.hidden){e.preventDefault();enlarge(false);}
    else if(e.key==='Escape'&&mode!=='start') {e.preventDefault();back();}
    // The numbers beside the answers also work on a keyboard.
    else if(mode==='quiz') $('[data-choice="'+(Number(e.key)-1)+'"]:not(:disabled)')?.click();
  },{signal});
  const initial=find(api.path[0]);
  if(api.path[0]==='oxygen')startOxygen();
  else if(initial) enter(initial);
  else overview();
  function dispose(){if($('.ba-credit')?.open)window.AstroVoice?.clearLayer($('.ba-credit'));controller.abort();stop();delivery?.dispose();model?.dispose();}
  dispose.refreshProgress=progress;
  return dispose;
}
