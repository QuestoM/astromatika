import { missions, missionAt, execute, directions, commands } from './rover-model.js';
import { field, drawStep, projection } from './rover-art.js';
import { roverPrompts } from './rover-prompts.js';
import { stageState, updateStage, report } from './workshop-progress.js';
import { icon } from './icons.js';

const op = 'FLR';
const glyph = cmd => `<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <path d="${cmd==='F'?'M15 26V4M6 13l9-9 9 9':cmd==='L'?'M24 25v-8q0-7-7-7H5M11 4l-6 6 6 6':'M6 25v-8q0-7 7-7h12M19 4l6 6-6 6'}"/></svg>`;
const counter = (i,n) => `<bdi dir="ltr">${i} / ${n}</bdi>`;

function program(board,draft) {
  // Missing drafts on a debugging level mean the original transmission.
  // An empty user program still has a first element (its loop count).
  if (!draft.length) return {code:board.broken, times:board.broken?board.times:1};
  const code = draft.slice(1,board.limit+1).map(i=>op[i]).join('');
  return {code:board.level===1 ? code.replace(/[^F]/g,'') : code,times:board.level>=8?draft[0]:1};
}

function instruction(b) {
  const cargo = b.gems.length ? 'אספי את כל הגבישים והגיעי לטבעת הזהב.' : 'הגיעי לטבעת הזהב.';
  if (b.level===1) return 'הוסיפי צעד לכל משבצת עד טבעת הזהב. לחצי על הפעלה.';
  if (b.broken) return 'הפעילי, מצאי פקודה מיותרת ולחצי עליה למחיקה. '+cargo;
  if (b.level>=8) return 'לחצי על הלולאה כדי לחזור על כל הפקודות. '+cargo;
  if (b.gems.length) return cargo+' תכנני דרך שעוקפת את הסלעים.';
  return 'המשולש מראה לאן הרובוט פונה. סובבי אותו במקום והתקדמי בצעדים עד טבעת הזהב.';
}

function outcome(b, result, tail) {
  const reason = {
    blocked:'הצעד המסומן חסום. בדקי לאן המשולש פונה לפניו.',
    short:'הרובוט עצר מחוץ לתחנה. בדקי את הכיוון ואת מספר הצעדים.',
    missing:'הגעת לתחנה. נשאר גביש כחול בדרך. איך תעברי גם דרכו?',
  };
  if (result!=='ok') return reason[result]+' לחיצה על פקודה מוחקת אותה.';
  if (b.level>=8) return 'הלולאה חזרה על '+(tail.i+1)+' פקודות והפעילה בסך הכול '+((tail.i+1)*tail.lap)+' פקודות עד התחנה.';
  if (b.gems.length) return 'עברת דרך כל הגבישים והבאת את האנרגיה לתחנה!';
  if (b.broken) return 'תיקנת את התוכנית! עכשיו הרובוט עוצר בדיוק בתחנה.';
  return b.level===1?'כל צעד קידם את הרובוט במשבצת אחת עד התחנה.':'הפנייה שינתה את הכיוון. הצעדים הובילו את הרובוט לתחנה.';
}

// The first board is guided. On independent boards only a demo or a failed
// user-authored program reveals guidance; watching the original bug is safe.
function hint(b,code,times,inspected) {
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
  const level = missions[requested-1] ? requested : data().last || 1;
  let state = byStage ? stageState(api.load(),level) : updateStage(api,level,'enter');
  let board, code, times, timer, animation, verdict, inspected;
  panel.classList.add('rv');

  function narrate(key) {
    const id = 'rover-'+key;
    api.setNarration({id, text:roverPrompts[key], speaker:'roni',guideId:id,auto:true,exactOnly:true});
  }
  function describeResult() {
    return state.done?'star':state.assisted?'practice':'one';
  }
  function init() {
    clearTimeout(timer);
    animation = null;
    inspected = false;
    board = missionAt(level,state.seed);
    ({code,times}=program(board,state.draft));
    verdict = state.solved && code ? execute(board,code,times) : null;
    const moves = level===1 ? ['F'] : ['L','F','R'];
    panel.innerHTML=`<section class="rv-base" data-band="${Math.floor((level-1)/4)}">
      <header><a href="#home/skills/rover" class="rv-back" aria-label="חזרה לתכנות ותקשורת">${icon('right')}</a>
        <h1>הרובוט של רוני</h1>
        <button data-rv="levels" aria-label="בחירת שלב, שלב ${level} מתוך ${missions.length}">שלב ${level} ▾</button>
        <strong class="rv-stars"></strong>
      </header>
      <div class="rv-area">
        <div class="rv-sky"><div class="rv-planet"></div><div class="rv-field">${field(board)}</div></div>
        <div class="rv-controls">
          <div class="rv-copy" role="status" aria-live="polite" aria-atomic="true">
            <small></small><h2></h2><p></p>
          </div>
          <div class="rv-program">
            <div class="rv-status"></div>
            <div class="rv-flex">
              <div class="rv-strip" role="group" aria-label="הפקודות לפי הסדר מימין לשמאל. לחצי על פקודה למחיקה"></div>
              ${level>=8?'<button data-rv="loop">לולאה<bdi dir="ltr"></bdi></button>':''}
            </div>
          </div>
          <div class="rv-pad" dir="ltr">${moves.map(cmd=>`<button data-rv="${cmd}" data-op="${cmd}">${glyph(cmd)}${commands[cmd]}</button>`).join('')}</div>
          <div class="rv-actions"></div>
        </div>
      </div>
    </section>`;
    update();
    if (verdict) drawStep(panel,board,verdict.frames,verdict.frames.length-1);
    if (byStage) levels();
    else narrate(state.solved?describeResult():board.prompt);
  }
  function setCopy(topic,title,text) {
    $('.rv-copy small').textContent=topic;
    $('.rv-copy h2').textContent=title;
    $('.rv-copy p').textContent=text;
  }

  function update() {
    const {assisted,solved,done,hits} = state;
    const showing = !!animation;
    const demo = animation?.demo;
    const source = demo ? board.code : code;
    const laps = demo ? board.times : times;
    const bad = verdict && verdict.result!=='ok';
    const mark = bad && verdict.result==='blocked' ? verdict.frames.at(-1).i : -1;
    const guide = assisted && !solved && !showing ? hint(board,code,times,inspected) : null;
    const preview = guide && code && !bad && (!board.broken || state.draft.length)
      ? execute(board,code,times).frames : [];
    projection(panel,board,preview);
    const phase = done?'הכוכב שלך':assisted?'תרגול מודרך':'תכנון עצמאי';
    $('.rv-base').dataset.state = solved?'won':showing?'running':bad?'retry':'edit';
    $('.rv-stars').innerHTML='★ '+counter(hits,2);
    $('.rv-stars').setAttribute('aria-label',hits+' מתוך שני פתרונות עצמאיים לכוכב');
    $('.rv-strip').innerHTML = Array.from({length:board.limit},(_,i)=>{
      const cmd=source[i];
      return cmd ? `<button data-rv="slot${i}" data-index="${i}" data-op="${cmd}" aria-label="פקודה ${i+1}, ${commands[cmd]}${showing||solved?'':', לחצי למחיקה'}" ${showing||solved?'disabled':''} class="${mark===i?'rv-error':''}">${glyph(cmd)}</button>`
        : `<span aria-hidden="true">${i+1}</span>`;
    }).join('');
    if (level>=8) {
      const loop = $('[data-rv=loop]');
      loop.disabled=solved||showing;
      loop.querySelector('bdi').textContent='×'+laps;
      loop.setAttribute('aria-label','לולאה, מספר החזרות על התוכנית '+laps+'. לחצי לשינוי');
    }
    for (const el of panel.querySelectorAll('.rv-pad button')) el.disabled=showing||solved;
    $('.rv-pad').hidden=solved;
    $('.rv-status').textContent=source?'למחיקה לחצי על פקודה':'הפקודות שלך מתחילות מימין';
    const action = $('.rv-actions');
    if (solved) {
      const stageWon=done?'הכוכב שלך!':assisted?'התרגול הצליח!':'פתרת בעצמך!';
      const next = level===missions.length ? '<button data-rv="levels" class="rv-go">לכל השלבים</button>' : `<a class="rv-go" href="#rover/${level+1}">לשלב הבא ${icon('left')}</a>`;
      action.innerHTML= (done?next:'')+`<button data-rv="next" class="${done?'':'rv-go'}">${done?'עוד מסלול':assisted?'עכשיו לבד':'למסלול הבא'}</button>`;
      $('.rv-status').textContent=done?'שני מסלולים עצמאיים':'שני מסלולים שונים בלי עזרה מזכים בכוכב';
      const reason = verdict?.result==='ok' ? outcome(board,'ok',verdict.frames.at(-1)) :
        'השלמת את המסלול הזה. אפשר לתכנן מסלול חדש.';
      setCopy(board.title,stageWon,reason);
    } else if (showing) {
      setCopy(board.title,demo?'כך זה עובד':'התוכנית פועלת','עקבי אחרי הפקודה המוארת ואחרי המשולש הכתום.');
      action.innerHTML='<button data-rv="stop" class="rv-go">■ עצירה</button>';
    } else {
      if (bad) setCopy(phase,verdict.result==='blocked'?'הדרך חסומה':'כמעט שם',outcome(board,verdict.result));
      else if (preview.length && board.code.startsWith(code)) {
        const goal = board.gems.length?'אספי את הגבישים וסיימי בתחנה.':'הגיעי לטבעת הזהב.';
        setCopy(phase,board.title,'המשולש הכחול מראה היכן תסתיים התוכנית. '+goal);
      } else setCopy(phase,board.title,instruction(board));
      if (guide) $('.rv-status').textContent=guide[1];
      action.innerHTML=`<button class="rv-go" data-rv="run" ${!code?'disabled':''}>▶ הפעלה</button>
        <button data-rv="demo" aria-label="הדגמה, מעבירה את המסלול לתרגול בלי כוכב">${assisted?'הדגמה':'הדגמה לתרגול'}</button>`;
    }
    $('.rv-point')?.classList.remove('rv-point');
    if (guide) $('[data-rv="'+guide[0]+'"]')?.classList.add('rv-point');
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
    update();
    if (focus) ($('[data-rv="'+focus+'"]') || $('[data-rv=F]')).focus({preventScroll:true});
  }

  function stop() {
    clearTimeout(timer);
    animation=null;
    drawStep(panel,board,[],-1);
    update();
    api.stopNarration();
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
    animation={demo};
    drawStep(panel,board,[],-1);
    update();
    if (demo) narrate('demo');
    $('[data-rv=stop]').focus({preventScroll:true});
    let i=0;
    function tick() {
      if (signal.aborted || !animation) return;
      const frame=trace.frames[i];
      if (frame) {
        drawStep(panel,board,trace.frames,i);
        $('.rv-current')?.classList.remove('rv-current');
        $('[data-index="'+frame.i+'"]').classList.add('rv-current');
        $('.rv-status').textContent=(level>=8?'חזרה '+frame.lap+' · ':'')+'פקודה '+(frame.i+1)+' · '+
          commands[(demo?board.code:code)[frame.i]]+' · פונה '+directions[frame.d];
        i++;
        timer=setTimeout(tick, demo?730:440);
      } else if (demo) {
        inspected=true;
        timer=setTimeout(()=>{
          stop();
          $('[data-rv=F]').focus({preventScroll:true});
        },850);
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
    timer=setTimeout(tick, demo?550:290);
  }

  function levels() {
    if (animation) stop();
    const stats=data();
    const panelView=document.createElement('section');
    panelView.className='rv-levels';
    const back=byStage?'<a href="#home/skills/rover">חזרה</a>':'<button data-rv="close">חזרה</button>';
    panelView.innerHTML=`<header>${back}<h2>שלבי התכנות</h2><strong>★ ${counter(stats.done,missions.length)}</strong></header>
      <div class="rv-level-list">${missions.map((m,i)=>{
        const n=i+1, won=stats.stars.includes(n);
        const text=`<b>${n}</b><span>${m.title}</span>${won?'<i aria-label="הושלם">★</i>':''}`;
        return n===level && !byStage ? `<button data-rv="close" aria-current="step">${text}</button>` : `<a href="#rover/${n}" ${n===level?'aria-current="step"':''}>${text}</a>`;
      }).join('')}</div>
      <p>כוכב לכל שלב שבו תפתרי שני מסלולים שונים בניסיון הראשון, בלי הדגמה.</p>`;
    $('.rv-base').hidden=true;
    panel.append(panelView);
    api.stopNarration();
    $('[aria-current=step]').focus({preventScroll:true});
  }
  function close() {
    if (byStage) {location.hash='area/skills';return;}
    $('.rv-levels')?.remove();
    $('.rv-base').hidden=false;
    $('[data-rv=levels]').focus({preventScroll:true});
  }
  function act(action) {
    if (action==='close') {close();return;}
    if (action==='levels') {levels();return;}
    if (animation) {if(action==='stop') stop();return;}
    if (state.solved) {
      if (action==='next') {
        state=updateStage(api,level,'next',state.seed);
        init();
        $('[data-rv=F]').focus({preventScroll:true});
      }
      return;
    }
    if ((action==='run' && code) || action==='demo') run(action==='demo');
    else if (op.includes(action)) edit(code+action,times,action);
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
      ({ArrowLeft:'L',ArrowRight:'R',ArrowUp:'F',Backspace:'slot'+(code.length-1),Escape:'stop'})[e.key];
    if (!action || level===1 && ['L','R'].includes(action) || action==='slot-1') return;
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
