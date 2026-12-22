// One flight: five puzzles, or eight in the exam. It asks, answers a mistake
// with what that number would do in the puzzle, fills the found number in, and
// ends with what she solved on her own and where to go next.
import { flightQuestionText, readEquation } from './math-speech.js';
import { flightQuestions } from './math-puzzles.js';
import { mathField } from './math-field.js';
import { mathVoice } from './math-narration.js';
import { mistakeNote } from './math-feedback.js';
import { drawPuzzle, escape, icon, prose, textMath } from './math-drawing.js';
import { mountLanding } from './math-landing.js';
import { outcome, readyToMoveOn, stageNames } from './math-progress.js';

export const worldNames = ['כוכב הסדרות', 'כוכב הפעולות', 'כוכב המכונות', 'כוכב המסלולים'];
export const planetArt = ['./assets/world-violet.webp', './assets/world-mint.webp', './assets/world-amber.webp', './assets/world-blue.webp'];
const letters = ['א', 'ב', 'ג', 'ד'];
const guides = ['math-sequence', 'math-operation', 'math-machine', 'math-path'];
const wholeNumber = value => Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : 0;
const bounded = (value, max) => Math.max(0, Math.min(max, wholeNumber(value)));
const plain = value => String(value).replace(/[\u2066-\u2069]/g, '');

export const routeName = field => field ? 'משימת שטח' : 'חידות הכוכב';
export function flightTitle({ world, mode, field }) {
  return mode === 'exam' ? 'טיסת מבחן' : mode === 'daily' ? 'האתגר היומי' : field ? mathField.stations[world].name : worldNames[world];
}

function chirp(allowed, complete = false) {
  if (!allowed || window.AstroVoice.muted) return;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    const ctx = new Audio();
    const silence = () => {
      if (!window.AstroVoice.muted || ctx.state === 'closed') return;
      window.removeEventListener('academy-audio-mute', silence);
      ctx.close().catch(() => {});
    };
    window.addEventListener('academy-audio-mute', silence);
    const notes = complete ? [523, 659, 784, 1047] : [587, 740];
    notes.forEach((hz, i) => {
      const oscillator = ctx.createOscillator(), volume = ctx.createGain(), at = ctx.currentTime + i * 0.1;
      oscillator.type = 'sine';
      oscillator.frequency.value = hz;
      volume.gain.setValueAtTime(1e-3, at);
      volume.gain.exponentialRampToValueAtTime(0.055, at + 0.018);
      volume.gain.exponentialRampToValueAtTime(1e-3, at + 0.19);
      oscillator.connect(volume);
      volume.connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.2);
      if (i === notes.length - 1) oscillator.onended = () => {
        window.removeEventListener('academy-audio-mute', silence);
        if (ctx.state !== 'closed') ctx.close().catch(() => {});
      };
    });
  } catch {
    // A round is complete without its chime.
  }
}

const planetList = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' ו' + names.at(-1);

let active = null;
export const activeFlight = () => active;

export function launchMission({ world = 0, level = 0, seed = Date.now(), mode = 'practice', field = false, draft = null,
  sound = false, firstCompletion = false, replay, onward = () => null, onCheckpoint = () => {}, onFinish = () => {}, onExit = () => {} } = {}) {
  if (active?.open) { active.focus(); return; }
  const sourceFocus = document.activeElement;
  world = bounded(world, 3);
  level = bounded(level, stageNames.length - 1);
  seed = wholeNumber(seed);
  const exam = mode === 'exam', daily = mode === 'daily', practice = !exam && !daily;
  const title = flightTitle({ world, mode, field });
  const questions = flightQuestions({ world, level, seed, mode, field }), total = questions.length;
  const history = [];
  let index = 0, selected = null, mistakes = [], hintVisible = false, usedHint = false, solved = false, finished = false;
  // Regenerate the questions from the seed and restore only learner input.
  if (draft && Number.isInteger(draft.index) && draft.index >= 0 && draft.index < total) {
    const choices = draft.history;
    const validChoice = value => Number.isInteger(value) && value >= 0 && value < 4;
    if (Array.isArray(choices) && (choices.length === draft.index || !exam && choices.length === draft.index + 1)
        && choices.every((entry, i) => entry && validChoice(entry.selected) && (exam || entry.selected === questions[i].answer))) {
      index = draft.index;
      for (const [i, entry] of choices.entries()) {
        const q = questions[i], correct = entry.selected === q.answer;
        history.push({ q, selected: entry.selected, correct, firstTry: correct && entry.firstTry === true, usedHint: entry.usedHint });
      }
      solved = !exam && history.length > index;
      if (solved && index + 1 < total) {
        // She left on a solved puzzle. The map offers the next one, so open it.
        index++;
        solved = false;
      } else {
        mistakes = !exam && Array.isArray(draft.mistakes)
          ? [...new Set(draft.mistakes.filter(choice => validChoice(choice) && choice !== questions[index].answer))] : [];
        hintVisible = !exam && draft.hintVisible === true;
        usedHint = !exam && (draft.usedHint === true || hintVisible);
        selected = solved ? questions[index].answer
          : validChoice(draft.selected) && !mistakes.includes(draft.selected) ? draft.selected : null;
      }
    }
  }
  function checkpoint() {
    if (!finished) return onCheckpoint({
      index, selected, mistakes, hintVisible, usedHint,
      history: history.map(({ selected, firstTry, usedHint }) => ({ selected, firstTry, usedHint })),
    });
  }
  let endView = 'summary', reviewIndex = 0, next = null, completionCrew = null;

  const dialog = document.createElement('dialog');
  dialog.className = 'flight-dialog';
  dialog.addEventListener('close', () => window.AstroVoice.clearLayer(dialog), { once: true });
  dialog.dir = 'rtl';
  dialog.setAttribute('aria-label', title);
  dialog.tabIndex = -1;
  const pageOverflow = document.body.style.overflow;
  document.body.append(dialog);
  document.body.style.overflow = 'hidden';
  active = dialog;

  const say = message => {
    const live = dialog.querySelector('.flight-sr');
    if (live) live.textContent = message;
  };
  const goFocus = selector => {
    const element = dialog.querySelector(selector);
    revealSheet(element);
    element?.focus({ preventScroll: true });
  };
  // The checkpoint is already saved, so leaving needs no question of its own.
  const leaveTo = action => {
    dialog.addEventListener('close', action, { once: true });
    dialog.close();
  };
  function result() {
    const correct = history.filter(entry => entry.correct).length;
    const hinted = history.filter(entry => entry.usedHint === true).length;
    return { world, level, correct, score: correct * 10, hinted, mode };
  }
  function finish() {
    if (finished) return;
    finished = true;
    if (onFinish(result()) === false) return;
    next = practice ? onward() : null;
    chirp(sound, true);
    render();
    goFocus('.flight-result-title');
  }
  function advance() {
    if (index + 1 === total) { finish(); return; }
    index++;
    selected = null;
    mistakes = [];
    hintVisible = usedHint = solved = false;
    render();
    goFocus('.flight-question');
  }
  function commit() {
    if (selected === null || solved || mistakes.includes(selected)) return;
    const q = questions[index], correct = selected === q.answer;
    if (exam || correct) {
      history.push({ q, selected, correct, firstTry: correct && !mistakes.length && !usedHint, usedHint });
      if (exam) { advance(); return; }
      solved = true;
      chirp(sound);
      render();
      say('נכון! הרווחת 10 נקודות.');
    } else {
      hintVisible = false;
      mistakes.push(selected);
      const note = mistakeNote(q, selected);
      selected = null;
      render();
      say('נסי תשובה אחרת. ' + plain(note));
    }
    goFocus('.flight-feedback');
  }
  function choose(choice) {
    if (finished || solved || mistakes.includes(choice)) return;
    selected = choice;
    if (checkpoint() === false) return;
    for (const button of dialog.querySelectorAll('[data-choice]')) {
      const chosen = Number(button.dataset.choice) === choice;
      button.classList.toggle('is-selected', chosen);
      button.setAttribute('aria-pressed', String(chosen));
    }
    // Her number goes into the puzzle, so she can look at it there before checking.
    dialog.querySelector('.flight-puzzle').innerHTML = drawPuzzle(questions[index], { trial: questions[index].options[choice] });
    fitPuzzle();
    dialog.querySelector('[data-action="check"]').disabled = false;
    goFocus(`[data-choice="${choice}"]`);
  }

  // ---- Fitting a screen to the window --------------------------------------
  // First tighten the card, then let the explanation of a solved puzzle replace
  // the answers, then fold it, and only then break the card into focusable
  // pages. Live controls are reused, never copied. Paging has a class of its
  // own, because the story invitation shows and hides itself through [hidden];
  // it takes only room that is left over, so it is not measured here.
  let sheets = [], sheetIndex = 0, sheetNav = null, foldedBySize = false;
  function showSheet(at) {
    sheetIndex = Math.max(0, Math.min(at, sheets.length - 1));
    sheets.forEach((sheet, i) => sheet.forEach(element => element.classList.toggle('is-off-page', i !== sheetIndex)));
    if (!sheetNav) return;
    sheetNav.querySelector('output').textContent = 'עמוד ' + (sheetIndex + 1) + ' מתוך ' + sheets.length;
    sheetNav.firstElementChild.disabled = sheetIndex === 0;
    sheetNav.lastElementChild.disabled = sheetIndex + 1 === sheets.length;
  }
  // A long expression stays on one line: measure it at full size, then shrink it to its place.
  // Borders keep their width, so the first shrink can leave a little to correct.
  function fitPuzzle() {
    for (const drawing of dialog.querySelectorAll('.flight-equation,.flight-map')) {
      drawing.style.removeProperty('--fit');
      drawing.classList.remove('is-wrapped');
      const room = drawing.parentElement.clientWidth;
      let fit = 1;
      for (let pass = 0; pass < 2; pass++) {
        const wanted = Math.max(drawing.scrollWidth, ...[...drawing.children].map(part => part.scrollWidth));
        if (!room || wanted <= room) break;
        fit *= room / wanted * 0.99;
        drawing.style.setProperty('--fit', fit.toFixed(3));
      }
      // A chain can go on to a second line, which is better than numbers she cannot read.
      if (drawing.matches('.is-chain') && parseFloat(getComputedStyle(drawing).fontSize) < 17) {
        drawing.style.removeProperty('--fit');
        drawing.classList.add('is-wrapped');
      }
    }
  }
  function fitFlightSheet() {
    const card = dialog.querySelector('.flight-card,.flight-result');
    if (!card || !dialog.open) return;
    fitPuzzle();
    const prior = sheetNav ? sheetIndex : 0;
    dialog.querySelector('.sheet-nav')?.remove();
    for (const element of sheets.flat()) element.classList.remove('is-off-page');
    sheets = []; sheetNav = null;
    card.classList.remove('is-tight', 'is-short', 'flight-paged');
    card.classList.add('is-measuring');
    layOut(card, prior);
    card.classList.remove('is-measuring');
  }
  function layOut(card, prior) {
    const solution = card.querySelector('.math-solution');
    if (solution && foldedBySize) { solution.open = true; foldedBySize = false; }
    const fits = () => card.scrollHeight <= card.clientHeight + 1;
    if (fits()) return;
    for (const step of ['is-tight', 'is-short']) {
      card.classList.add(step);
      fitPuzzle();
      if (fits()) return;
    }
    if (solution?.open && !solution.dataset.opened) {
      solution.open = false;
      foldedBySize = true;
      if (fits()) return;
    }
    card.classList.add('flight-paged');
    sheetNav = document.createElement('nav');
    sheetNav.className = 'sheet-nav';
    sheetNav.setAttribute('aria-label', 'דפי המשימה');
    sheetNav.innerHTML = '<button type="button">→ אחורה</button><output aria-live="polite"></output><button type="button">הלאה ←</button>';
    card.after(sheetNav);
    // Groups that do not form a box of their own are paged by what they hold.
    const elements = [...card.children].flatMap(element => getComputedStyle(element).display === 'contents' ? [...element.children] : [element])
      .filter(element => getComputedStyle(element).display !== 'none');
    for (const element of elements) element.classList.add('is-off-page');
    let page = [];
    for (const element of elements) {
      element.classList.remove('is-off-page');
      if (page.length && !fits()) {
        page.forEach(previous => previous.classList.add('is-off-page'));
        sheets.push(page);
        page = [];
      }
      page.push(element);
    }
    if (page.length) sheets.push(page);
    if (sheets.length < 2) {
      sheetNav.remove();
      sheetNav = null;
      return;
    }
    sheetNav.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      showSheet(sheetIndex + (button === sheetNav.firstElementChild ? -1 : 1));
      const first = sheets[sheetIndex][0];
      first.tabIndex = -1;
      first.focus({ preventScroll: true });
    });
    showSheet(prior);
  }
  function revealSheet(element) {
    if (!element || !sheetNav) return;
    const target = sheets.findIndex(page => page.some(item => item === element || item.contains(element)));
    if (target >= 0 && target !== sheetIndex) showSheet(target);
  }
  let fitFrame = 0;
  const scheduleFit = () => {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(fitFlightSheet);
  };
  // The dynamic viewport can finish resizing after the orientation event.
  const sizeObserver = new ResizeObserver(scheduleFit);
  sizeObserver.observe(dialog);
  window.addEventListener('resize', scheduleFit);
  document.fonts?.ready.then(() => { if (dialog.open) scheduleFit(); });

  // ---- Narration -----------------------------------------------------------
  function narrate() {
    const q = questions[index], worldGuide = field ? 'math-field' : guides[q.world];
    const id = finished ? 'math-result' : solved ? 'math-correct' : hintVisible ? 'math-hint' : mistakes.length ? 'math-retry' : worldGuide;
    let text;
    if (finished && endView === 'review') {
      const { q: solvedPuzzle } = history[reviewIndex];
      text = [solvedPuzzle.prompt, 'התשובה היא ' + readEquation(solvedPuzzle.options[solvedPuzzle.answer]) + '.', readEquation(solvedPuzzle.explanation)].join(' ');
    } else if (finished && endView === 'landing') text = dialog.querySelector('.landing-instructions')?.textContent;
    else if (finished) text = [...dialog.querySelectorAll('.flight-totals,.flight-recap')].map(element => element.innerText).join('. ');
    else if (!finished) {
      const note = mistakes.length ? readEquation(plain(mistakeNote(q, mistakes.at(-1)))) : q.retry;
      text = solved ? 'נכון! ' + readEquation(q.explanation) : hintVisible ? q.hint : flightQuestionText({ ...q, retry: note }, exam, mistakes);
    }
    let recordingId, guideId = id;
    if (!finished && !solved && (hintVisible || !mistakes.length)) {
      const lines = window.AstroVoiceLines, guide = mathVoice.guide(q, field), hint = mathVoice.hint(q);
      if (lines?.[guide.id]?.text === guide.text) guideId = guide.id;
      if (hintVisible && lines?.[hint.id]?.text === q.hint) recordingId = hint.id;
    }
    const place = finished && endView === 'review' ? 'review-' + reviewIndex : index;
    window.AstroVoice.setNarration({ id: text ? 'math-question-' + place + '-' + id : id,
      recordingId, guideId, speaker: 'kepler', text, deviceText: text }, dialog);
  }

  // ---- Drawing -------------------------------------------------------------
  function headView(line, steps) {
    const planet = finished && !practice || exam || daily ? questions[finished ? 0 : index].world : world;
    return `<img class="flight-sky" src="${planetArt[planet]}" alt=""><header class="flight-head">
      <img class="flight-planet" src="${planetArt[planet]}" alt=""><div class="flight-id"><strong>${escape(title)}</strong><span>${line}</span></div>
      <academy-voice></academy-voice><button class="flight-exit" type="button" data-action="exit">${icon('exit', 18)}<span>למפה</span></button>
      <div class="flight-track" aria-hidden="true">${steps}</div></header>`;
  }
  const frame = (line, body, view, steps = '') => {
    dialog.dataset.view = view;
    dialog.innerHTML = `<div class="flight-stage">${headView(line, steps)}${body}</div><div class="flight-sr" aria-live="polite" aria-atomic="true"></div>`;
  };
  function noteView(q) {
    if (solved) return `<section class="flight-feedback flight-right" tabindex="-1"><strong>${icon('check', 20)}נכון!</strong>
      <details class="math-solution" open><summary>דרך הפתרון</summary><p>${prose(q.explanation)}</p></details></section>`;
    if (hintVisible) return `<aside class="flight-tip" id="flight-hint-content" tabindex="-1"><strong>${icon('light', 20)}רמז</strong><p>${prose(q.hint)}</p></aside>`;
    if (mistakes.length) return `<section class="flight-feedback flight-again" tabindex="-1"><strong>${icon('retry', 18)}עוד לא. בדקי שוב:</strong><p>${prose(mistakeNote(q, mistakes.at(-1)))}</p></section>`;
    const first = index === 0;
    return `<p class="flight-cue${first ? '' : ' is-keys'}">${!first ? 'אפשר לבחור גם במקשים 1 עד 4.' : exam
      ? 'בחרי תשובה והמשיכי. את התשובות הנכונות תראי בסוף.' : 'בחרי תשובה. היא תופיע במקום החסר, ואז אפשר לבדוק.'}</p>`;
  }
  function questionView() {
    const q = questions[index];
    // Keep dismissed guesses in place while numbering only playable choices,
    // so the shortcut and the spoken ordinal refer to the same button.
    let remaining = 0;
    const options = q.options.map((option, i) => {
      const missed = mistakes.includes(i), right = solved && i === q.answer, position = missed ? 0 : ++remaining;
      const css = right ? ' is-correct' : missed ? ' is-missed' : selected === i ? ' is-selected' : '';
      const mark = right ? icon('check', 18) : missed ? icon('close', 15) : letters[position - 1];
      return `<button class="flight-option${css}" type="button" data-choice="${i}" ${missed || solved ? 'disabled' : `aria-keyshortcuts="${position}"`} aria-pressed="${i === selected}"><span class="flight-option-letter" aria-hidden="true">${mark}</span><span>${textMath(option)}</span></button>`;
    }).join('');
    const last = index + 1 === total;
    const label = solved ? last ? 'לסיכום המשימה' : 'לחידה הבאה' : exam ? last ? 'לסיום' : 'להמשיך' : 'בדיקה';
    const hint = exam || solved ? '' : `<button class="flight-secondary flight-hint" type="button" data-action="hint" aria-expanded="${hintVisible}" aria-controls="flight-hint-content"${hintVisible ? ' aria-label="הסתרת הרמז"' : ''}>${icon('light', 18)}${hintVisible ? 'הסתרה' : 'רמז'}</button>`;
    const steps = questions.map((_, i) => `<i class="${i < index || i === index && solved ? 'done' : i === index ? 'current' : ''}"></i>`).join('');
    frame(`<b>חידה ${index + 1} מתוך ${total}</b><i>· ${practice ? stageNames[level] : worldNames[q.world]}</i>`,
      `<section class="flight-card" data-state="${solved ? 'solved' : 'open'}"><h2 class="flight-question" tabindex="-1">${prose(q.prompt)}</h2>
      <div class="flight-puzzle">${drawPuzzle(q, { solved, trial: selected === null ? null : q.options[selected] })}</div>
      <div class="flight-options" role="group" aria-label="בחירת תשובה">${options}</div>
      <div class="flight-note">${noteView(q)}</div>
      <div class="flight-actions"><button class="flight-primary" type="button" data-action="${solved ? 'next' : 'check'}" ${selected === null ? 'disabled' : ''}>${label}${icon('back', 18)}</button>${hint}</div></section>`, 'question', steps);
  }
  function recapText(independent, known) {
    if (exam) {
      const missed = [...new Set(history.filter(entry => !entry.correct).map(entry => entry.q.world))].map(at => worldNames[at]);
      return missed.length ? 'כדאי לקרוא את הפתרונות של ' + planetList(missed) + '.' : 'כל התשובות נכונות, בלי רמזים ובלי בדיקה בדרך.';
    }
    const stars = firstCompletion ? ' קיבלת שלושה כוכבי למידה על שלב חדש.' : '';
    const alone = !known ? '' : independent === total ? 'פתרת את כל החידות לבד, בניסיון ראשון.'
      : independent === 0 ? 'פתרת את כל החידות, בעזרת רמז או ניסיון נוסף.'
        : 'פתרת לבד, בניסיון ראשון, ' + independent + ' מתוך ' + total + '.';
    if (daily) return (alone + ' מחר יחכו כאן חמש חידות חדשות.').trim();
    const advice = !next ? '' : readyToMoveOn(history) ? ' אפשר להמשיך לשלב הבא.' : ' עוד חמש חידות כאלה יכינו אותך לשלב הבא.';
    return (alone + stars + advice).trim();
  }
  const planetWithStage = target => (target.field === field ? '' : routeName(target.field) + ' · ') + stageNames[target.level];
  function summaryView() {
    const { score, correct, hinted } = result();
    // Rounds saved by an early version do not say whether a hint was opened.
    const known = history.every(entry => typeof entry.usedHint === 'boolean');
    const independent = history.filter(entry => entry.firstTry).length, moveOn = !next || readyToMoveOn(history);
    const hintNote = hinted === 1 ? 'ביקשת רמז בחידה אחת.' : 'ביקשת רמז ב־' + hinted + ' חידות.';
    const strip = history.map((entry, i) => {
      const how = known || exam ? outcome(entry, exam) : { id: 'alone', icon: 'check', text: 'נפתרה' };
      return `<li><button type="button" class="is-${how.id}" data-review="${i}" aria-label="חידה ${i + 1}, ${how.text}. לפתרון">${icon(how.icon, 20)}<b>${i + 1}</b><span>${how.text}</span></button></li>`;
    }).join('');
    const button = (action, text, main) => `<button type="button" data-action="${action}" class="flight-${main ? 'primary' : 'secondary'}">${text}${main ? icon('back', 18) : ''}</button>`;
    // Two offers, the better one first.
    const map = ['quit', 'למפת הכוכבים'], notebook = ['review', 'מחברת הפתרונות'], again = ['replay', 'עוד 5 חידות באותו שלב'];
    const ahead = next && ['onward', 'לשלב הבא: ' + planetWithStage(next)];
    const offers = exam && correct < total ? [notebook, map] : !practice ? [map, notebook] : !next ? [map, again] : moveOn ? [ahead, again] : [again, ahead];
    const actions = offers.map(([action, text], at) => button(action, text, at === 0)).join('');
    const more = exam ? '' : `<div class="result-more">${practice ? button('review', 'מחברת הפתרונות') : ''}${button('landing', 'נחיתת בונוס')}${practice && next ? button('quit', 'למפה') : ''}</div>`;
    frame(practice ? stageNames[level] : exam ? '<b>8 חידות</b><i>מכל הכוכבים</i>' : '5 חידות להיום', `<section class="flight-result">
      <img class="result-art" src="${planetArt[world]}" alt="">
      <div class="result-main"><h2 class="flight-result-title" tabindex="-1">${exam ? 'השלמת את טיסת המבחן!' : daily ? 'השלמת את האתגר היומי!' : 'המשימה הושלמה!'}</h2>
      <div class="flight-totals"><div><strong><bdi dir="ltr">${correct} / ${total}</bdi></strong><span>תשובות נכונות</span></div><div><strong><bdi dir="ltr">+${score}</bdi></strong><span>נקודות ניסיון</span></div></div>
      <ol class="result-strip" aria-label="החידות בסבב הזה">${strip}</ol>
      <p class="flight-recap">${recapText(independent, known)}</p>
      ${hinted && known && !exam ? `<p class="flight-hint-note">${hintNote}</p>` : ''}</div>
      <div class="result-side"><div class="flight-actions">${actions}</div>${more}
      ${exam ? '' : '<div data-completion-crew></div>'}
      <middot-invitation data-mid-slot="thinking" data-mid-context="${hinted ? 'after-help' : 'after-round'}" data-mid-return="./math.html"></middot-invitation></div>
      </section>`, 'result');
    const moment = [mode, world, level, seed].join('-');
    const invitation = window.AstroPostcards?.resultPostcard('thinking', moment);
    if (invitation) dialog.querySelector('.result-side .flight-actions').after(invitation);
    const crewSlot = dialog.querySelector('[data-completion-crew]');
    if (!crewSlot) return;
    if (!completionCrew) {
      completionCrew = document.createElement('div');
      completionCrew.className = 'math-crew';
      completionCrew.setAttribute('data-crew-slot', '');
      window.AstroCrew?.show(completionCrew, 'thinking', 'complete', moment);
    }
    crewSlot.replaceWith(completionCrew);
  }
  function reviewView() {
    const entry = history[reviewIndex], q = entry.q;
    const verdict = entry.correct ? `<strong class="review-right">${icon('check', 18)}התשובה היא ${textMath(q.options[q.answer])}</strong>`
      : `<strong class="review-wrong">בחרת ${textMath(q.options[entry.selected])}. התשובה היא ${textMath(q.options[q.answer])}</strong><p>${prose(mistakeNote(q, entry.selected))}</p>`;
    frame(`<b>חידה ${reviewIndex + 1} מתוך ${total}</b><i>· מחברת הפתרונות</i>`, `<section class="flight-card review-page" data-state="solved">
      <h2 class="flight-question" tabindex="-1">${prose(q.prompt)}</h2>
      <div class="flight-puzzle">${drawPuzzle(q, { solved: true })}</div>
      <div class="review-answer">${verdict}<p>${prose(q.explanation)}</p></div>
      <nav class="review-pager" aria-label="דפדוף בחידות"><button type="button" class="flight-secondary" data-action="review-prev" ${reviewIndex === 0 ? 'disabled' : ''}>→ הקודמת</button>
      <button type="button" class="flight-primary" data-action="summary">לסיכום</button>
      <button type="button" class="flight-secondary" data-action="review-next" ${reviewIndex + 1 === total ? 'disabled' : ''}>הבאה ←</button></nav></section>`, 'review',
      history.map((_, i) => `<i class="${i === reviewIndex ? 'current' : 'done'}"></i>`).join(''));
  }
  function render() {
    if (checkpoint() === false) return;
    sheets = []; sheetNav = null; foldedBySize = false;
    if (!finished) questionView();
    else if (endView === 'review') reviewView();
    else if (endView === 'landing') {
      frame('משחק בונוס', '<section class="flight-result landing-page"></section>', 'landing');
      mountLanding(dialog.querySelector('.landing-page'), '<button type="button" class="landing-step" data-action="summary">לסיכום המשימה</button>');
    } else summaryView();
    narrate();
    fitFlightSheet();
  }
  function openEnd(view) {
    endView = view;
    render();
    goFocus(view === 'summary' ? '.flight-result-title' : view === 'review' ? '.flight-question' : '.landing-main');
  }

  dialog.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    if (target.hasAttribute('data-choice')) { choose(Number(target.dataset.choice)); return; }
    if (target.hasAttribute('data-review')) { reviewIndex = Number(target.dataset.review); openEnd('review'); return; }
    switch (target.dataset.action) {
      case 'check': commit(); break;
      case 'next': advance(); break;
      case 'hint':
        hintVisible = !hintVisible;
        usedHint = true;
        render();
        if (hintVisible) say(questions[index].hint);
        goFocus(hintVisible ? '.flight-tip' : '[data-action="hint"]');
        break;
      case 'replay': if (replay && finished) leaveTo(replay); break;
      case 'onward': if (next) leaveTo(() => next.start()); break;
      case 'review':
      case 'landing':
      case 'summary': openEnd(target.dataset.action); break;
      case 'review-prev':
      case 'review-next':
        reviewIndex += target.dataset.action === 'review-next' ? 1 : -1;
        openEnd('review');
        break;
      case 'quit':
      case 'exit': dialog.close(); break;
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target.closest('.math-solution summary')) event.target.closest('details').dataset.opened = 'true';
  });
  dialog.addEventListener('toggle', event => {
    if (event.target.matches('.math-solution') && event.target.dataset.opened) scheduleFit();
  }, true);
  dialog.addEventListener('keydown', event => {
    if (finished || event.altKey || event.ctrlKey || event.metaKey) return;
    if (solved) {
      // The explanation has the focus. Another press moves on; holding the key does not.
      if (event.key === 'Enter' && !event.repeat && event.target.matches?.('.flight-feedback')) { event.preventDefault(); advance(); }
      return;
    }
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      const option = dialog.querySelector('[data-choice][aria-keyshortcuts="' + event.key + '"]');
      if (option) choose(Number(option.dataset.choice));
    } else if (event.key === 'Enter' && event.target.matches?.('[data-choice][aria-pressed="true"]')) {
      // A second Enter on the chosen number checks it, so the keyboard never has to travel.
      event.preventDefault();
      if (!event.repeat) commit();
    }
  });
  dialog.addEventListener('close', () => {
    sizeObserver.disconnect();
    window.removeEventListener('resize', scheduleFit);
    cancelAnimationFrame(fitFrame);
    dialog.remove();
    if (active === dialog) active = null;
    document.body.style.overflow = pageOverflow;
    onExit();
    if (sourceFocus?.isConnected) sourceFocus.focus({ preventScroll: true });
  }, { once: true });
  render();
  dialog.showModal();
  fitFlightSheet();
  goFocus('.flight-question');
}
