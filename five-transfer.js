import { assetUrl } from './asset-url.js';
import { algebraHint } from './five-story-hints.js';
import { storyInstrument, substituteSides } from './five-story-models.js';
import { paintStory } from './five-story-art.js';
import { transferProblems, mathTransferLines, readEquation } from './math-transfer-lines.js';
import { fiveTaskKey, readFive, newFiveAttempt, fiveDraftWriter, recordFiveTransfer, finishFive } from './five-progress.js';

const narrations = new Map(mathTransferLines.map(line => [line.id, line]));
const fieldTitles = {linear:'מד הקצב',balance:'שתי כמויות על כפות המאזניים',graph:'ציר המספרים',scale:'שולחן השרטוט',chance:'מעבדת הסיכויים',growth:'סדנת הדגמים'};
const fieldHints = {
  linear:'הזיזי את הידית בצעד אחד. מה היה שם כבר בהתחלה, וכמה נוסף עכשיו?',
  balance:'שני את הכמות המסתורית. עקבי אחרי שני הצדדים כדי לגלות מתי הם מתאזנים.',
  graph:'עקבי באצבע אחרי הכיוון של הציר. כל סימון שאת חוצה הוא צעד, גם כשעוברים דרך אפס.',
  scale:'שימי לב מה מודדים. אורך נמדד לאורך קו, היקף מקיף את השפה, ושטח ממלא את הפנים.',
  chance:'חפשי את כל האפשרויות השוות, ואז את אלה שמתאימות לשאלה. איזה חלק מהשלם הן תופסות?',
  growth:'בכל שינוי חפשי את החלק שנשאר ואת החלק שנוסף. בציור אפשר ממש להפריד ביניהם.',
};
// The relationship that distinguishes the story's model from its distractors.
// Explain the evidence without doing the child's arithmetic.
const modelReasons = {
  linear:[
    'דמי הכניסה הם 6 שקלים פעם אחת. על כל ספר נוספים 4 שקלים.',
    '9 דקות כבר רשומות ביומן. כל סיבוב מוסיף עוד 3 דקות.',
    'נועה מתחילה ביתרון של 6 מטרים. בזמן המפגש שתי הרצות באותו מקום.',
    'לכל קופה סכום התחלתי ותוספת משלה. אחרי אותו מספר סיבובים הסכומים משתווים.',
    'דמי ההזמנה זהים בשתי הקבלות. הפרש המחירים שייך רק לתמונות הנוספות.',
    'הצמיחה בין המדידות שווה למספר הימים שחלפו כפול התוספת ליום.',
  ],
  balance:[
    'בכל מעטפה אותו מספר מדבקות. את שתי המדבקות שלידן מוסיפים רק פעם אחת.',
    'על המשקל נמצאים גם הבקבוק הריק וגם המים שבתוכו.',
    'לשירה שלוש שקיות ועוד שני חרוזים. לגל שקית ועוד שישה עשר. הכמויות שוות.',
    'לכל מגדל בסיס משלו. סופרים את הבסיס פעם אחת ואת כל הקוביות שמעליו.',
    'בכל מגירה יש קופסה ושלושה עפרונות בודדים. יחד סופרים שתי מגירות שלמות.',
    'שני החרוזים הנוספים שייכים לכל אחד משלושת הצמידים.',
  ],
  graph:[
    'מתחילות בכתובת 3 ומתקדמות חמישה צעדים בכיוון המספרים הגדולים.',
    'המעלית מתחילה בקומה 2. בירידה מספר הקומה קטן.',
    'נקודת ההתחלה היא מינוס שלוש. מוסיפים לה את השינוי כדי להגיע לארבע.',
    'השינוי כולל את הכיוון. כשמוסיפים אותו לכתובת 4 מגיעים למינוס אחת.',
    'הספסל באמצע הדרך. הכתובת שלו היא הממוצע של שתי כתובות הקצה.',
    'הכתובת 1 היא הממוצע של שתי כתובות הפנסים. אחת הכתובות היא מינוס ארבע.',
  ],
  scale:[
    'מגדילות פי שלושה. כל סנטימטר בשלט הקטן הופך לשלושה סנטימטרים.',
    'כל אחד מששת הסנטימטרים במפה מייצג 200 מטר בשכונה.',
    'הסרט עובר לאורך שתי צלעות ארוכות ושתי צלעות קצרות.',
    'הגדר מקיפה את ארבע הצלעות. אחרי ההגדלה כל אחת מהן ארוכה פי שניים.',
    'בהדפס המוגדל כל משבצת גדלה גם לאורך וגם לרוחב.',
    'מגדילים פי שלושה בשני כיוונים. דמייני כמה שורות וכמה עמודות יחליפו משבצת.',
  ],
  chance:[
    'סופרים את הטושים הירוקים מתוך כל הטושים שאפשר לשלוף.',
    'שישה מתוך שמונה חלקים שווים מסומנים בכוכב.',
    'כדי לשמור על הסיכוי, החלק של האסימונים הכחולים צריך להישאר זהה.',
    'משווים את חלקם של הפתקים המאוירים מכלל הפתקים בשתי החבילות.',
    'לכל תוצאה בהטלה הראשונה מצרפים כל תוצאה אפשרית בהטלה השנייה.',
    'סמני חצי מהאפשרויות בכחול. מתוך החצי הזה רק חמישית מתאימה גם לצהוב.',
  ],
  growth:[
    'ביום הראשון השולחנות כבר שם. התוספת חוזרת בכל מעבר ליום הבא.',
    'הדגם הראשון כבר מכיל שבע חוליות. מספר המעברים קטן באחד ממספר הדגם.',
    'יש ריבוע של שורות ועמודות. מדבקת החתימה מתווספת רק פעם אחת.',
    'השביל הוא החלק שמסביב לחלקה. אריחי החלקה עצמה נשארים בפנים.',
    'השורה והעמודה החדשות נפגשות בפינה. את הכיסא שבפינה סופרים פעם אחת.',
    'גובה שתי הכרזות זהה. השינוי בשטח מגיע מהרצועה שנוספה לרוחב.',
  ],
};
const clean = text => String(text).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const model = text => '<bdi dir="ltr" class="ft-math">' + clean(text) + '</bdi>';
const action = (name, label, primary=false) => '<button type="button" data-ft="' + name + '" class="' + (primary?'ft-primary':'ft-quiet') + '">' + clean(label) + '</button>';

export function mountFiveTransfer(root, api, {gameId,level,onExit}) {
  if (!document.querySelector('link[data-ft-style]')) {
    const css = document.createElement('link');
    css.rel='stylesheet'; css.href=assetUrl('five-transfer.css'); css.dataset.ftStyle='';
    document.head.append(css);
  }
  const cards = transferProblems.filter(p => p.game === gameId && p.level === level);
  const progress = readFive();
  const slot = fiveTaskKey(gameId, level, 'transfer');
  const stored = progress.drafts[slot];
  const draft = stored && [0,1].includes(stored.index) && ['equation','answer'].includes(stored.step) ? stored : null;
  const first = cards.find(p => !progress.transfers.includes([gameId,level,p.index].join('/')));
  let index = draft?.index ?? first?.index ?? 0;
  let phase = draft?.step === 'answer' ? 'answer' : draft?.inEquation ? 'equation' : 'brief';
  let lab=storyInstrument(cards[index]);
  const validDial=n=> Number.isInteger(n) && n>=lab.min && n<=lab.max && (n-lab.min)%lab.step===0;
  let dial=validDial(draft?.dial) ? draft.dial : lab.initial;
  let instrumentView=false, algebraView=false, hintOpen=false, observer, ticker, frame;
  let reviewingStory = false, writtenAnswer = draft?.answerText || '';
  let attempt = draft?.attemptId || newFiveAttempt();
  let stageDraft=fiveDraftWriter(gameId,level,'transfer',attempt);
  const scope = () => window.AstroAccounts?.scope() || 'guest';
  const owner = scope();
  let pending = false, disposed = false, feedback = '', fresh = false;
  let tail = Promise.resolve();
  const active = () => !disposed && scope() === owner;
  const write = fn => { tail = tail.catch(() => {}).then(() => scope() === owner ? fn() : undefined); return tail; };
  function checkpoint() {
    const snapshot = {index,step:phase==='answer'?'answer':'equation', dial, inEquation:phase==='equation', answerText:writtenAnswer};
    // Stage the visible edit before yielding, including the final keystroke
    // before a reload. The shared writer protects newer attempts and accounts.
    if(!active()) return tail;
    tail=stageDraft(snapshot);
    return tail;
  }
  function speak(id) {
    const {text,character} = narrations.get(id);
    api.setNarration({id,text,speaker:character});
  }
  function storyReport(p) {
    return '<h1 tabindex="-1">'+clean(p.title)+'</h1><dl class="ft-report">'+
      '<div><dt>מה ידוע?</dt><dd class="ft-prompt">'+clean(p.story)+'</dd></div>'+
      '<div><dt>מה מבררות?</dt><dd class="ft-question">'+clean(p.question)+'</dd></div></dl>';
  }
  function instrument(interactive) {
    const guide='<button type="button" class="ft-hint" data-ft="guide" aria-label="רמז מקפלר לדגם" aria-expanded="'+hintOpen+'">רמז מקפלר</button>';
    return '<section class="ft-field" aria-label="'+fieldTitles[gameId]+'"><header><strong>'+fieldTitles[gameId]+'</strong>'+guide+'</header>'+
      (hintOpen?'<p class="ft-field-hint" role="status">'+fieldHints[gameId]+'</p>':'')+
      '<canvas aria-hidden="true"></canvas><div class="ft-readings" aria-live="off"></div>'+
      (interactive?'<label class="ft-dial"><span>'+lab.label+'<output for="ft-dial"></output></span>'+
       '<input type="range" id="ft-dial" min="'+lab.min+'" max="'+lab.max+'" step="'+lab.step+'" value="'+dial+'" dir="ltr"></label>'+ (lab.play?'<button type="button" class="ft-run" data-ft="run">'+lab.play+'</button>':''):
       '<div class="ft-replay">'+action('inspect','לנסות שוב בדגם')+'</div>')+'</section>';
  }
  function updateInstrument() {
    const canvas=root.querySelector('.ft-field canvas');
    if(!canvas) return;
    const reading=root.querySelector('.ft-readings');
    reading.innerHTML=lab.scene(dial).readings.map(r=>'<div><small>'+r.label+'</small><strong><bdi dir="ltr">'+r.value+'</bdi> '+r.unit+'</strong></div>').join('');
    const output=root.querySelector('.ft-dial output');
    if(output) output.textContent=String(dial);
    paintStory(canvas,lab,dial);
  }
  function stopClock() {
    clearInterval(ticker);ticker=undefined;cancelAnimationFrame(frame);
    const run=root.querySelector('.ft-run');
    if(run) {run.textContent=lab.play;run.setAttribute('aria-pressed','false');}
  }
  function runClock() {
    if(ticker) {stopClock(); return;}
    if(dial>=lab.max) dial=lab.min;
    const input=root.querySelector('#ft-dial'), button=root.querySelector('.ft-run');
    input.value=String(dial);updateInstrument();
    button.textContent='לעצור כאן';button.setAttribute('aria-pressed','true');
    const animateRace=lab.scene(dial).kind==='race' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function glide() {
      if(!animateRace) return;
      const canvas=root.querySelector('.ft-field canvas'), start=performance.now();
      const from=dial;
      function paint(time) {
        const part=Math.min(1,(time-start)/650);
        paintStory(canvas,lab,from+part*lab.step);
        if(part<1) frame=requestAnimationFrame(paint);
      }
      frame=requestAnimationFrame(paint);
    }
    glide();
    ticker=setInterval(()=>{
      if(!active() || document.hidden) {stopClock(); return;}
      cancelAnimationFrame(frame);dial+=lab.step; input.value=String(dial);updateInstrument();
      if(dial===lab.target || dial>=lab.max) {
        stopClock();
        if(phase!=='done') checkpoint().catch(()=>{});
      } else glide();
    },650);
  }
  function changeDial(event) {
    if(!active() || pending) return;
    if(event.target.id==='ft-answer') {
      writtenAnswer=event.target.value;
      if(phase==='answer') checkpoint().catch(()=>{});
      return;
    }
    if(event.target.id!=='ft-dial') return;
    stopClock();dial=Number(event.target.value);
    updateInstrument();
    if(phase!=='done') checkpoint().catch(()=>{});
  }
  function fitKeyboard() {
    const page = root.querySelector('.ft-page');
    const height = window.visualViewport?.height || innerHeight;
    const editing = root.querySelector('#ft-answer') === document.activeElement || page?.hasAttribute('data-ft-keyboard');
    page?.toggleAttribute('data-ft-keyboard',phase === 'answer' && editing && height <= 280);
  }
  function render(focus=false) {
    if (!active()) return;
    const p = cards[index];
    const screen = instrumentView ? 'instrument' : algebraView ? 'clue' : reviewingStory ? 'brief' : phase;
    let work, controls;
    if(screen==='clue') {
      const [move,expr]=algebraHint(p);
      work='<h1 tabindex="-1">צעד ראשון בפתרון</h1><p class="ft-prompt">'+clean(move)+'</p><div class="ft-equation ft-step">'+model(expr)+'</div>';
      controls=action('back-answer','בחזרה לתשובה שלי',true);
    } else if(screen==='instrument') {
      work=storyReport(p);
      controls=action('uninspect','חזרה '+(algebraView?'לרמז':reviewingStory||phase==='brief'?'לסיפור':phase==='equation'?'למשוואות':phase==='answer'?'לתשובה שלי':'לפתרון'),true);
    } else if (screen==='brief') {
      work = storyReport(p);
      controls = reviewingStory ? action('resume',phase==='answer'?'בחזרה לתשובה שלי':'בחזרה למשוואות',true) :
        action('models','להפוך את הסיפור למשוואה',true) + action('next','לחידה האחרת');
    } else if (screen==='equation') {
      work = '<h1 tabindex="-1">איזו משוואה מתארת את הסיפור?</h1>'+
        '<p class="ft-unknown"><bdi dir="ltr">x</bdi> מסמן את '+clean(p.unknown)+'.</p><div class="ft-options">'+
        p.options.map((eq,i) => '<button type="button" data-ft="pick" data-index="'+i+'" aria-label="'+clean(readEquation(eq))+'">'+model(eq)+'</button>').join('')+'</div>';
      controls = action('brief','חזרה לסיפור');
    } else if (screen==='answer') {
      work = '<h1 tabindex="-1">'+clean(p.question)+'</h1><div class="ft-equation"><span class="ft-match">המשוואה מתאימה ✓</span>'+model(p.model)+'</div>'+
        '<button type="button" class="ft-dismiss" data-ft="dismiss">סגירת מקלדת</button>' +
        '<form class="ft-form"><label for="ft-answer"><span>התשובה שלך · </span>'+clean(p.unit)+'</label>'+
        '<div><input type="text" id="ft-answer" autocomplete="off" dir="ltr" maxlength="14" value="'+clean(writtenAnswer)+'" inputmode="'+(p.answer<0?'text':'numeric')+'">'+
        '<button type="submit" class="ft-primary">לבדיקה</button></div></form>';
      controls = action('clue','צעד ראשון בפתרון') + action('brief','חזרה לסיפור');
    } else {
      const checked = p.model.replaceAll('x',p.answer < 0 ? '('+String(p.answer).replace('-','−')+')' : String(p.answer));
      work = '<h1 tabindex="-1">נכון! בדקנו בהצבה</h1><div class="ft-equation">'+model(checked)+'</div><p class="ft-prompt">'+clean(p.why)+'</p>';
      controls = action('next','לחידה האחרת',true);
    }
    const stage = {brief:'מגלות איך לתרגם סיפור למשוואה',equation:'בונות משוואה',answer:'מוצאות את המספר החסר',done:'בודקות בסיפור',instrument:'ניסוי בדגם',clue:'רמז לפי בחירה'}[screen];
    stopClock();observer?.disconnect();
    root.innerHTML = '<section class="ft-page" data-ft-phase="'+screen+'" data-transfer-id="'+p.id+'" aria-label="אתגר מהחיים">'+
      '<header class="ft-nav">'+action('exit','→ לשלבי המשחק')+'<span>אתגר מהחיים · '+(index+1)+' מתוך 2</span>'+(instrumentView?'':'<button type="button" class="ft-inspect" data-ft="inspect">לניסוי בדגם</button>')+'</header>'+
      '<article class="ft-sheet">'+instrument(screen==='brief'||instrumentView)+
      '<div class="ft-work"><small>'+stage+'</small>'+work+'<div class="ft-feedback" id="ft-feedback" role="status">'+
      clean(feedback || (screen==='answer' ? modelReasons[gameId][level*2+index] : ''))+'</div></div></article>'+
      '<footer class="ft-actions">'+controls+(phase==='done'?'<small>★ '+(fresh?'נוספו 2 כוכבים':'ההישג כבר ביומן')+'</small>':'')+'</footer></section>';
    const canvas=root.querySelector('.ft-field canvas');
    observer=new ResizeObserver(()=>paintStory(canvas,lab,dial));
    observer.observe(canvas);
    updateInstrument();
    if(instrumentView) api.setNarration({id:'five-field-'+gameId,speaker:'kepler',text:fieldHints[gameId]});
    else if(screen==='clue') api.setNarration({id:p.id+'-move',speaker:'kepler',text:algebraHint(p)[0],exactOnly:true});
    else speak(screen==='brief' ? p.id+'-story' : screen==='done' ? p.id+'-why' : screen==='answer' ? 'five-transfer-solve' : p.id);
    fitKeyboard();
    if (focus) (instrumentView ? root.querySelector('#ft-dial') : root.querySelector('h1'))?.focus({preventScroll:true});
  }
  function mistake(message) {
    feedback = message;
    root.querySelector('.ft-feedback').textContent = message;
    speak('five-transfer-rethink');
  }
  async function handle(event) {
    const target = event.target.closest('button[data-ft],form.ft-form');
    if (!target || pending || !active()) return;
    const name = event.type==='submit' ? 'check' : target.dataset.ft;
    if (!name || (name==='check' && event.type!=='submit')) return;
    event.preventDefault();
    if(name==='run') {runClock();return;}
    if(name==='guide') {
      hintOpen=!hintOpen;
      const field=root.querySelector('.ft-field');
      field.querySelector('.ft-field-hint')?.remove();
      target.setAttribute('aria-expanded',String(hintOpen));
      if(hintOpen) {
        const hint=document.createElement('p');
        hint.className='ft-field-hint'; hint.setAttribute('role','status'); hint.textContent=fieldHints[gameId];
        field.querySelector('header').after(hint);
        if(window.AstroVoiceLines?.['five-field-'+gameId]?.src) {
          window.AstroVoice?.play(false,{id:'five-field-'+gameId,speaker:'kepler',text:fieldHints[gameId],exactOnly:true});
        }
      } else window.AstroVoice?.stop();
      return;
    }
    if(name==='clue'||name==='back-answer') {
      algebraView=name==='clue'; render(true);
      if(!algebraView) root.querySelector('[data-ft=clue]')?.focus({preventScroll:true});
      return;
    }
    if(name==='inspect'||name==='uninspect') {
      instrumentView=name==='inspect'; hintOpen=false; render(true);
      if(!instrumentView) {
        const toggle=root.querySelector('.ft-inspect');
        (toggle?.offsetWidth ? toggle : root.querySelector('.ft-replay button'))?.focus({preventScroll:true});
      }
      return;
    }
    if (name==='dismiss') {
      root.querySelector('#ft-answer')?.blur();
      document.activeElement?.blur();
      root.querySelector('.ft-page')?.removeAttribute('data-ft-keyboard');
      root.querySelector('h1')?.focus({preventScroll:true});
      return;
    }
    pending=true;
    const p = cards[index];
    try {
      if (name==='exit') {await tail; if(active()) onExit(); return;}
      feedback='';
      if (name==='brief') {
        if (phase==='answer') writtenAnswer=root.querySelector('#ft-answer').value;
        reviewingStory=true;
      }
      if (name==='resume') reviewingStory=false;
      if (name==='models') {phase='equation'; await checkpoint();}
      if (name==='pick' && phase==='equation') {
        if (Number(target.dataset.index)!==p.correct) {
          root.querySelector('.ft-work h1').textContent='המשוואה לא מתאימה לסיפור';
          const previous=root.querySelector('[data-ft-retry]');
          previous?.removeAttribute('data-ft-retry');
          previous?.removeAttribute('aria-describedby');
          target.setAttribute('data-ft-retry','');
          target.setAttribute('aria-describedby','ft-feedback');
          return mistake(modelReasons[gameId][level*2+index]+' נסי משוואה אחרת.');
        }
        phase='answer';
        await checkpoint();
      }
      if (name==='check' && phase==='answer') {
        const field = root.querySelector('#ft-answer');
        const normalized = field.value.trim().replace(/[−–]/g,'-').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776));
        if (!/^[+-]?\d+$/.test(normalized)) {field.focus(); return mistake('כתבי מספר שלם ובדקי אותו במשוואה.');}
        if (Number(normalized)!==p.answer) {
          field.select();
          const format=new Intl.NumberFormat('he-IL',{maximumFractionDigits:6});
          const [left,right]=substituteSides(p.model,Number(normalized)).map(v=>format.format(v));
          return mistake('המספר לא מתאים. משמאל '+left+' ומימין '+right+'. נסי לאזן.');
        }
        fresh = await write(async () => {
          const awarded = await recordFiveTransfer(gameId,level,index,attempt);
          if (awarded || readFive().transfers.includes([gameId,level,index].join('/')) || !active()) return awarded;
          // Another tab owns the newer draft. Credit this solved story without closing the other tab's work.
          return recordFiveTransfer(gameId,level,index);
        });
        phase='done';
      }
      if (name==='next') {
        if (phase!=='done') {
          const old=attempt;
          await write(() => finishFive(gameId,level,'transfer',old,false));
        }
        index=1-index; attempt=newFiveAttempt(); phase='brief'; fresh=false; writtenAnswer=''; reviewingStory=false;
        stageDraft=fiveDraftWriter(gameId,level,'transfer',attempt);
        lab=storyInstrument(cards[index]); dial=lab.initial; hintOpen=false;
        await checkpoint();
      }
      render(true);
    } catch {
      if (active()) root.querySelector('.ft-feedback').textContent='השמירה לא הסתיימה. אפשר ללחוץ שוב.';
    } finally { pending=false; }
  }
  root.addEventListener('click',handle);
  root.addEventListener('submit',handle);
  root.addEventListener('focusin',fitKeyboard);
  root.addEventListener('input',changeDial);root.addEventListener('change',changeDial);
  window.visualViewport?.addEventListener('resize',fitKeyboard);
  render();
  checkpoint().catch(() => { if(active()) root.querySelector('.ft-feedback').textContent='השמירה אינה זמינה כרגע.'; });
  return () => {
    disposed=true;stopClock();observer?.disconnect();
    root.removeEventListener('input',changeDial);root.removeEventListener('change',changeDial);
    root.removeEventListener('click',handle);root.removeEventListener('submit',handle);
    root.removeEventListener('focusin',fitKeyboard);
    window.visualViewport?.removeEventListener('resize',fitKeyboard);
  };
}
