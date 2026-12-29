import { smallExample } from './practice-steps.js';
import { lookFor } from './practice-look.js';
import { practiceLab } from './practice-lab.js';
import { signed } from './five-frame.js';
import { tracks, skills, ids, byId, instructions, spokenMath } from './practice-content.js';
import { practiceOverview, startPractice, practiceAction } from './practice-memory.js';

const portrait = './assets/crew-kepler.webp';
const art = track => './assets/field-atlas/'+track.art+'.webp';
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const action = (type, text, cls='') => `<button type="button" data-pr="${type}" class="${cls}">${text}</button>`;
const count = (n,m) => `<bdi>${n} / ${m}</bdi>`;
const points = [[83,79],[52,85],[16,75],[21,48],[52,53],[84,45],[78,17],[48,20],[15,15]];
const path = 'M83 79 C73 78 66 85 52 85 S35 75 16 75 Q4 51 21 48 C33 45 39 53 52 53 S70 45 84 45 Q97 25 78 17 S64 20 48 20 S30 15 15 15';

function mapArt(track, index, stats) {
  const pin = (skill,i) => {
    const {level,due} = stats.byId[skill.id];
    const status = level === 3 ? 'שני כוכבים' : ['להתחלה','הצלחה עצמאית','עוד צעד לזכייה'][level];
    return `<button type="button" data-pin="${i}" aria-pressed="${i===index}" data-level="${level}"
      style="left:${points[i][0]}%;top:${points[i][1]}%" aria-label="${i+1}. ${skill.title}, ${status}${due?', לחזרה':''}">
      <b>${i+1}</b>${due?'<i>↻</i>':level===3?'<i>★</i>':''}<span>${skill.title}</span></button>`;
  };
  return `<div class="pr-land" style="--art:url(${art(track)})">
    <svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"><path d="${path}"/><path d="${path}"/></svg>
    ${track.skills.map(pin).join('')}</div>`;
}
const steps = ['דוגמה ותרגול','כבר פתרתי לבד','מתקרבת לשליטה','שני כוכבים'];

function board(q,step){
  return `<div class="pr-diagram"><svg viewBox="0 0 320 116" dir="ltr" direction="ltr" aria-hidden="true">${q.art(step)}</svg></div>`;
}
function progress(draft) {
  return `<div class="pr-meter" aria-hidden="true">${draft.items.map((item,i)=>{
    const res=draft.results[i];
    const label = item.mode==='demo'?'✦':res?.correct?'✓':res?'↻':i+1;
    return `<i data-result="${res?item.mode==='demo'?'demo':res.correct?'ok':'try':i===draft.index?'now':''}">${label}</i>`;
  }).join('')}</div>`;
}
function keypad(unit) {
  const keys = ['1','2','3','4','5','6','7','8','9','.','0','−'];
  const label = {'.':'נקודה עשרונית','−':'החלפת סימן'};
  return `<div class="pr-pad"><div class="pr-readout">
    <output dir="ltr" aria-live="polite" aria-label="התשובה שלי">?</output><span>${escape(unit)}</span>
    <button type="button" data-key="erase" aria-label="מחיקת ספרה">⌫</button></div>
    <div class="pr-keys" dir="ltr">${keys.map(key=>`<button type="button" data-key="${key}" aria-label="${label[key]||key}">${key}</button>`).join('')}</div>
    <button type="button" class="pr-primary" data-pr="check" disabled>בדיקה</button></div>`;
}
export function changeAnswer(value, key) {
  if (key==='erase') return value.slice(0,-1);
  if (key==='−') return value.startsWith('-')?value.slice(1):'-'+value;
  if (key==='.') return value.includes('.')?value:/^-?$/.test(value)?value+'0.':value+'.';
  if (!/^\d$/.test(key)) return value;
  const next = (/^-?0$/.test(value)?value.slice(0,-1):value)+key;
  return /^-?\d{1,5}(?:\.\d{0,2})?$/.test(next)?next:value;
}
// A percent sign belongs to its number, and a column number is the answer's name
// rather than its unit. Every other unit is a word that follows the number.
export function mistake({unit,answer},wrote) {
  const amount = n => `<bdi dir="ltr">${signed(n)}${unit==='%'?'%':''}</bdi>`;
  return `כתבת ${amount(wrote)} · `+(unit.startsWith('מספר ') ? `${unit} הוא ${amount(answer)}`
    : `הפתרון הוא ${amount(answer)}${unit==='%'?'':' '+escape(unit)}`);
}
function solution(q,r,demo,hasLab=false,earned=false) {
  const heading = demo?'כך פותרים':r.correct?'נכון!':'הפעם זה לא התאים';
  const trap = !r.correct && r.answer===q.trap?.value && q.trap.why;
  return `<div class="pr-explain" data-right="${demo||r.correct}">
    <div class="pr-method"><h3>${heading}</h3>
    ${earned?'<span class="pr-earned" role="status">★ ★ שני כוכבים!</span>':''}
    ${hasLab?action('lab','מה יקרה אם…?','pr-test'):''}</div>
    ${demo||r.correct?'':`<div class="pr-mistake">${mistake(q,r.answer)}</div>`}
    ${trap?`<p class="pr-trap">${escape(trap)}</p>`:''}
    <p>${escape(q.work)}</p>
    <bdi class="pr-equation" dir="ltr">${escape(q.equation)}</bdi>
  </div>`;
}

export function mountPractice(root,api) {
  let gone=false, working=false, earned=false, reached=false, lab, solvedLab, atGoal, value='', detail='', requested, refreshPending=false;
  let stats=practiceOverview(ids), draft=stats.draft;
  let mini, frameIndex=0;
  const wanted = byId[api.path[1]] || byId[draft?.items[draft.index]?.skill] ||
    skills.find(s=>stats.byId[s.id].due) || skills.find(s=>!stats.byId[s.id].level) || skills[0];
  let tab=tracks.findIndex(t=>t.skills.includes(wanted)), pin=tracks[tab].skills.indexOf(wanted);
  let playing=Boolean(draft && api.path[1]==='resume');
  const image=`<img class="pr-owl" alt="" src="${portrait}">`;
  const node=s=>root.querySelector(s);
  const introductions = new Set();
  function say(key, words='',id=key,auto=true) {
    const reply = key==='correct'?'reply-kepler-right':key==='missed'?'reply-kepler-miss':'';
    const recorded=reply && window.AstroVoiceLines?.[reply]?.src ? reply : 'practice-'+key;
    const text=window.AstroVoiceLines?.[recorded]?.text||instructions[key]||byId[key]?.intro||'';
    api.setNarration({speaker:'kepler',id:'practice-'+id,recordingId:recorded,exactOnly:true,text,spokenAfter:words,auto});
  }
  function home(){
    const track=tracks[tab], skill=track.skills[pin], state=stats.byId[skill.id];
    const topics=tracks.map((t,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">
      <span>${t.name}</span><small>${count(t.skills.filter(s=>stats.byId[s.id].level===3).length,t.skills.length)}</small>
      </button>`).join('');
    const partial=Boolean(draft);
    const banner=partial
      ? action('resume',draft.index>=draft.items.length?'לסיכום האימון':`להמשיך · ${count(draft.index+1,draft.items.length)}`,'pr-primary')
      : action('mix','אימון מעורב'+(stats.due?' · '+stats.due+' לחזרה':''),'pr-mix');
    const earn=steps[state.level];
    const review=state.next?.split('-').slice(1).reverse().join('/');
    const caption=state.due?'כדאי לחזור היום':review?earn+' · חזרה ב־<bdi dir="ltr">'+review+'</bdi>':earn;
    return `<section class="pr-hub">
      <header class="pr-bar"><a href="#five">→ לשביל</a><h1 tabindex="-1">מגרש האימונים</h1>
        ${action('levels',`★ ${stats.mastered*2}<span> · איך צוברים?</span>`,'pr-stars')}</header>
      <nav aria-label="מסלולי אימון" class="pr-tracks">${topics}</nav>
      <div class="pr-body">${mapArt(track,pin,stats)}
      <div class="pr-story">
        <div class="pr-pitch"><small>${track.full} · ${pin+1} מתוך ${track.skills.length}</small>
          <h2>${skill.title}</h2>${image}<p>${escape(skill.intro)}</p>
          <div class="pr-status"><span class="pr-pips" aria-hidden="true">${[1,2,3].map(n=>`<i data-on="${n<=state.level}"></i>`).join('')}</span>${caption}</div></div>
        <div class="pr-launch">
          ${partial?banner:''}
          ${action('focus',partial?'אימון חדש בנושא':'להתאמן בנושא',partial?'pr-mix':'pr-primary')}
          ${partial?action('mix','אימון מעורב','pr-link'):banner}
        </div>
      </div></div></section>`;
  }
  function task(){
    const item=draft.items[draft.index], res=draft.results[draft.index];
    const skill=byId[item.skill], q=skill.make(item.context,item.variant);
    const demo=item.mode==='demo', guided=item.mode==='guided';
    const clue = !demo && (guided||draft.hint);
    const step = res?2:clue?1:0;
    const next=draft.items[draft.index+1];
    let panel;
    if (res) {
      const proceed = next ? action('next',next.mode==='demo'?'לדוגמה הבאה ←':'לחידה הבאה ←','pr-primary')
        : '<div class="pr-method">'+action('again','עוד סיבוב ←','pr-primary')+action('next','לסיכום','pr-link')+'</div>';
      panel=solution(q,res,demo,!!practiceLab(item,q),earned)+proceed;
    }
    else if (demo) panel=`<div class="pr-demo">${image}<p>${escape(lookFor[item.skill])}</p></div>`+action('solve','איך פותרים?','pr-primary');
    else panel=keypad(q.unit);
    return `<section class="pr-task" data-solved="${!!res}" data-mode="${item.mode}">
      <header class="pr-bar">${action('map','→ למפה')}<h1 tabindex="-1">${skill.title}</h1>${progress(draft)}</header>
      <div class="pr-play">
        <div class="pr-problem"><div class="pr-label"><b>${demo?'דוגמה':'חידה'}</b><small>${count(draft.index+1,draft.items.length)}</small>
        ${action('steps','דוגמה קטנה','pr-small')}
        ${!res&&!demo?action(clue?'example':'hint',clue?'דוגמה פתורה':'רמז','pr-hint'):''}</div>
        <h2>${escape(q.question)}</h2>
        ${board(q,step)}
        ${!res&&clue?`<p class="pr-clue"><strong>רמז</strong> ${escape(q.hint)}</p>`:''}</div>
        <div class="pr-answer">${panel}</div></div></section>`;
  }
  function summary(){
    const done=draft.results.filter(r=>r.correct).length;
    const questions=draft.items.filter(item=>item.mode!=='demo').length;
    const series=draft.items.map((s,i)=>{
      const r=draft.results[i], demo=s.mode==='demo';
      return `<li><b>${demo?'✦':r.correct?'✓':'↻'}</b>${byId[s.skill].title}<span>${demo?'דוגמה':!r.correct?'לחזרה':r.hint?'עם רמז':'נפתרה'}</span></li>`;
    }).join('');
    return `<section class="pr-end">${image}<div><h1 tabindex="-1">סיום האימון</h1>
      <p>${done?'חידות שפתרת · '+count(done,questions):'התרגול נשמר. אפשר לנסות שוב עם מספרים חדשים.'}</p></div>
      <ol>${series}</ol>
      <div class="pr-launch">${action('again','עוד אימון','pr-primary')}${action('done','למפת האימונים','pr-mix')}</div></section>`;
  }
  function model(){
    const item=draft.items[draft.index], q=byId[item.skill].make(item.context,item.variant);
    lab=practiceLab(item,q);solvedLab=false; atGoal=false;
    return `<section class="pr-experiment">
      <header class="pr-bar">${action('return','→ לפתרון')}<h1 tabindex="-1">${lab.title}</h1></header>
      <div class="pr-lab-body">
        <div class="pr-figure"><div class="pr-legend">${escape(lab.legend)}</div><svg role="img" aria-label="${lab.title}" viewBox="0 0 320 116" dir="ltr" direction="ltr"></svg>
          <bdi class="pr-equality" dir="ltr"></bdi></div>
        <div class="pr-lab-tools"><h2>${lab.task}</h2>
          <label for="pr-control">${lab.label}<b class="pr-amount"></b></label>
          <input dir="ltr" type="range" id="pr-control" min="${lab.min}" max="${lab.max}" value="${lab.start}">
          <p role="status" class="pr-reading"></p>
          ${action('return','חזרה לפתרון','pr-primary')}</div>
      </div></section>`;
  }
  function adjust(eventFromPlayer){
    const input=node('#pr-control');
    if (!input) return;
    const current=lab.at(input.valueAsNumber);
    node('.pr-figure svg').innerHTML=current.art;
    node('.pr-experiment').dataset.ok=current.ok;
    node('.pr-equality').textContent=current.equation;
    node('.pr-amount').textContent=current.amount;
    input.setAttribute('aria-valuetext',current.amount+'. '+current.equation);
    node('.pr-reading').textContent=current.note;
    const wasAtGoal=atGoal;
    atGoal=current.ok;
    if (current.ok && !solvedLab && eventFromPlayer) {
      solvedLab=true;
      say(lab.cue || 'even-'+draft.items[draft.index].skill);
    } else if (!current.ok && wasAtGoal && solvedLab) {
      api.stopNarration?.();
    }
  }
  function smallSteps(){
    const stage=mini.steps[frameIndex];
    const label=byId[draft.items[draft.index].skill].title;
    return `<section class="pr-steps">
      <header class="pr-bar">${action('close-steps','→ לחידה')}<h1 tabindex="-1">דוגמה קטנה</h1><small>${count(frameIndex+1,mini.steps.length)}</small></header>
      <div class="pr-scene">
        <div class="pr-scene-art"><svg viewBox="0 0 320 116" direction="ltr" role="img" aria-label="${escape(stage.body)}">${stage.art}</svg>
        <bdi dir="ltr">${escape(stage.equation)}</bdi></div>
        <div class="pr-scene-copy">
          <h2>${escape(label)}</h2>
          <p aria-live="polite">${escape(stage.body)}</p>
          <div class="pr-controls">${stage.action?action('advance-step',stage.action,'pr-primary'):action('close-steps','חזרה לחידה','pr-primary')}
          ${frameIndex?action('back-step','לצעד הקודם','pr-link'):''}</div>
        </div>
      </div></section>`;
  }
  // The drawing board is wide, and a small example uses only part of it. Zoom
  // to what all the steps draw together, so nothing jumps between them.
  function enlarge(){
    const svg=node('.pr-scene-art svg'), shown=svg?.innerHTML;
    if (!svg) return;
    svg.innerHTML=mini.steps.map(s=>s.art).join('');
    const {x,y,width,height}=svg.getBBox();
    svg.innerHTML=shown;
    if (!width || !height) return;
    const wide=Math.max(width+16,150), tall=Math.max(height+16,54);
    svg.setAttribute('viewBox',[x+width/2-wide/2,y+height/2-tall/2,wide,tall].map(n=>n.toFixed(1)).join(' '));
  }
  function closeSteps(){
    detail='';render('[data-pr=steps]',false,false,true);
  }
  function sheet(){
    if (detail==='steps') return smallSteps();
    if (detail==='lab') return model();
    if (detail==='example') {
      const s=byId[draft.items[draft.index].skill], q=s.make(0,0);
      return `<section class="pr-task" data-mode="demo" data-solved="true">
        <header class="pr-bar">${action('return','→ לחידה')}<h1 tabindex="-1">דוגמה פתורה</h1></header>
        <div class="pr-play"><div class="pr-problem"><h2>${escape(q.question)}</h2>${board(q,2)}</div>
        <div class="pr-answer">${solution(q,{},true)}${action('return','עכשיו אנסה','pr-primary')}</div></div></section>`;
    }
    const levels=detail==='levels';
    return `<section class="pr-end">${image}<div><h1 tabindex="-1">${levels?'איך צוברים כוכבים?':'להחליף אימון?'}</h1>
      <p>${instructions[detail]}</p></div>
      ${levels?`<p>↻ מסמן נושא שכדאי לחזור אליו. הכוכבים שכבר הרווחת נשארים גם אם טעית בחזרה.</p>`:''}
      <div class="pr-launch">${levels?'':action('resume','להמשיך מאותה נקודה','pr-primary')+action('confirm','להתחיל אימון חדש','pr-mix')}
      ${action('return','חזרה למפה',levels?'pr-primary':'pr-link')}</div></section>`;
  }
  function talk(intro,returning=false){
    if (detail==='steps'){
      const stage=mini.steps[frameIndex];
      const cue=['small-open','small-move','small-finish'][frameIndex];
      const auto=!introductions.has(cue);
      introductions.add(cue);
      return say(cue,spokenMath(stage.body+' '+stage.equation),cue+'-'+draft.id+'-'+draft.index,auto);
    }
    if (detail==='lab') return say('lab-'+draft.items[draft.index].skill);
    if (detail && detail!=='example') return say(detail);
    if (!playing) return say(intro&&!byId[api.path[1]]?'map':tracks[tab].skills[pin].id);
    const item=draft.items[draft.index];
    if (!item) return say('summary');
    const r=draft.results[draft.index];
    if (detail) {
      const key='practice-'+item.skill;
      return api.setNarration({speaker:'kepler',id:key+'-example',recordingId:key+'-demo',afterId:key+'-solve',exactOnly:true});
    }
    if (item.mode==='demo') {
      const key=item.skill+(r?'-solve':'-demo');
      return say(key,'',key,!returning);
    }
    const q=byId[item.skill].make(item.context,item.variant);
    const line = earned?'earned':reached?'later':r ? (r.correct ? 'correct' : 'missed') :
      item.mode==='guided'?'guided':draft.hint?'clue':'solo';
    const why = !r?.correct && q.trap && r?.answer===q.trap.value ? q.trap.why+' ' : '';
    const words = r ? why+q.work+' '+q.equation : q.question+(draft.hint?' '+q.hint:'');
    // Keep the current prompt available for replay. Do not repeat the same
    // keypad instructions at every new set of numbers or after closing help.
    const introId = item.skill+'-'+line;
    const auto = !returning && (!!r || !introductions.has(introId));
    if (!r) introductions.add(introId);
    say(line, spokenMath(words),line+'-'+draft.id+'-'+draft.index,auto);
  }
  function syncInput(){
    if (!node('.pr-pad')) return;
    node('output').textContent=value.replace('-','−')||'?';
    node('[data-pr=check]').disabled=!/^-?\d+(\.\d+)?$/.test(value);
  }
  // On a short phone the explanation and the question stay a single tap apart.
  // Only move a block to its own page if measuring the real text requires it.
  function fit(){
    const page=node('.pr-task');
    if (!page) return;
    const before=page.dataset.compact;
    delete page.dataset.compact;
    page.removeAttribute('data-recall');
    node('.pr-toggle')?.remove();
    const tooTall=()=>['.pr-problem','.pr-answer'].some(s=>{
      const panel=node(s), bounds=panel.getBoundingClientRect();
      const blocks=[...panel.children].map(el=>el.getBoundingClientRect()).filter(b=>b.height);
      return panel.scrollHeight>panel.clientHeight+1 ||
        blocks.some(b=>b.top<bounds.top+2 || b.bottom>bounds.bottom-2);
    });
    const result=page.dataset.solved==='true', mode=page.dataset.mode;
    const smallPad = page.clientWidth<=440 && page.clientHeight<625 && !result && mode!=='demo';
    // The short portrait keypad needs its own screen even if a just-rotated
    // WebKit still reports the old, side-by-side text measurements.
    if (!smallPad && !tooTall()) return;
    if (mode==='demo'&&!result) {page.dataset.compact='example';return;}
    page.dataset.compact=before && ['question','input','feedback'].includes(before)?before:result?'feedback':'question';
    const recall=()=>{
      page.toggleAttribute('data-recall',page.dataset.compact!=='question');
      if (page.dataset.compact!=='question' && tooTall()) page.removeAttribute('data-recall');
    };
    recall();
    const toggle=document.createElement('button');
    toggle.type='button'; toggle.className='pr-toggle';
    const update=()=>{
      const first=page.dataset.compact==='question';
      toggle.textContent=first?(result?'לפתרון ←':'לתשובה ←'):'→ לחידה';
    };
    update();
    toggle.onclick=()=>{
      page.dataset.compact=page.dataset.compact==='question'?(result?'feedback':'input'):'question';
      recall();update();
    };
    node('.pr-bar').append(toggle);
  }
  function render(focus='h1',intro=false,quiet=false,returning=false){
    if (gone) return;
    root.innerHTML=`<div class="pr-room">${detail?sheet():!playing?home():draft.index<draft.items.length?task():summary()}</div>`;
    syncInput();
    if(detail==='lab') adjust();
    if(detail==='steps') enlarge();
    fit();
    node(focus)?.focus({preventScroll:true});
    if (!quiet) talk(intro,returning);
  }
  function back(){
    const current=draft?.items[draft.index]||draft?.items.at(-1);
    if (current) {
      tab=tracks.findIndex(t=>t.skills.includes(byId[current.skill]));
      pin=tracks[tab].skills.indexOf(byId[current.skill]);
    }
    playing=false; earned=reached=false; detail=''; value='';
    if (api.path[1]==='resume') location.replace('#five/practice');
    else render('h1',true);
  }
  async function write(action, arg){
    if (working || gone) return;
    working=true;
    try {
      const previous=value;
      const changed=action==='start' ? await startPractice(ids,arg)
        : action==='again' ? await startPractice(ids,draft.focus,draft) : await practiceAction(draft,action,arg);
      if (gone) return;
      const skill=draft?.items[draft.index]?.skill;
      const earlier=stats.byId[skill]?.level;
      stats=practiceOverview(ids); draft=changed||stats.draft;
      const level=stats.byId[skill]?.level;
      earned=action==='answer' && earlier<3 && level===3;
      reached=action==='answer' && earlier<2 && level===2 && stats.byId[skill].days===1;
      detail=''; value=action==='hint'?previous:'';
      if (!draft) return back();
      playing=true;
      render();
    } catch(error){
      if (!gone) {
        console.error('Could not save practice',error);
        stats=practiceOverview(ids);draft=stats.draft;
        playing=false;detail='';
        root.innerHTML='<div class="pr-room"><div class="pr-end"><p>האימון לא נשמר. נחזור אל מה ששמור בחשבון.</p>'+actionBack+'</div></div>';
      }
    } finally {
      working=false;
      if (refreshPending) refresh();
    }
  }
  const actionBack=action('return','חזרה למפה','pr-primary');
  function open(focus=null){
    if (draft && draft.index<draft.items.length) {
      if (draft.focus===focus) {playing=true;render();return;}
      requested=focus;detail='replace';render();
    } else write('start',focus);
  }
  function check(){
    if (!node('[data-pr=check]:enabled')) return;
    const item=draft.items[draft.index];
    const puzzle=byId[item.skill].make(item.context,item.variant);
    write('answer',{answer:Number(value),correct:Number(value)===puzzle.answer});
  }
  function click(event){
    if (gone||working) return;
    const b=event.target.closest('button');
    if (!b||!root.contains(b)) return;
    if (b.dataset.tab!==undefined) {
      tab=Number(b.dataset.tab);
      const t=tracks[tab];
      const next=t.skills.find(s=>stats.byId[s.id].due)||t.skills.find(s=>!stats.byId[s.id].level)||t.skills[0];
      pin=t.skills.indexOf(next);
      render('[data-tab="'+tab+'"]');return;
    }
    if (b.dataset.pin!==undefined){
      pin=Number(b.dataset.pin);
      render('[data-pin="'+pin+'"]');return;
    }
    if (b.dataset.key!==undefined) {
      value=changeAnswer(value,b.dataset.key);
      syncInput();return;
    }
    if (b.dataset.pr==='lab') earned=reached=false;
    switch (b.dataset.pr){
      case 'steps': {
        const item=draft.items[draft.index];
        const q=byId[item.skill].make(item.context,item.variant);
        mini=smallExample(item.skill,q.answer);
        detail='steps'; frameIndex=0; render();break;
      }
      case 'advance-step':frameIndex++;render('h1');break;
      case 'back-step':frameIndex--;render('h1');break;
      case 'close-steps':closeSteps();break;
      case 'lab':case 'levels':case 'example': detail=b.dataset.pr; render();break;
      case 'return':detail=''; render(); break;
      case 'focus':open(tracks[tab].skills[pin].id);break;
      case 'mix':open();break;
      case 'confirm':write('start',requested);break;
      case 'map':back();break;
      case 'resume':detail='';playing=true;value='';render();break;
      case 'solve':write('answer',null);break;
      case 'check':check();break;
      case 'hint':write('hint');break;
      case 'again':write('again');break;
      case 'done':write('next');break;
      case 'next':write('next');break;
    }
  }
  function keydown(e){
    if (working||gone||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||document.querySelector('dialog[open]')) return;
    if (e.key==='Escape'&&detail==='steps'){e.preventDefault();closeSteps();return;}
    if (e.key==='Escape'&&detail){e.preventDefault();detail='';render();return;}
    if (!node('.pr-pad')||!root.contains(e.target)&&e.target!==document.body) return;
    if (/^\d$/.test(e.key)||['Backspace','.',',','-'].includes(e.key)) {
      e.preventDefault();
      if (node('.pr-task').dataset.compact==='question') node('.pr-toggle').click();
      value=changeAnswer(value,({Backspace:'erase',',':'.','-':'−'})[e.key]||e.key);
      syncInput();
      node('.pr-readout output').tabIndex=-1;
      node('output').focus({preventScroll:true});
    } else if (e.key==='Enter'&&!e.target.closest('button,a')) {
      e.preventDefault();check();
    }
  }
  function refresh(){
    if (gone) return;
    if (working){refreshPending=true;return;}
    refreshPending=false;
    const next=practiceOverview(ids);
    if (JSON.stringify(next)===JSON.stringify(stats)) return;
    const same=JSON.stringify(draft)===JSON.stringify(next.draft);
    stats=next;draft=stats.draft;
    if (playing&&same) return;
    if (!same) {detail=''; value=''; earned=reached=false;}
    if (!draft) playing=false;
    render('h1',false,same);
  }
  // Safari can recalculate the container queries one frame after rotation.
  // Measure the final flex positions too, including negative overflow above a clue.
  let frame, settle;
  function measure(){
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    frame=requestAnimationFrame(fit);
    settle=setTimeout(fit,240);
  }
  const ro=new ResizeObserver(measure);
  window.addEventListener('resize',measure);
  ro.observe(root);
  root.addEventListener('input',adjust);
  root.addEventListener('click',click);
  document.addEventListener('keydown',keydown);
  render('h1',true);
  document.fonts.ready.then(()=>{if (!gone) fit();});
  const dispose=()=>{
    gone=true;ro.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    window.removeEventListener('resize',measure);
    root.removeEventListener('input',adjust);
    root.removeEventListener('click',click);
    document.removeEventListener('keydown',keydown);
  };
  dispose.refreshProgress=refresh;
  return dispose;
}
