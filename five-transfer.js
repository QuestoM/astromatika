import { algebraHint, equationFeedback, equationReason, fieldHints, numberFeedback, shownEquation } from './five-story-hints.js';
import { storyInstrument } from './five-story-models.js';
import { paintStory } from './five-story-art.js';
import { transferProblems, mathTransferLines, readEquation } from './math-transfer-lines.js';
import { esc, knob, math, noteCard, prose, signed, stage, track, whenFontArrives } from './five-frame.js';
import { fiveTaskKey, readFive, newFiveAttempt, fiveDraftWriter, recordFiveTransfer, finishFive } from './five-progress.js';

const narrations = new Map(mathTransferLines.map(line => [line.id, line]));
const fieldTitles = {linear:'מד הקצב',balance:'שתי כמויות על כפות המאזניים',graph:'ציר המספרים',scale:'שולחן השרטוט',chance:'מעבדת הסיכויים',growth:'סדנת הדגמים'};
const stages = {brief:'היכרות עם הסיפור',equation:'כתיבת משוואה',answer:'מציאת הנעלם',done:'בדיקה בהצבה'};
const trail = ['סיפור','משוואה','פתרון','בדיקה'];
const action = (name, label, cls='') => '<button type="button" data-ft="'+name+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+'</button>';

export function mountFiveTransfer(root, api, {gameId,level,onExit,after}) {
  const cards = transferProblems.filter(p => p.game === gameId && p.level === level);
  const progress = readFive();
  const slot = fiveTaskKey(gameId, level, 'transfer');
  const stored = progress.drafts[slot];
  const draft = stored && [0,1].includes(stored.index) && ['equation','answer'].includes(stored.step) ? stored : null;
  const solved = (state, i) => state.transfers.includes([gameId,level,i].join('/'));
  const first = cards.find(p => !solved(progress,p.index));
  let index = draft?.index ?? first?.index ?? 0;
  let phase = draft?.step === 'answer' ? 'answer' : draft?.inEquation ? 'equation' : 'brief';
  let lab = storyInstrument(cards[index]);
  const validDial = n => Number.isInteger(n) && n>=lab.min && n<=lab.max && (n-lab.min)%lab.step===0;
  let dial = validDial(draft?.dial) ? draft.dial : lab.initial;
  let ticker, frame;
  // Going back to the story keeps the step she had reached.
  let reviewing = false, writtenAnswer = draft?.answerText || '';
  let help = null, note = null, misses = 0;
  const tried = new Set();
  let attempt = draft?.attemptId || newFiveAttempt();
  let stageDraft = fiveDraftWriter(gameId,level,'transfer',attempt);
  const scope = () => window.AstroAccounts?.scope() || 'guest';
  const owner = scope();
  let pending = false, disposed = false, fresh = false;
  let tail = Promise.resolve();
  const active = () => !disposed && scope() === owner;
  const qs = selector => root.querySelector(selector);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const resize = new ResizeObserver(() => {
    const canvas = qs('.fl-glass canvas');
    if (canvas && !ticker) paintStory(canvas,lab,dial);
  });
  const write = fn => { tail = tail.catch(() => {}).then(() => scope() === owner ? fn() : undefined); return tail; };
  function checkpoint() {
    const snapshot = {index,step:phase==='answer'?'answer':'equation', dial, inEquation:phase==='equation', answerText:writtenAnswer};
    // Stage the visible edit before yielding, including the final keystroke
    // before a reload. The shared writer protects newer attempts and accounts.
    if (!active()) return tail;
    tail = stageDraft(snapshot);
    return tail;
  }
  const keep = () => { if (phase!=='done') checkpoint().catch(() => {}); };

  function narration() {
    const p = cards[index], screen = reviewing ? 'brief' : phase;
    const say = id => {
      const {text,character} = narrations.get(id);
      api.setNarration({id,text,speaker:character});
    };
    if (help==='tip') {
      const [id,text] = screen==='brief' ? ['five-field-'+gameId,fieldHints[gameId]] :
        screen==='answer' ? [p.id+'-move',algebraHint(p)[0]] : [p.id+'-reason',equationReason(p)];
      api.setNarration({id,speaker:'kepler',text,exactOnly:true});
    } else if (help==='feedback' && note.wrong) {
      const line = phase==='equation' ? 'five-transfer-rethink' : 'reply-kepler-miss';
      // Every miss is a new answer. Its full reason goes to the device voice,
      // because it names numbers that no recording can know.
      api.setNarration({id:p.id+'-miss-'+misses,recordingId:line,guideId:line,speaker:'kepler',exactOnly:true,
        text:(narrations.get(line) || window.AstroVoiceLines?.[line])?.text || note.text,
        deviceText:[note.subject,note.title].filter(Boolean).join(' ')+'. '+note.text.replace(/[\u2066-\u2069]/g,'')});
    } else say(screen==='brief' ? p.id+'-story' : screen==='done' ? p.id+'-why' : screen==='answer' ? 'five-transfer-solve' : p.id);
  }

  function readings() {
    const {kind,readings:[first,second]} = lab.scene(dial);
    const level = dial===lab.target && (kind==='chance' || first.value===second.value);
    const amount = ({label,value,unit}) => unit==='%' ? math(value+'%') : math(value)+(unit && !label.includes(unit) ? ' '+esc(unit) : '');
    return [first,second].map(r => '<span>'+esc(r.label)+' <b>'+amount(r)+'</b></span>').join('')+
      (level ? '<span class="fl-goal"><b>שווים</b></span>' : '');
  }
  const picture = () => '<figure class="fl-monitor" aria-label="'+fieldTitles[gameId]+'"><div class="fl-glass"><canvas aria-hidden="true"></canvas></div>'+
    '<figcaption class="ft-readings"></figcaption></figure>';
  const ledger = (now, lines=[]) => '<div class="fl-ledger">'+(lines.length ? '<ol class="fl-lines">'+lines.map(text => '<li>'+math(text)+'</li>').join('')+'</ol>' : '')+
    '<div class="fl-expression ft-equation">'+math(now)+'</div></div>';
  function noteBody() {
    if (!help) return '';
    if (help==='feedback') return noteCard({...note,kind:note.wrong?'retry':'notice'});
    const p = cards[index], screen = reviewing ? 'brief' : phase;
    const [text,line] = screen==='brief' ? [fieldHints[gameId]] : screen==='answer' ? algebraHint(p) : [equationReason(p)];
    return noteCard({kind:'tip',title:'רמז',text,line:line && shownEquation(line)});
  }
  // The heading takes the focus on arrival, and a new note takes it instead.
  const focusable = () => ' tabindex="-1"'+(help?'':' data-five-focus');
  const recall = p => '<p class="fl-info ft-recall">'+prose(p.story)+'</p>';

  const screens = {
    brief(p) {
      const play = lab.play ? '<div class="fl-sample">'+action('run',still.matches?'צעד אחד קדימה':lab.play,'ft-run')+'</div>' : '';
      return stage({
        ask:'<dl class="ft-report"'+focusable()+'><div><dt>מה ידוע?</dt><dd class="ft-prompt">'+prose(p.story)+'</dd></div>'+
          '<div><dt>מה מבררות?</dt><dd class="ft-question">'+prose(p.question)+'</dd></div></dl>',
        act:noteBody()+'<div class="fl-controls">'+knob({...lab,key:'story',id:'ft-dial',value:dial})+play+'</div>',
        foot:action('tip','רמז')+(reviewing ? action('resume',phase==='answer'?'בחזרה לתשובה שלי':'בחזרה למשוואות','fl-primary') :
          action('models','להפוך את הסיפור למשוואה','fl-primary')),
        scene:picture()});
    },
    equation(p) {
      return stage({cls:' fl-exercise',
        ask:recall(p)+'<h2'+focusable()+'>איזו משוואה מתארת את הסיפור?</h2>'+
          '<p class="fl-info ft-unknown">'+math('x')+' מסמן את '+esc(p.unknown)+'.</p>',
        act:noteBody()+'<div class="fl-options ft-options">'+p.options.map((text,i) => '<button type="button" data-ft="pick" data-index="'+i+'"'+
          (tried.has(i)?' disabled data-tried':'')+' aria-label="'+esc(readEquation(text))+'">'+math(shownEquation(text))+'</button>').join('')+'</div>',
        foot:action('brief','חזרה לסיפור')+action('tip','רמז'),
        scene:picture()});
    },
    answer(p) {
      const wrong = help==='feedback';
      return stage({cls:' fl-exercise',
        ask:(help?'':'<p class="fl-verdict" id="fl-verdict" data-five-verdict="correct"><strong>✓ המשוואה מתאימה</strong><span class="fl-reason">. '+prose(equationReason(p))+'</span></p>')+
          '<h2'+focusable()+(help?'':' aria-describedby="fl-verdict"')+'>'+esc(p.question)+'</h2>'+recall(p),
        act:noteBody()+'<form class="fl-answer ft-form"><label for="ft-answer" class="ft-unit">התשובה שלך · '+esc(p.unit)+'</label>'+
          '<label><bdi dir="ltr">x =</bdi> <input type="text" id="ft-answer" autocomplete="off" dir="ltr" maxlength="14" inputmode="numeric" value="'+esc(writtenAnswer)+'"'+
          (wrong?' aria-invalid="true" aria-describedby="fl-note-text"':'')+'></label>'+
          // The sign key is there for every address, so it does not hint at the sign.
          (gameId==='graph'?action('sign','±'):'')+
          '<button type="submit" class="fl-primary">בדקי בהצבה</button>'+action('dismiss','סגירת מקלדת','fl-dismiss-keyboard')+'</form>',
        foot:action('brief','חזרה לסיפור')+action('tip','רמז'),
        scene:picture()+ledger(shownEquation(p.model))});
    },
    done(p) {
      const n = p.answer<0 ? '('+String(p.answer).replace('-','−')+')' : String(p.answer);
      const other = 1-index, more = !solved(readFive(),other), onward = more ? null : after?.();
      return stage({cls:' fl-proof',
        ask:'<span class="fl-kicker" data-five-verdict="correct">התשובה נכונה</span><h2 tabindex="-1" data-five-focus>המספר שמצאת מתאים לסיפור</h2>'+
          '<p class="ft-prompt">'+prose(p.why)+'</p><p class="fl-token">★ '+(fresh ? 'נוספו 2 כוכבים' : 'ההישג כבר ביומן')+'</p>',
        foot:action('exit','לשלבי המשחק')+(onward ? '<a class="fl-primary" href="'+onward.href+'">'+esc(onward.label)+'</a>' :
          action('next','לחידה '+(other?'השנייה':'הראשונה'),'fl-primary')),
        scene:picture()+ledger(p.model.replaceAll('x',n),[shownEquation(p.model),'x = '+n])});
    },
  };

  function updateInstrument() {
    const canvas = qs('.fl-glass canvas');
    if (!canvas) return;
    const caption = qs('.ft-readings'), input = qs('#ft-dial');
    caption.innerHTML = readings();
    if (input) {
      input.value = String(dial);
      input.setAttribute('aria-valuetext',dial+'. '+[...caption.children].map(item => item.textContent).join('. '));
      qs('[data-five-output]').textContent = signed(dial);
    }
    paintStory(canvas,lab,dial);
  }
  function stopClock() {
    clearInterval(ticker);ticker=undefined;cancelAnimationFrame(frame);
    const run = qs('.ft-run');
    if (run && !still.matches) run.textContent=lab.play;
  }
  function moveDial(n) {
    stopClock();dial=Math.min(lab.max,Math.max(lab.min,n));
    updateInstrument();keep();
  }
  function runClock() {
    if (ticker) {stopClock();updateInstrument();keep();return;}
    if (dial>=lab.max) dial=lab.min;
    else if (still.matches) {moveDial(dial+lab.step);return;}
    updateInstrument();
    if (still.matches) {keep();return;}
    qs('.ft-run').textContent='לעצור כאן';
    const race = lab.scene(dial).kind==='race';
    function glide() {
      if (!race) return;
      const canvas=qs('.fl-glass canvas'), start=performance.now(), from=dial;
      function paint(time) {
        const part=Math.min(1,(time-start)/650);
        paintStory(canvas,lab,from+part*lab.step);
        if (part<1) frame=requestAnimationFrame(paint);
      }
      frame=requestAnimationFrame(paint);
    }
    glide();
    ticker=setInterval(() => {
      if (!active() || document.hidden) {stopClock();return;}
      cancelAnimationFrame(frame);dial+=lab.step;updateInstrument();
      if (dial===lab.target || dial>=lab.max) {stopClock();keep();}
      else glide();
    },650);
  }
  function fitKeyboard() {
    const page=qs('.ft-page'), field=qs('#ft-answer');
    const short=(window.visualViewport?.height || innerHeight)<=280;
    const editing=field && (field===document.activeElement || page?.hasAttribute('data-five-keyboard'));
    page?.toggleAttribute('data-five-keyboard',Boolean(editing && short));
  }
  function render(focus=false) {
    if (!active()) return;
    const p=cards[index], screen=reviewing?'brief':phase, at=Object.keys(stages).indexOf(screen);
    stopClock();resize.disconnect();
    root.innerHTML='<section class="fl-lab ft-page" data-ft-phase="'+screen+'" data-transfer-id="'+p.id+'" data-still>'+
      '<header class="fl-head">'+action('exit','→ חזרה','fl-back')+
      '<div class="fl-heading"><h1>'+esc(p.title)+'</h1><span>חידה '+(index+1)+' מתוך 2<i> · '+stages[screen]+'</i></span></div>'+
      track(trail,phase==='done'?trail.length:at)+
      (phase==='brief' ? action('next','לחידה '+(index?'הראשונה':'השנייה'),'ft-swap') : '')+'</header>'+
      screens[screen](p)+'</section>';
    updateInstrument();
    resize.observe(qs('.fl-glass'));
    narration();fitKeyboard();
    if (focus) qs('[data-five-focus]')?.focus({preventScroll:true});
  }
  function clearHelp() {help=null;note=null;}
  function miss(title, text, subject='') {
    misses++;help='feedback';note={wrong:true,title,text,subject};render(true);
  }
  function remind(title, text) {help='feedback';note={title,text};render(true);}

  // Signs and digits as she may type them: a long minus, Arabic digits, the
  // comma of 1,200 and the percent sign of a chance.
  const typedNumber = value => value.trim().replace(/[−–]/g,'-').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
    .replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/(\d)[,٬\s](?=\d{3}(?!\d))/g,'$1').replace(/\s*%$/,'');
  async function check() {
    const p=cards[index], typed=typedNumber(writtenAnswer);
    if (!/^[+-]?\d+$/.test(typed)) {
      remind('חסר מספר שלם','כתבי מספר שלם בשדה של x ובדקי אותו במשוואה.'+(gameId==='graph'?' הכפתור ± מוסיף סימן מינוס.':''));return;
    }
    const n=Number(typed);
    if (n!==p.answer) {
      // Where the dial measures x itself, the picture can show what her number does.
      if (lab.target===p.answer && validDial(n)) {dial=n;keep();}
      miss('לא מתאים',numberFeedback(p,n),'x = '+(n<0?'−'+Math.abs(n):n));return;
    }
    fresh = await write(async () => {
      const awarded = await recordFiveTransfer(gameId,level,index,attempt);
      if (awarded || solved(readFive(),index) || !active()) return awarded;
      // Another tab owns the newer draft. Credit this solved story without closing the other tab's work.
      return recordFiveTransfer(gameId,level,index);
    });
    phase='done';dial=lab.target;clearHelp();render(true);
  }
  async function handle(event) {
    const target = event.target.closest('button,form.ft-form');
    if (!target || !root.contains(target) || pending || !active()) return;
    if (target.dataset.fiveNudge) {moveDial(dial+Number(target.dataset.fiveNudge));return;}
    const name = event.type==='submit' ? 'check' : target.dataset.ft;
    if (!name) return;
    event.preventDefault();
    if (name==='run') {runClock();return;}
    if (name==='dismiss') {
      qs('#ft-answer')?.blur();
      qs('.ft-page')?.removeAttribute('data-five-keyboard');
      qs('[data-five-focus]')?.focus({preventScroll:true});
      return;
    }
    if (name==='sign') {
      const field=qs('#ft-answer');
      writtenAnswer=/^[-−]/.test(writtenAnswer)?writtenAnswer.slice(1):'-'+writtenAnswer;
      field.value=writtenAnswer;field.focus();checkpoint().catch(() => {});
      return;
    }
    if (name==='tip') {
      const open=help==='tip';
      clearHelp();if (!open) help='tip';
      render(true);
      if (open) qs('[data-ft=tip]')?.focus({preventScroll:true});
      return;
    }
    if (name==='pick') {
      const i=Number(target.dataset.index), p=cards[index];
      if (phase!=='equation' || tried.has(i)) return;
      if (i!==p.correct) {
        tried.add(i);
        miss('המשוואה לא מתאימה לסיפור',equationFeedback(p,i));return;
      }
    }
    pending=true;
    try {
      if (name==='exit') {await tail; if (active()) onExit(); return;}
      if (name==='check') {if (phase==='answer') await check(); return;}
      clearHelp();
      if (name==='brief') reviewing=true;
      if (name==='resume') reviewing=false;
      if (name==='models') {phase='equation';tried.clear();await checkpoint();}
      if (name==='pick') {phase='answer';await checkpoint();}
      if (name==='next') {
        if (phase!=='done') {
          const old=attempt;
          await write(() => finishFive(gameId,level,'transfer',old,false));
        }
        index=1-index;attempt=newFiveAttempt();phase='brief';fresh=false;writtenAnswer='';reviewing=false;tried.clear();
        stageDraft=fiveDraftWriter(gameId,level,'transfer',attempt);
        lab=storyInstrument(cards[index]);dial=lab.initial;
        await checkpoint();
      }
      render(true);
    } catch {
      if (active()) remind('השמירה לא הסתיימה','אפשר ללחוץ שוב.');
    } finally { pending=false; }
  }
  function edit(event) {
    if (!active() || pending) return;
    if (event.target.id==='ft-answer') {writtenAnswer=event.target.value;keep();}
    else if (event.target.id==='ft-dial') moveDial(Number(event.target.value));
  }
  const aborted=new AbortController(), listen={signal:aborted.signal};
  root.addEventListener('click',handle,listen);
  root.addEventListener('submit',handle,listen);
  root.addEventListener('input',edit,listen);root.addEventListener('change',edit,listen);
  root.addEventListener('focusin',event => {
    // Typing replaces the number that did not fit.
    if (event.target.id==='ft-answer' && event.target.getAttribute('aria-invalid')) event.target.select();
    fitKeyboard();
  },listen);
  root.addEventListener('pointermove',() => qs('.ft-page')?.removeAttribute('data-still'),listen);
  window.visualViewport?.addEventListener('resize',fitKeyboard,listen);
  still.addEventListener('change',stopClock,listen);
  render();
  whenFontArrives(() => { if (active()) updateInstrument(); });
  checkpoint().catch(() => { if (active()) remind('השמירה לא זמינה כרגע','אפשר להמשיך לפתור.'); });
  return () => {disposed=true;stopClock();resize.disconnect();aborted.abort();};
}
