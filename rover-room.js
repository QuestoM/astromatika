import { missions, missionAt, execute, directions, commands } from './rover-model.js';
import { field, drawStep, projection, robot, channels } from './rover-art.js';
import { roverPrompts } from './rover-prompts.js';
import { stageState, updateStage, report } from './workshop-progress.js';
import { icon } from './icons.js';

// Persisted command indexes must stay stable across updates and devices.
const op = 'FLRJSG';
const strokes = {
  F:'M15 26V4M6 13l9-9 9 9',
  L:'M24 25v-8q0-7-7-7H5M11 4l-6 6 6 6',
  R:'M6 25v-8q0-7 7-7h12M19 4l6 6-6 6',
  J:'M3 23Q4 -10 26 18M18 18H26V10M13 24H17',
  S:'M4 4V26H26V4H4M15 21V9M10 14L15 9L20 14',
  G:'M8 24L17 15L8 6M16 24L25 15L16 6M4 15H9',
};
const glyph = cmd => `<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="${strokes[cmd]}"/></svg>`;
const counter = (i,n) => `<bdi dir="ltr">${i} / ${n}</bdi>`;
const band = n => Math.floor((n-1)/4);
const bar = (index,stars) => [1,2,3,4].map(n=>stars.includes(4*index+n));
const pips = lights => `<span class="rv-lights" aria-label="${lights.filter(Boolean).length} מתוך ארבעה כוכבים">${lights.map(on=>on?'<i>★</i>':'<i>☆</i>').join('')}</span>`;
function program(board,draft) {
  if (!draft.length) return {code:board.broken, times:board.broken?board.times:1};
  const code = draft.slice(1,board.limit+1).map(i=>op[i]).filter(c=>board.moves.includes(c)).join('');
  return {code,times:board.repeat?draft[0]:1};
}

function instruction(b,live) {
  if (b.level===1) return live ? 'הוסיפי צעד לכל משבצת. כשהרובוט הכחול בטבעת, לחצי על הפעלה.' :
    'הוסיפי צעד לכל משבצת עד טבעת הזהב. לחצי על הפעלה.';
  if (b.broken) return 'הפעילי ומצאי צעד מיותר. לחצי עליו למחיקה. '+(b.gems.length?'אספי את הגבישים בדרך לטבעת.':'הגיעי לטבעת הזהב.');
  if (b.prompt==='jump') return 'קפיצה מדלגת מעל משבצת אחת. אספי את הגבישים בדרך לטבעת.';
  if (b.prompt==='jumploop') return 'קפצי מעל סלעים בדרך לגבישים ולטבעת. כמה חזרות צריך בלולאה?';
  if (b.prompt==='sign') return '״כיוון״ פונה רק לפי חץ מתחת לרובוט. אספי את הגבישים בדרך לטבעת.';
  if (b.prompt==='signloop') return 'בכל חזרה ״כיוון״ מסובב רק על חץ. תכנני דרך לגבישים ולטבעת.';
  if (b.prompt==='glide') return 'גלישה נעצרת לפני סלע או בקצה. '+(b.repeat?'מצאי דרך חוזרת לגבישים ולטבעת.':'אספי את הגבישים בדרך לטבעת.');
  if (b.prompt==='mix') return 'גלישה, חץ וקפיצה. איזה קטע חוזר יאסוף את הגבישים ויביא אותך לטבעת?';
  if (b.repeat) return 'הלולאה חוזרת על כל הפקודות. '+(b.gems.length?'אספי את הגבישים והגיעי לטבעת.':'הגיעי לטבעת הזהב.');
  if (b.gems.length) return 'אספי את כל הגבישים בדרך לטבעת הזהב. עקפי את הסלעים.';
  return 'המשולש מראה לאן הרובוט פונה. סובבי אותו במקום והתקדמי עד טבעת הזהב.';
}

function outcome(b, verdict) {
  const {result,frames}=verdict;
  const reason = {
    blocked:'הצעד המסומן חסום. לאן המשולש פונה לפניו?',
    short:'הרובוט עצר מחוץ לתחנה. בדקי את הכיוון ואת מספר הצעדים.',
    missing:'הגעת לתחנה. נשאר גביש כחול בדרך. איך תעברי גם דרכו?',
    landing:'אין מקום לנחיתה. האם המשבצת השנייה פנויה?',
    skipped:'קפצת מעל גביש! נסי לעבור במשבצת שלו או לנחות עליה.',
    ignore:'אין חץ מתחת לרובוט, ולכן הוא לא הסתובב. איפה יש חץ?',
    stalled:'הגלישה נעצרה מיד. האם הדרך מול המשולש פנויה?',
  };
  if (result!=='ok') return reason[result];
  const tail=frames.at(-1);
  const jumps=frames.filter(f=>f.cmd==='J').length;
  const distance=frames.filter(f=>f.cmd==='F' || f.distance).length+2*jumps;
  const travel=distance===1?'משבצת אחת':distance+' משבצות';
  if (tail.lap>1) return `${tail.i?'בכל חזרה '+(tail.i+1)+' פקודות':'בכל חזרה פקודה אחת'}, ${tail.lap} חזרות. יחד עברת ${travel} עד התחנה.`;
  if (frames.some(f=>f.cmd==='G')) return 'הרובוט גלש כל עוד הדרך הייתה פנויה ועבר בסך הכול '+travel+'.';
  if (frames.some(f=>f.cmd==='S')) return 'הרובוט קרא את החץ רק כשהגיע לפקודת ״כיוון״. המסלול הושלם!';
  if (jumps) return `כל קפיצה שווה שני צעדים. עברת בסך הכול ${travel}.`;
  if (b.broken) return 'תיקנת את התוכנית! עכשיו הרובוט עוצר בדיוק בתחנה.';
  if (b.gems.length) return 'עברת דרך כל הגבישים והבאת את האנרגיה לתחנה!';
  return b.level===1?'כל צעד קידם את הרובוט במשבצת אחת עד התחנה.':'הפנייה שינתה את הכיוון. הצעדים הובילו את הרובוט לתחנה.';
}

function reading(frame, board) {
  const prefix=(board.repeat?'חזרה '+frame.lap+' · ':'')+'פקודה '+(frame.i+1)+' · ';
  if(frame.blocked) return prefix+commands[frame.cmd]+' · הדרך חסומה';
  if(frame.cmd==='S') return prefix+(frame.arrow?'יש חץ · פונה '+directions[frame.d]:'אין חץ · בלי שינוי');
  if(frame.cmd==='G') return prefix+'גלישה · '+(frame.distance===1?'צעד אחד':frame.distance+' צעדים');
  return prefix+commands[frame.cmd]+' · פונה '+directions[frame.d];
}


// The first board is guided. On independent boards only a demo or a failed
// user-authored program reveals guidance; watching the original bug is safe.
function hint(b,code,times,inspected) {
  if (code && execute(b,code,times).result==='ok') return ['run','התוכנית מוכנה. לחצי על הפעלה.'];
  if (b.broken && code===b.broken && !inspected) return ['run','הפעילי ובדקי היכן הרובוט סוטה מהדרך.'];
  if (!b.code.startsWith(code)) {
    const extra = [...code].findIndex((_,i)=>code.slice(0,i)+code.slice(i+1)===b.code);
    const index = extra<0?code.length-1:extra;
    return ['slot'+index,'לחצי על פקודה '+(index+1)+' כדי למחוק אותה.'];
  }
  if (code!==b.code) {
    const cmd = b.code[code.length];
    return [cmd,'הוסיפי את הפקודה ״'+commands[cmd]+'״.'];
  }
  if (times!==b.times) return ['loop','לחצי על הלולאה עד שיופיע המספר '+b.times+'.'];
  return ['run','התוכנית מוכנה. לחצי על הפעלה.'];
}

export function mountRover(panel,api) {
  const ctl = new AbortController();
  const {signal} = ctl;
  const $ = selector => panel.querySelector(selector);
  const data = () => report(api.load(),'rover');
  const byStage = api.path[0]==='levels';
  const requested = Number(api.path[0]);
  const progress = data();
  const level = missions[requested-1] ? requested : progress.last || missions.findIndex((_,i)=>!progress.stars.includes(i+1))+1 || 1;
  let state = byStage ? stageState(api.load(),level) : updateStage(api,level,'enter');
  let board, code, times, timer, animation, verdict, inspected, projected;
  // This display preference is local to the tab and never a progress event.
  const previewKey='rover.livePreview';
  let live=true;
  try {live=sessionStorage.getItem(previewKey)!=='off';} catch {}
  panel.classList.add('rv');

  function narrate(key) {
    // Roni's existing radio handoff acknowledges arrival without announcing
    // another star for a replayed route.
    const id = key==='arrival'?'typing-passed':'rover-'+key;
    const text = key==='arrival'?window.AstroVoiceLines?.[id]?.text:roverPrompts[key];
    api.setNarration({id,text,speaker:'roni',guideId:id,auto:true,exactOnly:true});
  }
  const index = band(level), channel=channels[index];
  const lights = () => bar(index,data().stars);
  const restored = () => lights().every(Boolean);
  function radio() {
    const stars=lights(), power=stars.filter(Boolean).length;
    $('.rv-crew').innerHTML=`${robot(index,state.solved || power===4)}
      <div><b>${channel.name}</b> ${pips(stars)}
        <span>${power===4?'השידור חזר!':power?channel.parts[power-1]:channel.wish}</span>
      </div>`;
  }
  function describeResult() {
    if (state.awarded && restored()) return 'signal'+index;
    if (state.done) return state.awarded?'star':'arrival';
    return state.assisted?'practice':'one';
  }
  function advance(primary) {
    const stars=data().stars;
    const pending=missions.map((_,i)=>(level+i)%missions.length+1).find(n=>!stars.includes(n));
    const style=primary?'rv-go':'rv-exit';
    if(!pending) return `<button data-rv="all" class="${style}">${primary?'לכל השידורים':'למפה'}</button>`;
    return `<a class="${style}" href="#rover/${pending}">לשלב ${pending} ${icon('left')}</a>`;
  }
  function init() {
    clearTimeout(timer);
    animation = null;
    inspected = false;
    projected = [];
    board = missionAt(level,state.seed);
    ({code,times}=program(board,state.draft));
    verdict = state.solved && code ? execute(board,code,times) : null;
    const moves = [...board.moves];
    panel.innerHTML=`<section class="rv-base" data-band="${index}" data-level="${level}">
      <header><a href="#home/skills/rover" class="rv-back" aria-label="חזרה לתכנות ותקשורת">${icon('right')}</a>
        <h1>הרובוט של רוני</h1>
        <button data-rv="levels" aria-label="בחירת שלב, שלב ${level} מתוך ${missions.length}">שלב ${level} ▾</button>
        <strong class="rv-stars"></strong>
      </header>
      <div class="rv-area">
        <div class="rv-sky">
          <div class="rv-link"><div class="rv-crew"></div>
          <button type="button" data-rv="preview" aria-label="תצוגה חיה של התוכנית" aria-pressed="${live}">
            <span aria-hidden="true"></span>תצוגה חיה</button>
          ${board.gems.length?`<span aria-label="גבישים שנאספו" class="rv-meter"><bdi dir="ltr" class="rv-cargo">0 / ${board.gems.length}</bdi><span class="rv-estimate" hidden></span></span>`:''}</div>
          <div class="rv-field">${field(board)}</div>
        </div>
        <div class="rv-controls">
          <div class="rv-copy" role="status" aria-live="polite" aria-atomic="true">
            <small></small><h2></h2><p></p>
          </div>
          <div class="rv-program">
            <div class="rv-status"></div>
            <span class="rv-spoken" role="status" aria-atomic="true"></span>
            <div class="rv-flex">
              <div class="rv-strip" role="group" aria-label="הפקודות לפי הסדר מימין לשמאל. לחצי על פקודה למחיקה"></div>
              ${board.repeat?'<button data-rv="loop">לולאה<bdi dir="ltr"></bdi></button>':''}
            </div>
          </div>
          <div class="rv-pad" dir="ltr">${moves.map(cmd=>`<button data-rv="${cmd}" data-op="${cmd}">${glyph(cmd)}${commands[cmd]}</button>`).join('')}</div>
          <div class="rv-actions"></div>
        </div>
      </div>
    </section>`;
    radio();
    update();
    if (verdict) drawStep(panel,board,verdict.frames,verdict.frames.length-1);
    if (byStage) levels();
    else narrate(state.solved?describeResult():live&&level===1&&state.seed===1?'launch':board.prompt);
  }
  function setCopy(topic,title,text) {
    // Rewriting an unchanged live region repeats the mission on each tap.
    for(const [tag,value] of [['small',topic],['h2',title],['p',text]]) {
      const el=$('.rv-copy '+tag);
      if(el.textContent!==value) el.textContent=value;
    }
  }

  function update(edited=false) {
    const {assisted,solved,done,hits} = state;
    const showing = !!animation;
    const demo = animation?.demo;
    const source = demo ? board.code : code;
    const laps = demo ? board.times : times;
    const bad = verdict && verdict.result!=='ok';
    let mark=-1;
    if (bad) {
      const last=verdict.frames.at(-1);
      const skipped=f=>board.gems.includes(f.over) && !last.picked.includes(f.over);
      mark=(verdict.result==='skipped'?verdict.frames.find(skipped):last).i;
    }
    const editing = !solved && !showing && !bad;
    const guide = assisted && editing && !done ? hint(board,code,times,inspected) : null;
    const preview = live && editing && code ? execute(board,code,times).frames : [];
    const end = preview.at(-1);
    projection(panel,board,preview,edited ? projected : null);
    projected=preview;
    const toggle=$('[data-rv=preview]');
    toggle.hidden=!editing;
    toggle.setAttribute('aria-pressed',String(live));
    if (board.gems.length) {
      const meter=$('.rv-meter'), estimate=$('.rv-estimate');
      meter.setAttribute('aria-label',end?'גבישים בתכנון':'גבישים שנאספו');
      $('.rv-cargo').hidden=!!end;
      estimate.hidden=!end;
      if (end) estimate.innerHTML='צפי '+counter(end.picked.length,board.gems.length);
    }
    const spoken = $('.rv-spoken');
    const position = end ? 'בתכנון, שורה '+(end.y+1)+' עמודה '+(end.x+1)+' משמאל. '+reading(end,board) : '';
    if(spoken.textContent!==position) spoken.textContent=position;
    const phase = done?'תרגול נוסף':assisted?'תרגול':'מסלול לכוכב';
    $('.rv-base').dataset.state = solved?'won':showing?'running':bad?'retry':'edit';
    $('.rv-stars').innerHTML='★ '+counter(hits,2);
    $('.rv-stars').setAttribute('aria-label',hits+' מתוך שני פתרונות עצמאיים לכוכב');
    $('.rv-strip').innerHTML = Array.from({length:board.limit},(_,i)=>{
      const cmd=source[i];
      return cmd ? `<button data-rv="slot${i}" data-index="${i}" data-op="${cmd}" aria-label="פקודה ${i+1}, ${commands[cmd]}${showing||solved?'':', לחצי למחיקה'}" ${showing||solved?'disabled':''} class="${mark===i?'rv-error':end?.blocked && end.i===i?'rv-obstacle':''}">${glyph(cmd)}</button>`
        : `<span aria-hidden="true">${i+1}</span>`;
    }).join('');
    if (board.repeat) {
      const loop = $('[data-rv=loop]');
      loop.disabled=solved||showing;
      loop.querySelector('bdi').textContent='×'+laps;
      loop.setAttribute('aria-label','לולאה, מספר החזרות על התוכנית '+laps+'. לחצי לשינוי');
    }
    for (const el of panel.querySelectorAll('.rv-pad button')) el.disabled=showing||solved;
    $('.rv-pad').hidden=solved;
    $('.rv-status').textContent=source?'למחיקה לחצי על פקודה':
      done?'תרגול נוסף · הכוכב שלך שמור':'הפקודות שלך מתחילות מימין';
    const action = $('.rv-actions');
    if (solved) {
      radio();
      const stageWon=state.awarded?'הכוכב שלך!':'הגעת לתחנה!';
      action.innerHTML=done
        ? advance(true)+`<button data-rv="next" class="rv-practice" aria-label="עוד תרגול במסלול חדש בשלב ${level}">עוד תרגול בשלב ${level}</button>`
        : `<button data-rv="next" class="rv-go">למסלול הבא ${icon('left')}</button>`;
      $('.rv-status').textContent=done?'הכוכב שמור. אפשר לנסות מסלול חדש.':hits?'עוד מסלול אחד לכוכב!':'התרגול הושלם. שני מסלולים לכוכב.';
      const reason = verdict?.result==='ok' ? outcome(board,verdict) :
        'השלמת את המסלול הזה. אפשר לתכנן מסלול חדש.';
      if (state.awarded && restored()) {
        setCopy('ארבעה כוכבים! השידור חזר',channel.name+' בשידור חי','״'+roverPrompts['signal'+index]+'״');
      } else setCopy(board.title,stageWon,reason);
    } else if (showing) {
      setCopy(board.title,demo?'כך זה עובד':'התוכנית פועלת','עקבי אחרי הפקודה המוארת ואחרי המשולש הכתום.');
      controls();
    } else {
      if (bad) setCopy(phase,verdict.result==='blocked'?'הדרך חסומה':'כמעט שם',outcome(board,verdict));
      else setCopy(phase,board.title,instruction(board,live));
      if (end?.blocked && guide?.[0]!=='run') {
        const lap = board.repeat?' בחזרה '+end.lap:'';
        $('.rv-status').textContent='הדרך חסומה בפקודה '+(end.i+1)+lap;
      } else if (guide) $('.rv-status').textContent=guide[1];
      else if (end) {
        const lap=board.repeat?' · חזרה '+end.lap:'';
        $('.rv-status').textContent='בתכנון'+lap+' · פונה '+directions[end.d];
      }
      action.innerHTML=`<button class="rv-go" data-rv="run" ${!code?'disabled':''}>▶ הפעלה</button>
        <button data-rv="demo" aria-label="${done?'הדגמה':'הדגמה, מעבירה את המסלול לתרגול בלי כוכב'}">${assisted||done?'הדגמה':'הדגמה לתרגול'}</button>
        ${done?advance(false):''}`;
    }
    $('.rv-point')?.classList.remove('rv-point');
    if (guide && (!end?.blocked || guide[0]==='run')) $('[data-rv="'+guide[0]+'"]')?.classList.add('rv-point');
  }

  function edit(sequence,count,focus) {
    if (sequence.length>board.limit) {
      $('.rv-status').textContent='אין עוד מקום. לחצי על פקודה למחיקה.';
      return;
    }
    const draft=[count,...[...sequence].map(c=>op.indexOf(c))];
    state=updateStage(api,level,'edit',state.seed,draft);
    if (state.seed!==board.seed || state.solved) {init();return;}
    code=sequence;
    times=count;
    verdict=null;
    drawStep(panel,board,[],-1);
    update(true);
    if (focus) ($('[data-rv="'+focus+'"]') || $('[data-rv=F]')).focus({preventScroll:true});
  }

  function stop() {
    clearTimeout(timer);
    animation=null;
    drawStep(panel,board,[],-1);
    update();
    api.stopNarration();
  }
  function controls() {
    const paused=animation.paused;
    $('.rv-actions').innerHTML=`<button data-rv="pause" class="rv-go">${paused?'▶ המשך':'Ⅱ השהיה'}</button>
      ${paused?'<button data-rv="back" aria-label="חזרה לתמונה הקודמת">→</button><button data-rv="step" aria-label="התקדמות לתמונה הבאה">←</button>':''}
      <button data-rv="stop">■ עצירה</button>`;
  }
  function inspect(index) {
    const {trace}=animation;
    const frame=trace.frames[index];
    animation.index=index;
    drawStep(panel,board,trace.frames,index);
    $('.rv-current')?.classList.remove('rv-current');
    if(frame) $('[data-index="'+frame.i+'"]').classList.add('rv-current');
    $('.rv-status').textContent=frame ? reading(frame,board) : 'נקודת ההתחלה · פונה '+directions[board.start.d];
    if(animation.paused) $('[data-rv=back]').disabled=index<0;
  }
  function tick() {
    if (!animation || signal.aborted) return;
    const {demo,trace,index}=animation;
    const i=index+1;
    const frame=trace.frames[i];
    if(frame) {
      inspect(i);
      if(!animation.paused)timer=setTimeout(tick,demo?730:frame.cmd==='G'?380:510);
    } else if(demo) {
      inspected=true;
      stop();
      $('[data-rv=F]').focus({preventScroll:true});
    } else {
      animation=null;
      verdict=trace;
      inspected=true;
      const old=stageState(api.load(),level);
      if (old.seed!==state.seed || old.draft.join()!==state.draft.join() || old.solved) {state=old;init();return;}
      if (trace.result==='ok') state=updateStage(api,level,'correct',state.seed,board.variant);
      update();
      narrate(state.solved?describeResult():trace.result);
      const focus=state.solved?'.rv-go':'.rv-point, .rv-error, [data-rv=F]';
      $(focus)?.focus({preventScroll:true});
    }
  }
  function run(demo) {
    const trace = execute(board,demo?board.code:code,demo?board.times:times);
    const original = !!board.broken && !state.draft.length;
    if (demo || (!original && trace.result!=='ok')) {
      state=updateStage(api,level,demo?'hint':'wrong',state.seed);
      if (state.seed!==board.seed || state.solved) {init();return;}
    }
    api.stopNarration();
    verdict=null;
    animation={demo,trace,index:-1,paused:false};
    drawStep(panel,board,[],-1);
    update();
    if (demo) narrate('demo');
    $('[data-rv=pause]').focus({preventScroll:true});
    timer=setTimeout(tick,demo?650:310);
  }
  function navigate(action) {
    if(action==='stop') {
      stop(); $('[data-rv=F]').focus({preventScroll:true});
    } else if(action==='pause'){
      clearTimeout(timer);
      animation.paused=!animation.paused;
      controls();
      inspect(animation.index);
      $('[data-rv=pause]').focus({preventScroll:true});
      if(!animation.paused)timer=setTimeout(tick,180);
    } else if(animation.paused && action==='step') tick();
    else if(animation.paused && action==='back') inspect(Math.max(-1,animation.index-1));
  }


  function levels(part=Math.floor((level-1)/12),returnTo) {
    if (animation) stop();
    const stats=data(),from=part*12,to=from+12;
    const panelView=$('.rv-levels') || document.createElement('section');
    panelView.className='rv-levels';
    const back=byStage?'<a href="#home/skills/rover">חזרה</a>':'<button data-rv="close">חזרה</button>';
    const current=level>from&&level<=to ? level : missions.findIndex((_,i)=>i>=from&&i<to&&!stats.stars.includes(i+1))+1 || from+1;
    const crew=channels.slice(part*3,part*3+3).map(({name,skill},index)=>{
      const i=index+part*3,lights=bar(i,stats.stars),on=lights.every(Boolean);
      const face=`${robot(i,on)}<div><b>${name}</b><small>${skill}</small>${on?'<span>▶ שידור</span>':pips(lights)}</div>`;
      return on ? `<button class="rv-station rv-on" aria-label="שידור חוזר של ${name}" data-rv="radio${i}">${face}</button>` :
        `<div class="rv-station">${face}</div>`;
    }).join('');
    panelView.innerHTML=`<header>${back}<h2>חילוץ בחלל</h2>
      <button data-rv="part${1-part}">${!part?'לשלבים <bdi>13–24</bdi> ←':'→ לשלבים <bdi>1–12</bdi>'}</button>
      <strong>★ ${counter(stats.done,missions.length)}</strong></header>
      <div class="rv-chart">
        <div class="rv-channels">${crew}</div>
        <div class="rv-level-list">${missions.slice(from,to).map((m,i)=>{
          const n=i+1+from, won=stats.stars.includes(n);
          const text=`<b>${n}</b><span>${m.title}</span>${won?'<i aria-label="הושלם">★</i>':''}`;
          const status=`aria-label="שלב ${n}, ${m.title}${won?', כוכב':''}" ${n===current?'aria-current="step"':''}${won?' data-restored':''}`;
          return n===level && !byStage ? `<button data-rv="close" ${status}>${text}</button>` : `<a href="#rover/${n}" ${status}>${text}</a>`;
        }).join('')}</div>
      </div>
      <p>${stats.done===missions.length?'כל הרובוטים חזרו! בחרי רובוט לשידור חוזר.':'ארבעה כוכבים בשורה מחזירים רובוט לשידור.'}</p>`;
    $('.rv-base').hidden=true;
    panel.append(panelView);
    narrate('levels');
    ($('[data-rv="radio'+returnTo+'"]') || $('[aria-current=step]')).focus({preventScroll:true});
  }

  function transmission(i) {
    if (!bar(i,data().stars).every(Boolean)) return;
    const sheet=$('.rv-levels');
    sheet.innerHTML=`<header><button data-rv="return${i}">חזרה לשלבים</button>
        <h2>${channels[i].name} בשידור חי</h2></header>
      <div class="rv-broadcast" data-index="${i}">${robot(i,true)}
        <blockquote>״${roverPrompts['signal'+i]}״</blockquote>
      </div>`;
    $('[data-rv="return'+i+'"]').focus({preventScroll:true});
    narrate('signal'+i);
  }
  function close() {
    if ($('.rv-broadcast')) {
      const i=Number($('.rv-broadcast').dataset.index);
      levels(Math.floor(i/3),i);
      return;
    }
    if (byStage) {location.hash='home/skills/rover';return;}
    $('.rv-levels')?.remove();
    $('.rv-base').hidden=false;
    api.stopNarration();
    if (state.solved) narrate(describeResult());
    else if (verdict) narrate(verdict.result);
    else narrate(board.prompt);
    $('[data-rv=levels]').focus({preventScroll:true});
  }
  function act(action) {
    if (action==='close'||action.startsWith('return')) {close();return;}
    if (action==='levels'||action==='all') {levels();return;}
    if (action==='part0'||action==='part1') {levels(Number(action.at(-1)));return;}
    if (action.startsWith('radio')) {transmission(Number(action.at(-1)));return;}
    if (animation) {navigate(action);return;}
    if (state.solved) {
      if (action==='next') {
        const nextVariant=(board.variant+1)%board.paths.length;
        state=updateStage(api,level,'next',state.seed,nextVariant);
        // #rover resumes the next unearned stage. Pin an optional replay
        // to its own route so a refresh restores this exact program.
        if (state.done && requested!==level) {
          location.replace('#rover/'+level);
          return;
        }
        init();
        $('[data-rv=F]').focus({preventScroll:true});
      }
      return;
    }
    if (action==='preview') {
      live=!live;
      try {sessionStorage.setItem(previewKey,live?'on':'off');} catch {}
      update();
      return;
    }
    if ((action==='run' && code) || action==='demo') run(action==='demo');
    else if (board.moves.includes(action)) edit(code+action,times,action);
    else if (action==='loop') edit(code,times%3+1,'loop');
    else if (action.startsWith('slot')) {
      const i=+action.slice(4);
      edit(code.slice(0,i)+code.slice(i+1),times,action);
    }
  }
  panel.addEventListener('click',e=>{
    const action=e.target.closest('[data-rv]')?.dataset.rv;
    if (action) act(action);
  },{signal});
  window.addEventListener('keydown',e=>{
    if (e.altKey||e.metaKey||e.ctrlKey||e.repeat||document.querySelector('dialog[open]')||
        !panel.contains(document.activeElement)&&document.activeElement!==document.body) return;
    const action=$('.rv-levels') ? (e.key==='Escape'?'close':'') :
      ({ArrowLeft:'L',ArrowRight:'R',ArrowUp:'F',j:'J',s:'S',g:'G',Backspace:'slot'+(code.length-1),Escape:'stop'})[e.key];
    if (!action || op.includes(action)&&!board.moves.includes(action) || action==='slot-1') return;
    e.preventDefault();
    act(action);
  },{signal});
  init();
  function dispose() {ctl.abort();clearTimeout(timer);}
  dispose.refreshProgress=()=>{
    const newer=stageState(api.load(),level);
    if (newer.seed!==state.seed || newer.draft.join()!==state.draft.join() ||
        ['solved','hits','assisted'].some(key=>newer[key]!==state[key])) {
      state=newer;init();
    }
  };
  return dispose;
}
