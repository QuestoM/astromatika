import { transferProblems, mathTransferLines, readEquation } from './math-transfer-lines.js';
import { fiveTaskKey, readFive, newFiveAttempt, saveFiveDraft, recordFiveTransfer, finishFive } from './five-progress.js';

const narrations = new Map(mathTransferLines.map(line => [line.id, line]));
const art = {linear:'world-amber',balance:'physics-lab',graph:'research-voyage',scale:'knowledge/invention',chance:'supply-depot',growth:'knowledge/patterns'};
const clean = text => String(text).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const model = text => '<bdi dir="ltr" class="ft-math">' + clean(text) + '</bdi>';
const action = (name, label, primary=false) => '<button type="button" data-ft="' + name + '" class="' + (primary?'ft-primary':'ft-quiet') + '">' + clean(label) + '</button>';

export function mountFiveTransfer(root, api, {gameId,level,onExit}) {
  if (!document.querySelector('link[data-ft-style]')) {
    const css = document.createElement('link');
    css.rel='stylesheet'; css.href=new URL('./five-transfer.css?v=2',import.meta.url); css.dataset.ftStyle='';
    document.head.append(css);
  }
  const cards = transferProblems.filter(p => p.game === gameId && p.level === level);
  const progress = readFive();
  const slot = fiveTaskKey(gameId, level, 'transfer');
  const stored = progress.drafts[slot];
  const draft = stored && [0,1].includes(stored.index) && ['equation','answer'].includes(stored.step) ? stored : null;
  const first = cards.find(p => !progress.transfers.includes([gameId,level,p.index].join('/')));
  let index = draft?.index ?? first?.index ?? 0;
  let phase = draft?.step === 'answer' ? 'answer' : 'brief';
  let reviewingStory = false, writtenAnswer = '';
  let attempt = draft?.attemptId || newFiveAttempt();
  const scope = () => window.AstroAccounts?.scope() || 'guest';
  const owner = scope();
  let pending = false, disposed = false, feedback = '', fresh = false;
  let tail = Promise.resolve();
  const active = () => !disposed && scope() === owner;
  const write = fn => { tail = tail.catch(() => {}).then(() => scope() === owner ? fn() : undefined); return tail; };
  function checkpoint() {
    const id = attempt;
    const snapshot = {index,step:phase==='answer'?'answer':'equation'};
    return write(() => saveFiveDraft(gameId,level,'transfer',id,snapshot));
  }
  function speak(id) {
    const {text,character} = narrations.get(id);
    api.setNarration({id,text,speaker:character,auto:false});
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
    const screen = reviewingStory ? 'brief' : phase;
    let work, controls;
    if (screen==='brief') {
      work = '<h1 tabindex="-1">'+clean(p.title)+'</h1><p class="ft-prompt">'+clean(p.story)+'</p>'+
        '<p class="ft-question">'+clean(p.question)+'</p>';
      controls = reviewingStory ? action('resume',phase==='answer'?'בחזרה לתשובה שלי':'בחזרה למשוואות',true) :
        action('models','להפוך את הסיפור למשוואה',true) + action('next','לחידה האחרת');
    } else if (screen==='equation') {
      work = '<h1 tabindex="-1">איזו משוואה מתארת את הסיפור?</h1>'+
        '<p class="ft-unknown"><bdi dir="ltr">x</bdi> מסמן את '+clean(p.unknown)+'.</p><div class="ft-options">'+
        p.options.map((eq,i) => '<button type="button" data-ft="pick" data-index="'+i+'" aria-label="'+clean(readEquation(eq))+'">'+model(eq)+'</button>').join('')+'</div>';
      controls = action('brief','חזרה לסיפור');
    } else if (screen==='answer') {
      work = '<h1 tabindex="-1">'+clean(p.question)+'</h1><div class="ft-equation">'+model(p.model)+'</div>'+
        '<button type="button" class="ft-dismiss" data-ft="dismiss">סגירת מקלדת</button>' +
        '<form class="ft-form"><label for="ft-answer"><span>התשובה שלך · </span>'+clean(p.unit)+'</label>'+
        '<div><input type="text" id="ft-answer" autocomplete="off" dir="ltr" maxlength="14" value="'+clean(writtenAnswer)+'" inputmode="'+(p.answer<0?'text':'numeric')+'">'+
        '<button type="submit" class="ft-primary">לבדיקה</button></div></form>';
      controls = action('brief','חזרה לסיפור');
    } else {
      const checked = p.model.replaceAll('x',p.answer < 0 ? '('+String(p.answer).replace('-','−')+')' : String(p.answer));
      work = '<h1 tabindex="-1">'+clean(p.title)+'</h1><div class="ft-equation">'+model(checked)+'</div><p class="ft-prompt">'+clean(p.why)+'</p>';
      controls = action('next','לחידה האחרת',true);
    }
    const stage = {brief:'הסיפור',equation:'בונות משוואה',answer:'פותרות',done:'בודקות בסיפור'}[screen];
    root.innerHTML = '<section class="ft-page" data-ft-phase="'+screen+'" data-transfer-id="'+p.id+'" aria-label="אתגר מהחיים">'+
      '<header class="ft-nav">'+action('exit','→ לשלבי המשחק')+'<span>אתגר מהחיים · '+(index+1)+' מתוך 2</span></header>'+
      '<article class="ft-sheet" style="--ft-art:url(./assets/'+art[gameId]+'.webp)"><div class="ft-illustration" aria-hidden="true"></div>'+
      '<div class="ft-work"><small>'+stage+'</small>'+work+'<div class="ft-feedback" role="status">'+clean(feedback)+'</div></div></article>'+
      '<footer class="ft-actions">'+controls+(phase==='done'?'<small>★ '+(fresh?'נוספו 2 כוכבים':'ההישג כבר ביומן')+'</small>':'')+'</footer></section>';
    speak(screen==='brief' ? p.id+'-story' : screen==='done' ? p.id+'-why' : screen==='answer' ? 'five-transfer-solve' : p.id);
    fitKeyboard();
    if (focus) root.querySelector('h1')?.focus({preventScroll:true});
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
      if (name==='models') phase='equation';
      if (name==='pick' && phase==='equation') {
        if (Number(target.dataset.index)!==p.correct) return mistake('בדקי מה כל מספר בסיפור מייצג. אפשר לבחור שוב.');
        phase='answer';
        await checkpoint();
      }
      if (name==='check' && phase==='answer') {
        const field = root.querySelector('#ft-answer');
        const normalized = field.value.trim().replace(/[−–]/g,'-').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776));
        if (!/^[+-]?\d+$/.test(normalized)) {field.focus(); return mistake('כתבי מספר שלם ובדקי אותו במשוואה.');}
        if (Number(normalized)!==p.answer) {field.select(); return mistake('הציבי את המספר במקום איקס והשווי בין שני הצדדים. נסי שוב.');}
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
  window.visualViewport?.addEventListener('resize',fitKeyboard);
  render();
  checkpoint().catch(() => { if(active()) root.querySelector('.ft-feedback').textContent='השמירה אינה זמינה כרגע.'; });
  return () => {
    disposed=true;
    root.removeEventListener('click',handle);root.removeEventListener('submit',handle);
    root.removeEventListener('focusin',fitKeyboard);
    window.visualViewport?.removeEventListener('resize',fitKeyboard);
  };
}
