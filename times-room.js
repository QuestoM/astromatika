import { relayView, signalDestination } from './times-relay.js';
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

function masteryMeter(summary) {
  return '<a class="mt-tally" href="#times/stages" aria-label="התקדמות לשליטה בלוח, '+summary.percent+' אחוזים. איך מתקדמים?">'+
    '<strong><bdi dir="ltr">'+summary.percent+'%</bdi></strong><span>שליטה בלוח</span>'+
    '<progress value="'+summary.percent+'" max="100" aria-label="התקדמות לשליטה בלוח"></progress></a>';
}

function mapView(summary, row, wide, draft, board) {
  const href = draft ? '#times/resume' : '#times/play/daily';
  const label = draft ? 'להמשיך מתחנה '+Math.min(6,draft.answers.length+1) : 'להתחיל שידור';
  if (board) return '<section class="mt-room mt-map" data-mt-screen="map"><header class="mt-cover"><div>'+
    '<h1 tabindex="-1">לוח השליפה שלי</h1><p>בחרי כפולה לתרגול או לחצי על משבצת כדי לגלות מה היא זוכרת.</p></div>'+
    masteryMeter(summary)+'<div class="mt-launches">'+link(href,label,'mt-primary')+link('#times/calibrate','התאמת הקלדה','mt-cover-link')+
    link('#times','לתחנת הממסר','mt-cover-link')+'</div></header>'+mapPanel(summary,row,wide)+'</section>';
  return '<section class="mt-room mt-relay-hub" data-mt-screen="map"><div class="mt-relay-brief"><div class="mt-mission-title">'+
    '<div class="mt-task-label">לוח הכפל בשליפה</div><h1 tabindex="-1">תחנת הממסר</h1>'+
    '<p>שש אנטנות קולטות תמונה מהחלל, רצועה אחרי רצועה. בכל תחנה הקלידי את תוצאת הכפל ולחצי על ״שידור״.</p>'+
    link(href,label+' ←','mt-primary')+'</div>'+relayView(draft?.answers,false,draft ? signalDestination(draft.runId) : '')+'</div>'+
    '<div class="mt-flight-desk">'+masteryMeter(summary)+'<div class="mt-desk-route">'+
    link(rowHref(row),'ללוח השליפה')+rowSelect(row)+link(rowPlayHref(row),'לתרגול השורה','mt-row-launch')+
    '</div>'+link('#times/calibrate','התאמת הקלדה','mt-settings')+'</div></section>';
}
function stagesView(summary) {
  const mastered = summary.mastered === 100;
  const today = new Date().toLocaleDateString('en-CA');
  const recent = summary.recent.find(run => new Date(run.at).toLocaleDateString('en-CA') === today);
  return '<section class="mt-room mt-setup" data-mt-screen="stages"><div class="mt-focus-card"><div class="mt-task-label">ההתקדמות שלי</div>' +
    '<h1 tabindex="-1">' + (mastered ? 'כל מאה התרגילים נקלטו!' : 'איך המפה מתקדמת?') + '</h1>' +
    '<p>כשמכפלה עולה מהזיכרון, קל יותר להתרכז בשברים, בחילוק ובמשוואות. תשובה נכונה ועצמאית מסמנת את התרגיל. תשובה שעולה מיד מהזיכרון מסמנת גם שליפה שוטפת. המפה בודקת מה זכרת שוב אחרי יממה, ואז אחרי שלושה ימים נוספים.</p>' +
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

function keypad(submitLabel = 'בדיקה') {
  return '<div class="mt-keys" dir="ltr" role="group" aria-label="לוח ספרות">' +
    ['1','2','3','4','5','6','7','8','9'].map(n => '<button type="button" data-mt-digit="' + n + '">' + n + '</button>').join('') +
    '<button type="button" class="mt-erase" data-mt-delete aria-label="מחיקת הספרה האחרונה">⌫</button>' +
    '<button type="button" data-mt-digit="0">0</button><button type="submit" class="mt-enter" data-mt-submit>'+submitLabel+'</button></div>';
}

function answerInput() {
  return '<div class="mt-response"><label for="mt-answer">התשובה שלך</label>' +
    '<input id="mt-answer" name="answer" dir="ltr" type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-mt-answer></div>';
}

function drillView(run, fact, {repair=false, repaired=false, transmit=false, destination}={}) {
  const checking = run.phase === 'feedback' && !repair;
  const last = run.answers.at(-1);
  const number = Math.min(drillLength, run.answers.length + (run.phase === 'question' ? 1 : 0));
  const mode = run.mode === 'daily' ? 'שידור מעורב' : 'שידור כפולות של ' + run.row;
  const feedback = repaired ? 'זכרת עכשיו.' : last?.correct ? 'האות נקלט!' : 'זה האות שצריך לזכור.';
  const help = '<div class="mt-repair-help"><details><summary>דרך לזכור</summary><p>'+multiplicationHint(fact)+'</p></details>'+
    '<button type="button" data-mt-repair class="mt-link">לכסות ולנסות מהזיכרון</button></div>';
  return '<form class="mt-room mt-play mt-relay-play" data-mt-screen="play">'+
    '<div class="mt-console"><div class="mt-console-head">'+link(rowHref(run.row || 1),'למפה','mt-exit')+'<span>'+mode+'</span></div>'+
    '<section class="mt-focus-card"><div class="mt-task-label">'+(repair?'חזרה מהזיכרון':'תחנה '+number+' מתוך '+drillLength)+'</div>'+
    '<h1 data-mt-pair aria-label="'+fact.a+' כפול '+fact.b+'">'+pair(fact, checking)+'</h1>'+
    (checking ? '<strong class="mt-feedback-line" data-mt-feedback role="status" tabindex="-1">'+feedback+'</strong>' : answerInput())+
    '</section><div class="mt-key-panel'+(checking?' mt-next-wrap':'')+'">'+(checking ?
      ((!last.correct&&!repaired)?help:'')+'<button type="button" data-mt-next class="mt-primary">'+
      (number === drillLength ? 'ליומן השידור' : 'לתחנה הבאה')+' ←</button>' :
      keypad(repair?'בדיקה':'שידור')+'<button type="submit" class="mt-native-submit mt-primary">'+(repair?'בדיקה':'שידור')+'</button>'+
      (repair?'<button type="button" data-mt-reveal class="mt-settings">לראות שוב</button>':''))+
    '</div></div>'+relayView(run.answers,transmit,destination)+'</form>';
}

function multiplicationHint({a,b,answer}) {
  if (a === 1 || b === 1) return 'כשכופלים באחת, המספר נשאר כפי שהוא.';
  if (a === 10 || b === 10) return answer / 10 + ' עשרות הן ' + answer + '.';
  if (a === 2 || b === 2) {
    const n = answer / 2;
    return 'אפשר לחבר פעמיים את אותו מספר. <bdi dir="ltr">' + n + ' + ' + n + ' = ' + answer + '</bdi>';
  }
  const base = Math.abs(10-a)<Math.abs(5-a) ? 10 : 5;
  const diff = (a-base)*b;
  if (!diff) return b+' פעמים חמש. אפשר לספור בחמישיות עד '+answer+'.';
  return 'מתחילים ב־<bdi dir="ltr">'+base+' × '+b+' = '+(base*b)+'</bdi>. '+
    (diff>0?'מוסיפים':'מורידים')+' '+Math.abs(diff)+' ומקבלים '+answer+'.';
}

function resultView(result, summary) {
  const total = result?.total || drillLength, correct = result?.correct || 0, answers = result?.answers;
  const retry = answers?.find(a=>!a.correct || a.assisted), target=retry && byId.get(retry.id);
  const signal = signalDestination(result?.runId);
  const recommendation = target ? 'לשידור חיזוק' : 'למפת הלוח';
  return '<section class="mt-room mt-result mt-relay-result" data-mt-screen="result"><div class="mt-result-paper"><div class="mt-task-label">יומן השידור</div>'+
    '<h1 tabindex="-1">'+correct+' מתוך '+total+' תשובות נכונות</h1>'+
    (answers ? '<ol class="mt-receipt" aria-label="התרגילים בסבב">'+answers.map(a=>{
      const f=byId.get(a.id), word = !a.correct ? 'לחזרה' : a.assisted ? 'בתרגול' : a.fast ? 'נשלף בשטף' : 'נקלט';
      return '<li data-ok="'+a.correct+'"><bdi dir="ltr">'+f.a+' × '+f.b+'</bdi><span>'+word+'</span></li>';
    }).join('')+'</ol>' : '')+
    '<p>'+(target ? 'נחזור לכפולות של '+target.a+' ונערבב ביניהן כדי לבדוק מה נשאר בזיכרון.' : 'בסבב ביום אחר נוכל לבדוק מה נשאר בזיכרון.')+'</p>'+
    '<div class="mt-actions">'+link(target?rowPlayHref(target.a):rowHref(result?.row||1),recommendation,'mt-primary')+
    (target?link(rowHref(result?.row||1),'למפת הלוח'):link(result?.mode==='row'?rowPlayHref(result.row):'#times/play/daily','לעוד שידור'))+
    '<middot-invitation data-mid-slot="thinking" data-mid-context="after-round" data-mid-return="#times/result"></middot-invitation></div></div>'+
    (answers ? '<div class="mt-result-signal">'+relayView(answers,false,signal)+link('#times/signal/'+result.runId,'לפתיחת השידור שנקלט ←','mt-radio-open')+'</div>' : masteryMeter(summary))+'</section>';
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
  const wide = window.matchMedia('(min-width:850px) and (min-height:620px), (min-width:700px) and (min-height:840px)');
  let summary = storage.readTimes(), disposed = false, busy = false, run = null, runId = '';
  let repair = false, repaired = false;
  let screen = '', calibrationStep = -1, samples = [], typed = '';
  let interrupted = false, ready = false, activeSince = null, elapsed = 0, frame = 0;
  const pageAlive = () => !disposed && owner === accountScope();
  const compactKeyboard = () => !!window.visualViewport && window.visualViewport.height < 320 &&
    document.activeElement?.matches('[data-mt-answer]') && window.visualViewport.height < innerHeight - 70;

  function narrate(id, fallback = '', auto = true) {
    const line = globalThis.AstroVoiceLines?.[id];
    api.setNarration({id, speaker:'kepler', text:line?.text || fallback, auto:auto && calibrationStep < 0});
  }
  function show(html, name) {
    screen = name;
    root.innerHTML = html;
    root.firstElementChild?.setAttribute('dir','rtl');
  }
  function map() {
    const row = rowOf(path[0] === 'row' ? path[1] : 1);
    show(mapView(summary,row,wide.matches,summary.draft,path[0] === 'row'), 'map');
    narrate(path[0] === 'row' ? 'times-row' : 'times-relay-map');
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
    show(drillView(run,fact,{repair,repaired,transmit,destination:signalDestination(runId)}), 'play');
    typed = '';
    // The clock pauses during speech. Keep timed questions available to
    // play on demand so a quick response can still count as fast recall.
    narrate((feedback ? 'times-a-' : 'times-q-') + fact.id,
      feedback ? fact.a + ' כפול ' + fact.b + ' שווה ' + fact.answer : 'כמה הם ' + fact.a + ' כפול ' + fact.b + '?',
      feedback || repair || summary.timed === false);
    if (feedback) {
      stopTiming();
      root.querySelector('[data-mt-next]')?.focus({preventScroll:true});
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
        show('<section class="mt-room mt-setup" data-mt-screen="calibrate"><div class="mt-focus-card"><h1 tabindex="-1">קצב ההקלדה הותאם</h1><p>האימונים הבאים יתחשבו בקצב היד שלך.</p>' +
          link('#times','למפת הלוח','mt-primary') + '</div></section>','calibrate');
        narrate('times-calibration');
      } finally {busy=false;}
      return;
    }
    if (screen === 'play' && repair) {
      repaired = Number(typed) === byId.get(run.current).answer;
      repair = false; displayQuestion(true);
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
        if (!outcome.correct) markStudied(response.id);
        displayQuestion(run.promptId !== response.attemptId,true);
        if (run.answers.length === drillLength) root.querySelector('[data-mt-next]').textContent = 'ליומן השידור ←';
      }
    } finally {busy=false;}
  }
  async function advance() {
    if (busy || run?.phase !== 'feedback') return;
    if (run.answers.length >= drillLength) { location.hash = 'times/result/' + runId; return; }
    busy = true;
    try {
      repair = false; repaired = false;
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
    const hint = event.target.closest('.mt-repair-help summary');
    if (hint && !hint.parentElement.open) narrate('times-relay-repair');
    const b = event.target.closest('button');
    if (!b || busy) return;
    if (b.dataset.mtFactor) { location.hash='times/fact/' + b.dataset.mtFirst + '/' + b.dataset.mtFactor; return; }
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
    if (path[0] === 'signal') {
      const result = summary.recent.find(item => item.runId === path[1]);
      if (!result?.answers) { map(); return; }
      const dest = signalDestination(result.runId), id = 'times-relay-'+dest;
      const line = globalThis.AstroVoiceLines?.[id]?.text || signalMessages[dest];
      const [title, ...rest] = line.split('!');
      show('<section class="mt-room mt-result mt-relay-result mt-decoded" data-mt-screen="signal"><div class="mt-result-paper"><span class="mt-task-label">השידור שנקלט</span>'+
        '<h1 tabindex="-1">'+title+'!</h1><p>'+rest.join('!').trim()+'</p>'+link('#times/result/'+result.runId,'חזרה ליומן השידור','mt-primary')+
        '</div><div class="mt-decoded-image mt-radio-'+dest+'" aria-hidden="true"></div></section>','signal');
      narrate(id,line);return;
    }
    if (path[0] === 'result' && summary.recent?.[0]) {
      const result = summary.recent.find(item => item.runId === path[1]) || summary.recent[0];
      show(resultView(result,summary),'result');narrate(result.answers?.some(a=>!a.correct||a.assisted)?'times-relay-reinforce':'times-relay-result');return;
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
