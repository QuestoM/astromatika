import { timesFacts, pickTimesFact, timesOutcome, timesCalibration } from './times-engine.js';
import * as storage from './times-progress.js';

const factors = Array.from({length:10}, (_, index) => index + 1);
const byId = new Map(timesFacts.map(fact => [fact.id, fact]));
const tierNames = ['בתחילת הדרך', 'נפתר לבד', 'שליפה שוטפת', 'נזכר גם למחרת', 'נקלט לאורך זמן'];
const marks = ['·', '✓', '◆', '✦', '★'];
const drillLength = 6;
const rowOf = val => factors.includes(Number(val)) ? Number(val) : 1;
const factAt = (a,b) => byId.get(a + 'x' + b);
const pair = (fact, product = false) => '<bdi dir="ltr">' + fact.a + ' × ' + fact.b + (product ? ' = ' + fact.answer : '') + '</bdi>';
const link = (href, label, cls = 'mt-link') => '<a class="' + cls + '" href="' + href + '">' + label + '</a>';
const rowHref = row => '#times/row/' + row;
const rowPlayHref = row => '#times/play/row/' + row;

function rowSelect(row) {
  return '<label class="mt-row-select">בחרי שורה <select data-mt-row>' + factors.map(n =>
    '<option value="' + n + '"' + (n === row ? ' selected' : '') + '>כפולות של ' + n + '</option>').join('') + '</select></label>';
}

function factButton(fact, cell, large = false, inTabOrder = true) {
  const label = fact.a + ' כפול ' + fact.b + ', ' + tierNames[cell.stage];
  return '<button class="mt-cell"' + (inTabOrder ? '' : ' tabindex="-1"') + ' data-mt-factor="' + fact.b + '" data-mt-first="' + fact.a +
    '" data-tier="' + cell.stage + '" aria-label="' + label + '" title="' + label + '">' +
    (large ? '<bdi dir="ltr">' + fact.a + ' × ' + fact.b + '</bdi>' : '') +
    '<span aria-hidden="true">' + marks[cell.stage] + '</span></button>';
}

function matrix(summary, row) {
  return '<table class="mt-matrix" dir="ltr" aria-label="מפת השליפה של כל מאה התרגילים"><caption class="mt-visually-hidden">מקשי החצים עוברים בין תרגילים. לחצי Enter כדי לפתוח כרטיס.</caption><thead><tr><th scope="col">×</th>' +
    factors.map(n => '<th scope="col">' + n + '</th>').join('') + '</tr></thead><tbody>' +
    factors.map(a => '<tr data-current="' + (row === a) + '"><th scope="row">' + a + '</th>' + factors.map(b => {
      const fact = factAt(a,b);
      return '<td>' + factButton(fact, summary.cells[fact.id],false,a === row && b === 1) + '</td>';
    }).join('') + '</tr>').join('') + '</tbody></table>';
}

function mapPanel(summary, row, wide) {
  const rowCells = factors.map(b => summary.cells[factAt(row,b).id]);
  const retained = rowCells.filter(cell => cell.stage === 4).length;
  return '<section class="mt-board" aria-labelledby="mt-board-title"><div class="mt-board-title"><h2 id="mt-board-title">' +
    (wide ? 'מפת לוח הכפל' : 'מפת השורה שלי') + '</h2><small>' + (wide ? '100 תרגילים' : retained + '/10 נקלטו') + '</small></div>' +
    (wide ? matrix(summary,row) : '') + '<div class="mt-row-tools">' + rowSelect(row) +
    link(rowPlayHref(row), 'לתרגול שורה ' + row, 'mt-row-launch') + '</div>' +
    (wide ? '' : '<div class="mt-row-facts" dir="ltr">' + factors.map(b => factButton(factAt(row,b),rowCells[b-1],true)).join('') + '</div>') +
    '<p class="mt-caption">בחרי תרגיל כדי לראות מה כבר זכרת.</p></section>';
}

function mapView(summary, row, wide, draft) {
  return '<div class="mt-room mt-map" data-mt-screen="map"><header class="mt-cover"><div><h1 tabindex="-1">מעבדת לוח הכפל</h1>' +
    '<p>שש שאלות קצרות בכל סבב. המפה זוכרת מה כבר בא בקלות ומה כדאי לפגוש שוב.</p></div>' +
    '<a class="mt-tally" href="#times/stages" aria-label="' + summary.percent + ' אחוזים. איך המפה מתקדמת?"><strong><bdi>' + summary.percent + '%</bdi></strong><span>ההתקדמות שלי ←</span><progress value="' + summary.percent +
    '" max="100" aria-label="התקדמות לשליטה בלוח"></progress></a><div class="mt-launches">' +
    (draft?.mode === 'daily' ? link('#times/resume','המשך האימון היומי','mt-primary') : link('#times/play/daily','לאימון היומי','mt-primary')) +
    (draft?.mode === 'row' ? link('#times/resume','המשך שורה ' + draft.row,'mt-cover-link') : '') +
    link('#times/calibrate','התאמת הקלדה','mt-cover-link') + '</div></header>' + mapPanel(summary,row,wide) + '</div>';
}

function stagesView(summary) {
  const mastered = summary.mastered === 100;
  const today = new Date().toLocaleDateString('en-CA');
  const recent = summary.recent.find(run => new Date(run.at).toLocaleDateString('en-CA') === today);
  return '<section class="mt-room mt-setup" data-mt-screen="stages"><div class="mt-focus-card"><div class="mt-task-label">ההתקדמות שלי</div>' +
    '<h1 tabindex="-1">' + (mastered ? 'כל מאה התרגילים נקלטו!' : 'איך המפה מתקדמת?') + '</h1>' +
    '<p>תשובה נכונה ועצמאית מסמנת את התרגיל. שליפה שוטפת בסבב אחר מחזקת אותו. המפה בודקת מה זכרת שוב אחרי יממה, ואז אחרי שלושה ימים נוספים.</p>' +
    '<strong>' + summary.known + ' נפתרו לבד · ' + summary.mastered + ' נקלטו לאורך זמן</strong>' +
    '<p>בכל תרגיל מרוויחים כוכב על פתרון עצמאי ראשון, כוכב על שליפה שוטפת ראשונה ועוד שניים כשזוכרים לאורך זמן.</p>' +
    '<div class="mt-actions">' + link('#times','למפת הלוח','mt-primary') +
    (summary.recent.length ? link('#times/result',recent ? 'לתוצאות האימון האחרון היום' : 'לתוצאות האימון האחרון') : '') +
    '</div></div></section>';
}

function factView(fact, cell) {
  const stage = cell.stage;
  const next = [
    'נסי לפתור את התרגיל בעצמך בסבב של השורה.',
    'אחרי כמה מפגשים התוצאה מתחילה לעלות בזיכרון בקלות.',
    'נפגוש את התרגיל שוב ביום אחר, כשהתשובה קצת פחות טרייה.',
    'נחזור אל התרגיל גם אחרי כמה ימים כדי לבדוק מה נשאר בזיכרון.',
    'זכרת את התוצאה גם אחרי הפסקה של כמה ימים. היא ממשיכה להופיע מדי פעם.',
  ][stage];
  const groups = (fact.a === 1 ? 'שורה אחת' : fact.a + ' שורות') + ' של ' +
    (fact.b === 1 ? 'נקודה אחת' : fact.b + ' נקודות');
  return '<section class="mt-room mt-fact" data-mt-screen="fact"><div class="mt-focus-card"><div class="mt-task-label">הכרטיס שלך · שורה ' + fact.a +
    '</div><div class="mt-fact-math"><div><h1 tabindex="-1">' + pair(fact,true) + '</h1><span>' + groups + '</span></div>' +
    '<div class="mt-dot-array" aria-hidden="true" style="--cols:' + fact.b + ';--rows:' + fact.a + '"></div></div>' +
    '<strong class="mt-status" data-tier="' + stage + '">' + marks[stage] + ' ' +
    tierNames[stage] + '</strong><p>' + next + '</p><div class="mt-actions">' + link(rowPlayHref(fact.a),'לתרגול השורה','mt-primary') +
    link(rowHref(fact.a),'חזרה למפה') + '</div></div></section>';
}

function keypad() {
  return '<div class="mt-keys" dir="ltr" role="group" aria-label="לוח ספרות">' +
    ['1','2','3','4','5','6','7','8','9'].map(n => '<button type="button" data-mt-digit="' + n + '">' + n + '</button>').join('') +
    '<button type="button" class="mt-erase" data-mt-delete aria-label="מחיקת הספרה האחרונה">⌫</button>' +
    '<button type="button" data-mt-digit="0">0</button><button type="submit" class="mt-enter" data-mt-submit>בדיקה</button></div>';
}

function answerInput() {
  return '<div class="mt-response"><label for="mt-answer">התשובה שלך</label>' +
    '<input id="mt-answer" name="answer" dir="ltr" type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-mt-answer></div>';
}

function drillView(run, fact) {
  const checking = run.phase === 'feedback';
  const last = run.answers.at(-1);
  const number = checking ? run.answers.length : run.answers.length + 1;
  const status = (run.mode === 'daily' ? 'האימון היומי' : 'אימון שורה ' + run.row) + ' · שאלה ' + number + ' מתוך ' + drillLength;
  return '<form class="mt-room mt-play" data-mt-screen="play"><section class="mt-focus-card">' +
    '<div class="mt-task-label">' + status + '</div><h1 data-mt-pair aria-label="' + fact.a + ' כפול ' + fact.b + '">' +
    pair(fact, checking) + '</h1>' + (checking ? '<strong class="mt-feedback-line" data-mt-feedback role="status" tabindex="-1">' +
      (last.correct ? 'נכון!' : 'נפגוש את התרגיל שוב.') + '</strong>' : answerInput()) +
    '</section><div class="mt-key-panel' + (checking ? ' mt-next-wrap' : '') + '">' +
    (checking ? '<div><h2>' + (last.correct ? 'התשובה נשמרה' : 'כך אפשר לחשוב על זה') + '</h2><p>' +
      (last.correct ? 'אפשר להמשיך כשתרצי.' : multiplicationHint(fact)) + '</p></div>' +
      '<button type="button" data-mt-next class="mt-primary">לשאלה הבאה ←</button>' : keypad()) +
    (!checking ? '<button type="submit" class="mt-native-submit mt-primary">בדיקת התשובה</button>' : '') +
    link(rowHref(run.row || 1),'שמירה וחזרה למפה') + '</div></form>';
}

// Relate a missed product to groups already visible in the written equation.
function multiplicationHint({a,b,answer}) {
  if (a === 1 || b === 1) return 'קבוצה אחת של ' + answer + ' מכילה ' + answer + ' פריטים.';
  if (a === 10 || b === 10) return answer / 10 + ' עשרות הן ' + answer + '.';
  if (a === 2 || b === 2) {
    const n = answer / 2;
    return 'אפשר לחבר פעמיים את אותו מספר: <bdi dir="ltr">' + n + ' + ' + n + ' = ' + answer + '</bdi>.';
  }
  const groups = a > 5 ? 5 : a - 1;
  return '<bdi dir="ltr">' + groups + ' × ' + b + ' = ' + groups*b + '</bdi>. נוסיף ' +
    (a-groups === 1 ? 'עוד קבוצה אחת' : 'עוד ' + (a-groups) + ' קבוצות') + ' של ' + b + ' ונגיע ל־' + answer + '.';
}

function resultView(result, summary) {
  const correct = result?.correct || 0, total = result?.total || drillLength;
  return '<section class="mt-room mt-result" data-mt-screen="result"><div class="mt-focus-card"><div class="mt-task-label">הסבב הושלם</div>' +
    '<h1 tabindex="-1">' + correct + ' מתוך ' + total + ' תשובות נכונות</h1><p>' +
    (correct === total ? 'כל התשובות שלך נכנסו למפת הלמידה. נבדוק בהמשך מה נשאר בזיכרון.' :
      'התרגילים שהיו קשים יחזרו בסבבים הבאים. כל תשובה עוזרת לבחור את השאלה הבאה.') +
    '</p><strong>' + summary.mastered + ' מתוך 100 תרגילים נקלטו לאורך זמן</strong><div class="mt-actions">' +
    link(rowHref(result?.row || 1),'למפת הלוח','mt-primary') +
    link(result?.mode === 'row' ? rowPlayHref(result.row) : '#times/play/daily','עוד סבב') +
    '<middot-invitation data-mid-slot="thinking" data-mid-context="after-round" data-mid-return="#times/result"></middot-invitation></div></div></section>';
}

function calibrationIntro(summary) {
  return '<section class="mt-room mt-setup" data-mt-screen="calibrate"><div class="mt-focus-card"><h1 tabindex="-1">קצב ההקלדה שלך</h1>' +
    '<p>איך נפריד בין הזמן שלוקח לזכור לבין הזמן שלוקח להקליד? העתיקי שלוש ספרות מוכנות ונכיר את קצב היד שלך.</p>' +
    '<label class="mt-option-line"><input type="checkbox" data-mt-timed' + (summary.timed !== false ? ' checked' : '') +
    '>לכלול קצב שליפה במפת הלמידה</label><p>אפשר לכבות את מדידת הקצב ולהמשיך לצבור תשובות נכונות.</p><div class="mt-actions">' +
    '<button type="button" class="mt-primary" data-mt-calibrate>להתאמת ההקלדה</button>' +
    link('#times','חזרה למפה') + '</div></div></section>';
}

function calibrationView(step) {
  return '<form class="mt-room mt-play" data-mt-screen="calibrate"><section class="mt-focus-card"><div class="mt-task-label">התאמת ההקלדה · ' +
    (step + 1) + ' מתוך 3</div><h1><small>העתיקי</small> <bdi data-mt-copy>' + calibrationDigits[step] + '</bdi></h1>' + answerInput() +
    '</section><div class="mt-key-panel">' + keypad() + '<button type="submit" class="mt-native-submit mt-primary">אישור</button>' +
    '<p data-mt-note role="status"></p>' + link('#times','חזרה למפה') + '</div></form>';
}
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
  const wide = window.matchMedia('(min-width:850px) and (min-height:620px), (min-width:700px) and (min-height:840px)');
  let summary = storage.readTimes(), disposed = false, busy = false, run = null, runId = '';
  let screen = '', calibrationStep = -1, samples = [], typed = '';
  let interrupted = false, ready = false, activeSince = null, elapsed = 0, frame = 0;
  const pageAlive = () => !disposed && owner === accountScope();
  const compactKeyboard = () => !!window.visualViewport && window.visualViewport.height < 320 &&
    document.activeElement?.matches('[data-mt-answer]') && window.visualViewport.height < innerHeight - 70;

  function narrate(id, fallback = '') {
    const line = globalThis.AstroVoiceLines?.[id];
    api.setNarration({id, speaker:'kepler', text:line?.text || fallback, auto:calibrationStep < 0});
  }
  function show(html, name) {
    screen = name;
    root.innerHTML = html;
    root.firstElementChild?.setAttribute('dir','rtl');
  }
  function map() {
    const row = rowOf(path[0] === 'row' ? path[1] : 1);
    show(mapView(summary,row,wide.matches,summary.draft), 'map');
    narrate(path[0] === 'row' ? 'times-row' : 'times-map');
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
    const fact = pickTimesFact(summary,{row, recent:answers.map(a => a.id), turn:answers.length});
    return {mode, row, answers, current:fact.id, promptId:crypto.randomUUID(), phase:'question',
      helped:recentlyStudied(fact.id), startedAt:Date.now()};
  }
  function displayQuestion(resuming = false) {
    if (!pageAlive()) return;
    const fact = byId.get(run.current);
    const feedback = run.phase === 'feedback';
    show(drillView(run,fact), 'play');
    typed = '';
    narrate((feedback ? 'times-a-' : 'times-q-') + fact.id,
      feedback ? fact.a + ' כפול ' + fact.b + ' שווה ' + fact.answer : 'כמה הם ' + fact.a + ' כפול ' + fact.b + '?');
    if (feedback) {
      stopTiming();
      root.querySelector('[data-mt-feedback]')?.focus({preventScroll:true});
    } else {
      const input = root.querySelector('[data-mt-answer]');
      if (matchMedia('(pointer:fine)').matches) input?.focus({preventScroll:true});
      startClock(resuming);
    }
  }
  function resultOf(draft) {
    return {mode:draft.mode, row:draft.row, at:Date.now(), total:draft.answers.length,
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
        show('<section class="mt-room mt-setup" data-mt-screen="calibrate"><div class="mt-focus-card"><h1 tabindex="-1">קצב ההקלדה הותאם</h1><p>האימונים הבאים יתחשבו בקצב היד שלך.</p>' +
          link('#times','למפת הלוח','mt-primary') + '</div></section>','calibrate');
        narrate('times-calibration');
      } finally {busy=false;}
      return;
    }
    if (screen !== 'play' || run.phase !== 'question') return;
    busy = true; stopTiming();
    const answer = Number(typed);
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
        displayQuestion(run.promptId !== response.attemptId);
        if (run.answers.length === drillLength) root.querySelector('[data-mt-next]').textContent = 'לתוצאות הסבב ←';
      }
    } finally {busy=false;}
  }
  async function advance() {
    if (busy || run?.phase !== 'feedback') return;
    if (run.answers.length >= drillLength) { location.hash = 'times/result/' + runId; return; }
    busy = true;
    try {
      const next = startQuestion(run.answers, run.mode,run.row);
      summary = await storage.saveTimesDraft(runId,next);
      run = summary.drafts.find(draft => draft.runId === runId) || next; displayQuestion(run.promptId !== next.promptId);
    } finally {busy=false;}
  }
  function calibration() {
    typed = '';
    show(calibrationView(calibrationStep), 'calibrate');
    narrate('times-calibration');
    if (matchMedia('(pointer:fine)').matches) root.querySelector('[data-mt-answer]')?.focus({preventScroll:true});
    startClock();
  }
  function action(event) {
    const b = event.target.closest('button');
    if (!b || busy) return;
    if (b.dataset.mtFactor) { location.hash='times/fact/' + b.dataset.mtFirst + '/' + b.dataset.mtFactor; return; }
    if (b.hasAttribute('data-mt-calibrate')) { calibrationStep=0;samples=[];calibration();return; }
    if (b.hasAttribute('data-mt-next')) { advance(); return; }
    if (b.hasAttribute('data-mt-digit')) updateInput(typed + b.dataset.mtDigit);
    if (b.hasAttribute('data-mt-delete')) updateInput(typed.slice(0,-1));
  }
  function input(event) { if (event.target.matches('[data-mt-answer]')) updateInput(event.target.value); }
  async function change(event) {
    if (event.target.matches('[data-mt-row]')) {location.hash='times/row/' + rowOf(event.target.value);return;}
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
    if (busy || event.isComposing || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
      root.ownerDocument.querySelector('dialog[open]') || !root.contains(document.activeElement) ||
      !root.querySelector('[data-mt-answer]') || event.target.matches('input,textarea,select')) return;
    if (/^[0-9]$/.test(event.key)) { event.preventDefault();updateInput(typed+event.key); }
    if (event.key === 'Backspace') { event.preventDefault();updateInput(typed.slice(0,-1)); }
  }
  function resizeKeyboard() {
    root.classList.toggle('mt-native-open', compactKeyboard());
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
    if (path[0] === 'fact' && factAt(Number(path[1]),Number(path[2]))) {
      const fact = factAt(Number(path[1]),Number(path[2]));
      markStudied(fact.id);
      show(factView(fact,summary.cells[fact.id]),'fact'); narrate('times-a-' + fact.id,fact.a + ' כפול ' + fact.b + ' שווה ' + fact.answer); return;
    }
    if (path[0] === 'stages') {show(stagesView(summary),'stages');narrate(summary.mastered === 100 ? 'times-mastery' : 'times-stages');return;}
    if (path[0] === 'calibrate') { show(calibrationIntro(summary),'calibrate');narrate('times-calibration');return; }
    if (path[0] === 'result' && summary.recent?.[0]) {
      const result = summary.recent.find(item => item.runId === path[1]) || summary.recent[0];
      show(resultView(result,summary),'result');narrate('times-result');return;
    }
    map();
  }
  function mapResize() { if (screen === 'map') map(); }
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
  wide.addEventListener('change',mapResize);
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
    wide.removeEventListener('change',mapResize);modalWatch.disconnect();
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
      run=current;displayQuestion(true);
    }
  };
  return dispose;
}
