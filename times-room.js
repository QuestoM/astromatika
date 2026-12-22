import { signalDestination } from './times-relay.js';
import { pickTimesFact, timesOutcome, timesCalibration } from './times-engine.js';
import { byId, calibrationDone, calibrationIntro, calibrationView, drillLength, drillView, factors, factView, hubView, resultView, rowView, signalView, stagesView } from './times-views.js';
import * as storage from './times-progress.js';

const rowOf = val => factors.includes(Number(val)) ? Number(val) : 1;
const signalMessages = {
  saturn:'שבתאי עונה! מה שנראה כמו טבעת חלקה הוא המון גושי קרח ואבנים קטנות, שכל אחד מהם מקיף את שבתאי בעצמו.',
  moon:'הירח עונה! מהחלון בכדור הארץ רואים כמעט תמיד את אותו הצד של הירח. הירח מסתובב סביב עצמו פעם אחת בדיוק בזמן שהוא מקיף אותנו.',
  mars:'מאדים עונה! השקיעה שם יכולה להיראות כחולה ליד השמש. האבק באוויר מפזר את האור אחרת מהאוויר בכדור הארץ.',
};
const calibrationDigits = [3,8,5];
const accountScope = () => globalThis.AstroAccounts?.scope() || 'guest';

// A revealed product is study material. An immediate drill on the same pair is assisted.
const localStudy = new Map();
function hintHistory() {
  const scope = accountScope();
  try { return JSON.parse(sessionStorage.getItem('astro.times.study.' + scope)) || localStudy.get(scope) || {}; }
  catch { return localStudy.get(scope) || {}; }
}
function markStudied(id) {
  const scope = accountScope(), fact = byId.get(id);
  const recent = Object.fromEntries(Object.entries(hintHistory()).filter(([,at]) => Date.now() - at < 600_000));
  recent[id] = recent[fact.b + 'x' + fact.a] = Date.now();
  localStudy.set(scope,recent);
  try {
    sessionStorage.setItem('astro.times.study.' + scope, JSON.stringify(recent));
  } catch { /* Some browser sessions disable sessionStorage. */ }
}
function recentlyStudied(id) { return Date.now() - Number(hintHistory()[id] || 0) < 600_000; }

export function mountTimesRoom(root, api) {
  const path = api.path || [];
  const owner = accountScope();
  let summary = storage.readTimes(), disposed = false, busy = false, run = null, runId = '';
  let repair = false, repaired = false;
  // The wrong number stays in memory only while its feedback is on screen.
  let screen = '', calibrationStep = -1, samples = [], typed = '', slip;
  let interrupted = false, ready = false, activeSince = null, elapsed = 0, frame = 0;
  const pageAlive = () => !disposed && owner === accountScope();
  // The phone's own keyboard hides part of the window, or shrinks all of it.
  // Zooming in also shows less of the page, but leaves the digits on screen useful.
  const keyboardOpen = () => {
    const view = window.visualViewport, height = view ? view.height * view.scale : innerHeight;
    return !!document.activeElement?.matches('[data-mt-answer]') && (height < innerHeight - 100 || height < 260);
  };

  function narrate(id, fallback = '', auto = true) {
    const line = globalThis.AstroVoiceLines?.[id];
    api.setNarration({id, speaker:'kepler', text:line?.text || fallback, auto:auto && calibrationStep < 0});
  }
  function show(html, name) {
    screen = name;
    root.innerHTML = html;
    root.firstElementChild?.setAttribute('dir','rtl');
    // The field that had the keyboard is gone with the previous screen.
    resizeKeyboard();
  }
  function map() {
    const byRow = path[0] === 'row';
    show(byRow ? rowView(summary,rowOf(path[1])) : hubView(summary), 'map');
    narrate(byRow ? 'times-row' : 'times-relay-map');
  }
  function stopClock() {
    if (activeSince !== null) { elapsed += performance.now() - activeSince; activeSince = null; }
  }
  function clockChanged() {
    if (!ready || interrupted || document.hidden || !document.hasFocus() || document.documentElement.dataset.voiceSpeaker ||
        root.ownerDocument.querySelector('dialog[open]') || root.closest('[inert]')) {
      stopClock(); return;
    }
    if (activeSince === null) activeSince = performance.now();
  }
  function interrupt() {
    if (ready || frame) interrupted = true;
    stopClock();
  }
  function visibleChange() { if (document.hidden) interrupt(); else clockChanged(); }
  function startClock(resuming = false) {
    cancelAnimationFrame(frame);
    ready = false; interrupted = resuming || document.hidden || !document.hasFocus(); elapsed = 0; activeSince = null;
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      frame = 0; if (!pageAlive()) return;
      ready = true; clockChanged();
    }); });
  }
  function takeTime() {
    if (!ready || interrupted || document.hidden || !document.hasFocus() || document.documentElement.dataset.voiceSpeaker) return null;
    clockChanged(); stopClock();
    return Math.max(1,Math.round(elapsed));
  }
  function stopTiming() { ready=false;stopClock();cancelAnimationFrame(frame);frame=0; }
  function startQuestion(answers, mode, row) {
    // Return to the missed fact in the suggested row after other signals have
    // intervened. An intervening later encounter supersedes the old report.
    const lastReport = summary.recent[0];
    const missed = row && lastReport?.answers?.find(a =>
      (!a.correct || a.assisted) && byId.get(a.id).a === row && summary.cells[a.id].lastAt <= lastReport.at);
    const fact = pickTimesFact(summary,{row, recent:answers.map(a => a.id), responses:answers,
      reinforceId:missed?.id, turn:answers.length});
    return {mode, row, answers, current:fact.id, promptId:crypto.randomUUID(), phase:'question',
      helped:recentlyStudied(fact.id) || (summary.cells[fact.id].lastOutcome === 'miss' &&
        Date.now()-summary.cells[fact.id].lastAt < 600_000), startedAt:Date.now()};
  }
  function displayQuestion(resuming = false, transmit = false) {
    if (!pageAlive()) return;
    const fact = byId.get(run.current);
    const feedback = run.phase === 'feedback' && !repair;
    show(drillView(run,fact,summary,{repair,repaired,transmit,destination:signalDestination(runId),typed:slip}), 'play');
    typed = '';
    // The first slip of a round explains what to do with the tip beside it.
    // After that the voice reads the product she needs to remember.
    const missed = feedback && !repaired && run.answers.filter(answer => !answer.correct).length;
    const guide = transmit && missed === 1 && !run.answers.at(-1).correct;
    // The clock pauses during speech. Keep timed questions available to
    // play on demand so a quick response can still count as fast recall.
    if (guide) narrate('times-relay-repair');
    else narrate((feedback ? 'times-a-' : 'times-q-') + fact.id,
      feedback ? fact.a + ' כפול ' + fact.b + ' שווה ' + fact.answer : 'כמה הם ' + fact.a + ' כפול ' + fact.b + '?',
      feedback || repair || summary.timed === false);
    if (feedback) {
      stopTiming();
      root.querySelector('.mt-answer-tools .mt-primary')?.focus({preventScroll:true});
    } else {
      const input = root.querySelector('[data-mt-answer]');
      if (matchMedia('(pointer:fine)').matches) input?.focus({preventScroll:true});
      if (!repair) startClock(resuming);
    }
  }
  function resultOf(draft) {
    return {mode:draft.mode, row:draft.row, at:Date.now(), total:draft.answers.length, answers:draft.answers,
      correct:draft.answers.filter(item => item.correct).length, fast:draft.answers.filter(item => item.fast).length};
  }
  async function finish() {
    summary = await storage.finishTimes(runId,resultOf(run));
    if (pageAlive()) location.replace('#times/result/' + runId);
  }
  async function begin(mode, row, saved) {
    busy = true;
    try {
      runId = saved?.runId || storage.newTimesAttempt();
      if (saved) run = saved;
      else {
        run = startQuestion([], mode, row);
        summary = await storage.saveTimesDraft(runId,run);
      }
      if (!pageAlive()) return;
      if (run.answers.length >= drillLength) { await finish(); return; }
      displayQuestion(!!saved);
    } finally { busy = false; }
  }
  function updateInput(text) {
    typed = text.normalize('NFKC').replace(/[٠-٩]/g,c => String(c.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g,c => String(c.charCodeAt(0) - 1776)).replace(/[^0-9]/g,'').slice(0,3);
    const input = root.querySelector('[data-mt-answer]');
    if (input && input.value !== typed) input.value = typed;
  }
  async function submit(ev) {
    ev.preventDefault();
    if (busy || !typed || !pageAlive() || document.hidden || document.querySelector('dialog[open]')) return;
    const elapsedMs = takeTime();
    if (screen === 'calibrate' && calibrationStep >= 0) {
      const note = root.querySelector('[data-mt-note]');
      if (typed !== String(calibrationDigits[calibrationStep]) || elapsedMs === null) {
        typed = ''; root.querySelector('[data-mt-answer]').value = '';
        if (note) note.textContent = 'נסי להעתיק שוב את הספרה שמופיעה.';
        startClock(); return;
      }
      stopTiming(); samples.push(elapsedMs); calibrationStep++;
      if (calibrationStep < calibrationDigits.length) { calibration(); return; }
      busy=true;
      try {
        summary=await storage.setTimesCalibration(timesCalibration(samples));
        if (!pageAlive()) return;
        calibrationStep = -1;
        show(calibrationDone(),'calibrate');
        narrate('times-calibration');
      } finally {busy=false;}
      return;
    }
    if (screen === 'play' && repair) {
      slip = Number(typed);
      repaired = slip === byId.get(run.current).answer;
      repair = false; displayQuestion(true);
      return;
    }
    if (screen !== 'play' || run.phase !== 'question') return;
    busy = true; stopTiming();
    const answer = slip = Number(typed);
    const response = {id:run.current, attemptId:run.promptId, at:run.startedAt, answer,
      elapsedMs: summary.timed !== false ? elapsedMs : null, extraMs:summary.extraMs || 0,
      assisted:run.helped || recentlyStudied(run.current)};
    const outcome = timesOutcome(response);
    const answered = {...run,phase:'feedback', answers:[...run.answers,{id:run.current,correct:outcome.correct,
      fast:outcome.fast,assisted:outcome.assisted}]};
    try {
      summary = await storage.recordTimesAnswer(runId,response,answered);
      run = summary.drafts.find(draft => draft.runId === runId) || answered;
      if (run.answers.length === drillLength) {
        // Close the run now; the sixth answer still gets its own feedback before the report.
        summary = await storage.finishTimes(runId,resultOf(run));
      }
      if (pageAlive()) {
        if (!outcome.correct) markStudied(response.id);
        displayQuestion(run.promptId !== response.attemptId,true);
      }
    } finally {busy=false;}
  }
  async function advance() {
    if (busy || run?.phase !== 'feedback') return;
    if (run.answers.length >= drillLength) { location.hash = 'times/result/' + runId; return; }
    busy = true;
    try {
      repair = false; repaired = false; slip = undefined;
      const next = startQuestion(run.answers, run.mode,run.row);
      summary = await storage.saveTimesDraft(runId,next);
      run = summary.drafts.find(draft => draft.runId === runId) || next; displayQuestion(run.promptId !== next.promptId);
    } finally {busy=false;}
  }
  function calibration() {
    typed = '';
    show(calibrationView(calibrationStep,calibrationDigits[calibrationStep],calibrationDigits.length), 'calibrate');
    narrate('times-calibration');
    if (matchMedia('(pointer:fine)').matches) root.querySelector('[data-mt-answer]')?.focus({preventScroll:true});
    startClock();
  }
  function action(event) {
    const b = event.target.closest('button');
    if (!b || busy) return;
    if (b.dataset.mtOpenRow) { location.hash='times/row/' + b.dataset.mtOpenRow; return; }
    if (b.dataset.mtFactor) {
      // On a phone the hundred squares are too small to hit one of them. A tap
      // opens its row, where every exercise has a button of a comfortable size.
      const small = b.closest('.mt-matrix') && Math.min(b.offsetWidth,b.offsetHeight) < 34;
      location.hash='times/' + (small ? 'row/' + b.dataset.mtFirst : 'fact/' + b.dataset.mtFirst + '/' + b.dataset.mtFactor);
      return;
    }
    if (b.hasAttribute('data-mt-repair') && run?.phase === 'feedback') {
      repair = true; repaired = false; displayQuestion(true); return;
    }
    if (b.hasAttribute('data-mt-reveal')) { repair = false; displayQuestion(true); return; }
    if (b.hasAttribute('data-mt-calibrate')) { calibrationStep=0;samples=[];calibration();return; }
    if (b.hasAttribute('data-mt-next')) { advance(); return; }
    if (b.hasAttribute('data-mt-digit')) updateInput(typed + b.dataset.mtDigit);
    if (b.hasAttribute('data-mt-delete')) updateInput(typed.slice(0,-1));
  }
  function input(event) { if (event.target.matches('[data-mt-answer]')) updateInput(event.target.value); }
  async function change(event) {
    if (event.target.matches('[data-mt-row]')) {if (event.target.value) location.hash='times/row/' + rowOf(event.target.value);return;}
    if (event.target.matches('[data-mt-timed]')) summary = await storage.setTimesTiming(event.target.checked);
  }
  function key(event) {
    const cell = event.target.closest?.('.mt-matrix .mt-cell');
    if (cell && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault();
      const a = Number(cell.dataset.mtFirst), b=Number(cell.dataset.mtFactor);
      const column = event.key === 'Home' ? 1 : event.key === 'End' ? 10 :
        Math.max(1,Math.min(10,b + Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')));
      const row = Math.max(1,Math.min(10,a + Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')));
      const target = root.querySelector('[data-mt-first="' + row + '"][data-mt-factor="' + column + '"]');
      if (target) { cell.tabIndex = -1; target.tabIndex = 0; target.focus(); }
      return;
    }
    if (run?.phase === 'feedback' && !repair && event.key==='Enter' && event.target.matches('[data-mt-feedback]')) {
      event.preventDefault(); advance(); return;
    }
    if (busy || event.isComposing || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
      root.ownerDocument.querySelector('dialog[open]') || !root.contains(document.activeElement) ||
      !root.querySelector('[data-mt-answer]') || event.target.matches('input,textarea,select')) return;
    if (/^[0-9]$/.test(event.key)) { event.preventDefault();updateInput(typed+event.key); }
    if (event.key === 'Backspace') { event.preventDefault();updateInput(typed.slice(0,-1)); }
  }
  function resizeKeyboard() {
    root.classList.toggle('mt-native-open', keyboardOpen());
  }
  function draw() {
    if (path[0] === 'play' || path[0] === 'resume') {
      const daily = path[1] !== 'row';
      const mode = daily ? 'daily' : 'row', row = daily ? 0 : rowOf(path[2]);
      const drafts = Object.values(summary.drafts || {});
      const saved = path[0] === 'resume' ? summary.draft : [summary.draft,...drafts].find(
        draft => draft?.mode === mode && draft.row === row);
      if (path[0] === 'resume' && !saved) {map();return;}
      begin(mode,row,saved); return;
    }
    if (path[0] === 'fact' && byId.has(path[1] + 'x' + path[2])) {
      const fact = byId.get(path[1] + 'x' + path[2]);
      markStudied(fact.id);
      show(factView(fact,summary.cells[fact.id],summary.cells),'fact'); narrate('times-a-' + fact.id,fact.a + ' כפול ' + fact.b + ' שווה ' + fact.answer); return;
    }
    if (path[0] === 'stages') {show(stagesView(summary),'stages');narrate(summary.mastered === 100 ? 'times-mastery' : 'times-stages');return;}
    if (path[0] === 'calibrate') { show(calibrationIntro(summary),'calibrate');narrate('times-calibration');return; }
    if (path[0] === 'signal') {
      const result = summary.recent.find(item => item.runId === path[1]);
      if (!result?.answers) { map(); return; }
      const dest = signalDestination(result.runId), id = 'times-relay-'+dest;
      const line = globalThis.AstroVoiceLines?.[id]?.text || signalMessages[dest];
      show(signalView(dest,line,result.runId),'signal');
      narrate(id,line);return;
    }
    if (path[0] === 'result' && summary.recent?.[0]) {
      const result = summary.recent.find(item => item.runId === path[1]) || summary.recent[0];
      show(resultView(result,summary),'result');narrate(result.answers?.some(a=>!a.correct||a.assisted)?'times-relay-reinforce':'times-relay-result');return;
    }
    map();
  }
  root.addEventListener('click',action);
  root.addEventListener('input',input);
  root.addEventListener('submit',submit);
  root.addEventListener('change',change);
  window.addEventListener('keydown',key);
  window.addEventListener('blur',interrupt);
  window.addEventListener('focus',clockChanged);
  window.addEventListener('pagehide',interrupt);
  window.addEventListener('academy-voice-change',clockChanged);
  document.addEventListener('visibilitychange',visibleChange);
  window.visualViewport?.addEventListener('resize',resizeKeyboard);
  const modalWatch = new MutationObserver(() => {
    if (document.querySelector('dialog[open]') || root.closest('[inert]')) interrupt();
  });
  modalWatch.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open','inert']});
  draw();
  function dispose() {
    disposed=true;stopTiming();
    root.removeEventListener('click',action);root.removeEventListener('input',input);root.removeEventListener('submit',submit);
    root.removeEventListener('change',change);window.removeEventListener('keydown',key);
    window.removeEventListener('blur',interrupt);window.removeEventListener('focus',clockChanged);
    window.removeEventListener('pagehide',interrupt);window.removeEventListener('academy-voice-change',clockChanged);
    document.removeEventListener('visibilitychange',visibleChange);window.visualViewport?.removeEventListener('resize',resizeKeyboard);
    modalWatch.disconnect();
  }
  dispose.refreshProgress = () => {
    if (!pageAlive() || busy) return;
    summary = storage.readTimes();
    if (screen !== 'play') {
      if (screen !== 'calibrate') draw();
      return;
    }
    const current = summary.drafts.find(draft => draft.runId === runId);
    if (!current && summary.recent.some(report => report.runId === runId)) {
      if (run.answers.length < drillLength) location.replace('#times/result/' + runId);
      return;
    }
    if (current && (current.promptId !== run.promptId || current.phase !== run.phase || current.helped !== run.helped)) {
      run=current;slip=undefined;displayQuestion(true);
    }
  };
  return dispose;
}
