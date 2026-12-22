// The screens of the times-table lab as markup. They read a progress summary
// and never change it; times-room.js owns the clock, the input and the saving.
import { relayView, signalDestination } from './times-relay.js';
import { timesFacts } from './times-engine.js';
import { comesBack, ladder, laneReason, laterLine, marks, returnLine, slipNote, tierCounts, tierNames, waiting, wayToRemember, whyNow } from './times-guide.js';

export const factors = Array.from({length:10}, (_, index) => index + 1);
export const byId = new Map(timesFacts.map(fact => [fact.id, fact]));
export const drillLength = 6;
export const rowHref = row => '#times/row/' + row;
export const rowPlayHref = row => '#times/play/row/' + row;

const math = text => '<bdi dir="ltr">' + text + '</bdi>';
const pair = fact => math(fact.a + ' × ' + fact.b);
const link = (href, label, cls = 'mt-link') => '<a class="' + cls + '" href="' + href + '">' + label + '</a>';
const station = draft => Math.min(drillLength, draft.answers.length + 1);

// ---- The board -------------------------------------------------------------

function rowSelect(summary, row) {
  const option = n => {
    const solved = factors.filter(b => summary.cells[n + 'x' + b].stage > 0).length;
    return '<option value="' + n + '"' + (n === row ? ' selected' : '') + '>שורה ' + n + ' · ' + solved + '/10</option>';
  };
  return '<label class="mt-row-select"><span>' + (row ? 'שורה אחרת' : 'לתרגל שורה אחת') + '</span><select data-mt-row>' +
    (row ? '' : '<option value="" selected>בחרי שורה</option>') + factors.map(option).join('') + '</select></label>';
}

function laneOf(groups) {
  const lanes = new Map();
  for (const lane of ['again', 'check']) for (const cell of groups[lane]) lanes.set(cell.id, lane);
  return lanes;
}

function matrix(summary, lanes) {
  const cellView = (a, b) => {
    const cell = summary.cells[a + 'x' + b], waits = lanes.has(cell.id);
    const label = a + ' כפול ' + b + ', ' + tierNames[cell.stage] + (waits ? ', מחכה לך' : '');
    return '<td><button type="button" class="mt-cell" tabindex="' + (a === 1 && b === 1 ? 0 : -1) + '" data-mt-first="' + a + '" data-mt-factor="' + b +
      '" data-tier="' + cell.stage + '"' + (waits ? ' data-waits' : '') + ' aria-label="' + label + '" title="' + label + '"><span aria-hidden="true">' + marks[cell.stage] + '</span></button></td>';
  };
  return '<table class="mt-matrix" dir="ltr" aria-label="לוח הכפל שלך, מאה תרגילים"><caption class="mt-visually-hidden">מקשי החצים עוברים בין תרגילים. לחצי Enter כדי לפתוח כרטיס.</caption>' +
    '<thead><tr><td></td>' + factors.map(n => '<th scope="col">' + n + '</th>').join('') + '</tr></thead><tbody>' +
    factors.map(a => '<tr><th scope="row"><button type="button" tabindex="-1" data-mt-open-row="' + a + '" aria-label="כפולות של ' + a + '">' + a + '</button></th>' +
      factors.map(b => cellView(a, b)).join('') + '</tr>').join('') + '</tbody></table>';
}

const keyView = (kind, mark, name, count) => '<span class="mt-key"' + (count ? '' : ' data-none') + '><i class="mt-swatch"' + kind + ' aria-hidden="true">' + mark + '</i><span>' + name + '</span> <b>' + count + '</b></span>';
function legend(summary, lanes) {
  const counts = tierCounts(summary);
  return '<a class="mt-legend" href="#times/stages">' + tierNames.map((name, tier) =>
    keyView(' data-tier="' + tier + '"', marks[tier], name, counts[tier])).join('') + keyView(' data-waits', '', 'מחכה לך', lanes.size) + '<strong class="mt-more">איך הלוח מתקדם?</strong></a>';
}

const laneTitles = {again:'לחזק', check:'לבדוק שוב', fresh:'חדשים'};
const openLanes = groups => Object.keys(laneTitles).filter(lane => groups[lane].length);
function planView(groups) {
  const lanes = openLanes(groups), later = laterLine(groups.later);
  return (lanes.length ? '<ul class="mt-plan">' + lanes.map(lane => {
    const cells = groups[lane], shown = lane === 'fresh' ? [] : cells.slice(0, 3), more = cells.length - shown.length;
    return '<li data-lane="' + lane + '"><b>' + cells.length + '</b><div><strong>' + laneTitles[lane] + '</strong> <small>' + laneReason(lane, cells) + '</small></div>' +
      (shown.length ? '<span class="mt-plan-facts">' + shown.map(pair).join(' ') + (more ? ' <i>ועוד ' + more + '</i>' : '') + '</span>' : '') + '</li>';
  }).join('') + '</ul>' : '<p>אין תרגיל שמחכה לך עכשיו. אפשר לשדר גם היום.</p>') + (later ? '<p class="mt-later">' + later + '</p>' : '');
}

export function hubView(summary) {
  const draft = summary.draft, groups = waiting(summary), lanes = laneOf(groups), first = groups.fresh.length === 100;
  return '<section class="mt-room mt-hub" data-mt-screen="map"' + (first ? ' data-first' : '') + '><div class="mt-mission">' + relayView(draft?.answers, false, draft ? signalDestination(draft.runId) : '') +
    '<div class="mt-mission-copy"><h1 tabindex="-1">תחנת הממסר</h1>' +
    (first ? '<p>שש אנטנות קולטות תמונה מהחלל, רצועה אחרי רצועה. בכל תחנה הקלידי את תוצאת הכפל ולחצי על ״שידור״.</p>' : '<h2>מה מחכה לך בשידור</h2>' + planView(groups)) +
    link(draft ? '#times/resume' : '#times/play/daily', (draft ? 'להמשיך מתחנה ' + station(draft) : 'להתחיל שידור') + ' ←', 'mt-primary') + '</div></div>' +
    '<section class="mt-board" aria-labelledby="mt-board-title"><header class="mt-board-head"><div><h2 id="mt-board-title">הלוח שלי</h2><p>' +
    (first ? 'כל תשובה נכונה מסמנת משבצת.' : '<b>' + (100 - tierCounts(summary)[0]) + '</b> מתוך 100 נפתרו לבד') + '</p></div>' + rowSelect(summary, 0) + '</header>' +
    matrix(summary, lanes) + legend(summary, lanes) + '</section></section>';
}

// ---- One row ---------------------------------------------------------------

export function rowView(summary, row) {
  const groups = waiting(summary, row), lanes = laneOf(groups), cells = factors.map(b => summary.cells[row + 'x' + b]);
  const solved = cells.filter(cell => cell.stage > 0).length, paused = summary.drafts.find(draft => draft.mode === 'row' && draft.row === row);
  const recent = summary.draft && summary.draft === paused, content = openLanes(groups).map(lane => groups[lane].length + ' ' + laneTitles[lane]);
  const facts = cells.map(cell => {
    const lane = lanes.get(cell.id), back = lane === 'again' ? 'מחכה לחיזוק' : lane ? 'מחכה לבדיקה' : cell.lastAt ? 'חוזר ' + comesBack(cell).when : 'עוד לא פגשת';
    return '<button type="button" class="mt-cell" data-mt-first="' + row + '" data-mt-factor="' + cell.b + '" data-tier="' + cell.stage + '"' + (lane ? ' data-waits' : '') +
      ' aria-label="' + row + ' כפול ' + cell.b + ', ' + tierNames[cell.stage] + ', ' + back + '">' + pair(cell) + '<span><i aria-hidden="true">' + marks[cell.stage] + '</i> <em>' + tierNames[cell.stage] + '</em></span><small>' + back + '</small></button>';
  }).join('');
  return '<section class="mt-room mt-row" data-mt-screen="map"><div class="mt-cover"><h1 tabindex="-1">כפולות של ' + row + '</h1><p><b>' + solved + '</b> מתוך 10 נפתרו לבד.' +
    (content.length ? '<br><span>בשורה הזאת: ' + content.join(', ') + '.</span>' : '') + '</p><div class="mt-actions">' +
    link(recent ? '#times/resume' : rowPlayHref(row), paused ? 'להמשיך מתחנה ' + station(paused) + ' ←' : 'לתרגול שורה ' + row + ' ←', 'mt-primary') +
    link('#times', 'ללוח כולו', 'mt-cover-link') + '</div></div>' +
    '<section class="mt-board" aria-labelledby="mt-board-title"><header class="mt-board-head"><div><h2 id="mt-board-title">מה כבר בזיכרון</h2></div>' + rowSelect(summary, row) + '</header>' +
    '<div class="mt-row-facts">' + facts + '</div><footer><p>לחצי על תרגיל כדי לראות דרך לזכור.</p>' + link('#times/calibrate', 'התאמת הקלדה', 'mt-quiet') + '</footer></section></section>';
}

// ---- One fact --------------------------------------------------------------

// The picture splits the groups the same way the calculation does. A hollow
// group is the one taken away.
function dots({a, b}, way) {
  const parts = way.groups.map(n => [n, '']);
  if (way.missing) parts.push([way.missing, ' data-gone']);
  return '<div class="mt-dots" data-by="' + (way.byRows ? 'rows' : 'columns') + '" style="--across:' + (way.byRows ? b : b + way.missing) + ';--down:' + (way.byRows ? a + way.missing : a) + '" aria-hidden="true">' +
    parts.map(([n, gone]) => '<i' + gone + ' style="--cols:' + (way.byRows ? b : n) + ';--rows:' + (way.byRows ? n : a) + '"></i>').join('') + '</div>';
}
function tipView(fact, cells) {
  const way = wayToRemember(fact, cells);
  return '<div class="mt-tip">' + dots(fact, way) + '<div><strong>דרך לזכור</strong>' + (way.known ? '<p>' + way.known + '</p>' : '') + '<p>' + way.text + '</p>' +
    (way.steps.length ? '<ol dir="ltr">' + way.steps.map(step => '<li>' + step + '</li>').join('') + '</ol>' : '') + '</div></div>';
}

export function factView(fact, cell, cells) {
  const picture = (fact.a === 1 ? 'שורה אחת' : fact.a + ' שורות') + ' של ' + (fact.b === 1 ? 'נקודה אחת' : fact.b + ' נקודות');
  return '<section class="mt-room mt-single" data-mt-screen="fact"><div class="mt-card mt-fact"><header><h1 tabindex="-1">' + math(fact.a + ' × ' + fact.b + ' = ' + fact.answer) + '</h1><p>' + picture + '</p></header>' +
    tipView(fact, cells) + '<div class="mt-fact-state"><strong class="mt-status" data-tier="' + cell.stage + '">' + marks[cell.stage] + ' ' + tierNames[cell.stage] + '</strong><p>' + returnLine(cell) + '</p></div>' +
    '<div class="mt-actions">' + link(rowPlayHref(fact.a), 'לתרגול שורה ' + fact.a + ' ←', 'mt-primary') + link(rowHref(fact.a), 'חזרה לשורה') + '</div></div></section>';
}

// ---- How the board moves ---------------------------------------------------

export function stagesView(summary) {
  const counts = tierCounts(summary), last = summary.recent[0];
  const today = last && new Date(last.at).toDateString() === new Date().toDateString();
  return '<section class="mt-room mt-single" data-mt-screen="stages"><div class="mt-card mt-stages"><header><h1 tabindex="-1">' + (summary.mastered === 100 ? 'כל מאה התרגילים נקלטו!' : 'איך הלוח מתקדם?') + '</h1>' +
    '<p>כל תרגיל עולה בארבעה צעדים, עד שהתשובה נשארת בזיכרון.</p></header><ol class="mt-ladder">' + ladder.map(({tier, how, stars}) =>
      '<li><i class="mt-swatch" data-tier="' + tier + '" aria-hidden="true">' + marks[tier] + '</i><div><strong>' + tierNames[tier] + '</strong>' + (stars ? ' <small>' + (stars === 1 ? 'כוכב אחד' : 'שני כוכבים') + '</small>' : '') + '<p>' + how + '</p></div><b>' + counts[tier] + '</b></li>').join('') +
    '</ol><p>אחרי טעות התרגיל חוזר לחיזוק. הכוכבים שקיבלת נשארים.</p>' +
    '<label class="mt-percent"><span>שליטה בלוח <b>' + math(summary.percent + '%') + '</b></span><progress value="' + summary.percent + '" max="100"></progress></label>' +
    '<div class="mt-actions">' + link('#times', 'ללוח שלי', 'mt-primary') + (last ? link('#times/result', today ? 'השידור האחרון היום' : 'השידור האחרון') : '') + link('#times/calibrate', 'התאמת הקלדה') + '</div></div></section>';
}

// ---- A round ---------------------------------------------------------------

function keypad(submitLabel = 'בדיקה') {
  return '<div class="mt-keys" dir="ltr" role="group" aria-label="לוח ספרות">' +
    ['1','2','3','4','5','6','7','8','9'].map(n => '<button type="button" data-mt-digit="' + n + '">' + n + '</button>').join('') +
    '<button type="button" class="mt-erase" data-mt-delete aria-label="מחיקת הספרה האחרונה">⌫</button>' +
    '<button type="button" data-mt-digit="0">0</button><button type="submit" class="mt-enter" data-mt-submit>' + submitLabel + '</button></div>';
}
const answerInput = '<label class="mt-visually-hidden" for="mt-answer">התשובה שלך</label>' +
  '<input id="mt-answer" name="answer" dir="ltr" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="?" data-mt-answer>';

// The answer is typed where it belongs in the exercise, and the product later
// appears in that same place.
export function drillView(run, fact, summary, {repair = false, repaired = false, transmit = false, destination, typed} = {}) {
  const feedback = run.phase === 'feedback' && !repair, last = run.answers.at(-1), right = repaired || last?.correct;
  const cell = summary.cells[fact.id], number = feedback || repair ? run.answers.length : run.answers.length + 1;
  const backThisRound = !last?.correct && run.answers.length + 3 < drillLength;
  const note = !right ? slipNote(fact, typed) : backThisRound ? 'הוא יחזור עוד בשידור הזה, כדי לבדוק שהוא נשאר.' : returnLine(cell);
  const next = '<button type="button" data-mt-next class="' + (right ? 'mt-primary' : 'mt-link') + '">' + (number === drillLength ? 'ליומן השידור' : '<span class="mt-long">לתחנה&nbsp;</span>הבאה') + ' ←</button>';
  return '<form class="mt-room mt-play" data-mt-screen="play" data-state="' + (feedback ? right ? 'right' : 'wrong' : 'ask') + '"><div class="mt-console">' +
    '<div class="mt-console-head">' + link(run.mode === 'row' ? rowHref(run.row) : '#times', 'ללוח', 'mt-quiet') + '<span>' + (run.mode === 'row' ? 'כפולות של ' + run.row : 'שידור מעורב') + ' · <b>תחנה ' + number + ' מתוך ' + drillLength + '</b></span></div>' +
    '<div class="mt-exercise">' + (feedback ? '<strong class="mt-feedback-line" data-mt-feedback role="status" tabindex="-1">' + (repaired ? 'זכרת עכשיו.' : right ? 'האות נקלט!' : 'זה האות שצריך לזכור.') + '</strong>' :
      '<p class="mt-why">' + (repair ? 'התשובה מכוסה. נסי להיזכר בה.' : whyNow(cell, run)) + '</p>') +
    '<div class="mt-equation" dir="ltr"><h1 data-mt-pair aria-label="' + fact.a + ' כפול ' + fact.b + (feedback ? ' שווה ' + fact.answer : '') + '">' + pair(fact) + '</h1><span aria-hidden="true">=</span>' +
    (feedback ? '<b class="mt-product">' + fact.answer + '</b>' : answerInput) + '</div>' +
    '<div class="mt-note">' + (feedback ? note : repair ? '<button type="button" data-mt-reveal class="mt-quiet">לראות שוב</button>' : '') + '</div></div>' +
    '<div class="mt-answer-tools">' + (feedback ? (right ? '' : '<div class="mt-repair-help">' + tipView(fact, summary.cells) + '</div>') + '<div class="mt-actions">' +
        (right ? '' : '<button type="button" data-mt-repair class="mt-primary">לנסות מהזיכרון</button>') + next + '</div>' :
      keypad(repair ? 'בדיקה' : 'שידור') + '<button type="submit" class="mt-native-submit mt-primary">' + (repair ? 'בדיקה' : 'שידור') + '</button>') +
    '</div></div>' + relayView(run.answers, transmit, destination) + '</form>';
}

export function resultView(result, summary) {
  const {total = drillLength, correct = 0, answers, runId, mode, row} = result, signal = signalDestination(runId);
  const missed = answers?.find(answer => !answer.correct || answer.assisted), target = missed && byId.get(missed.id);
  const again = target ? link(rowPlayHref(target.a), 'לשידור חיזוק ←', 'mt-primary') : link(mode === 'row' ? rowPlayHref(row) : '#times/play/daily', 'לעוד שידור', answers ? 'mt-link' : 'mt-primary');
  const line = answer => {
    const fact = byId.get(answer.id), {when} = comesBack(summary.cells[answer.id]);
    const word = !answer.correct ? 'לחזרה' : answer.assisted ? 'בתרגול' : answer.fast ? 'עלה מיד' : 'נפתר לבד';
    return '<li data-ok="' + answer.correct + '">' + pair(fact) + '<span><i aria-hidden="true">' + (!answer.correct ? '↻' : answer.assisted ? '·' : answer.fast ? '◆' : '✓') + '</i> ' + word + '</span><small>' + (when === 'עכשיו' ? 'מחכה עכשיו' : 'חוזר ' + when) + '</small></li>';
  };
  return '<section class="mt-room mt-result" data-mt-screen="result"><div class="mt-result-paper"><h1 tabindex="-1">' + correct + ' מתוך ' + total + ' תשובות נכונות</h1>' +
    (answers ? '<ol class="mt-receipt" aria-label="התרגילים בשידור">' + answers.map(line).join('') + '</ol>' : '') +
    '<p>' + (target ? pair(target) + ' עוד לא עלה לבד מהזיכרון. בשידור החיזוק הוא יחזור בין שאר הכפולות של ' + target.a + '.' : 'התרגילים יחזרו בימים הבאים, כדי לבדוק מה נשאר בזיכרון.') + '</p>' +
    '<div class="mt-actions">' + (target || !answers ? again : link('#times', 'ללוח שלי', 'mt-primary') + again) + (target ? link(rowHref(row || target.a), 'ללוח') : '') +
    '<middot-invitation data-mid-slot="thinking" data-mid-context="after-round" data-mid-return="#times/result"></middot-invitation></div></div>' +
    (answers ? '<div class="mt-result-signal">' + relayView(answers, false) + '<a class="mt-radio-open" href="#times/signal/' + runId + '"><span class="mt-radio-image mt-radio-' + signal + '" aria-hidden="true"></span><span>התמונה נקלטה</span><strong class="mt-more">לפתיחת השידור ←</strong></a></div>' : '') + '</section>';
}

// ---- The message and the typing pace ---------------------------------------

export function signalView(destination, text, runId) {
  const [title, ...rest] = text.split('!');
  return '<section class="mt-room mt-result mt-decoded" data-mt-screen="signal"><div class="mt-result-paper"><span class="mt-task-label">השידור שנקלט</span><h1 tabindex="-1">' + title + '!</h1><p>' + rest.join('!').trim() + '</p>' +
    '<div class="mt-actions">' + link('#times', 'ללוח שלי', 'mt-primary') + link('#times/result/' + runId, 'חזרה ליומן השידור') + '</div></div><div class="mt-decoded-image mt-radio-' + destination + '" aria-hidden="true"></div></section>';
}

export function calibrationIntro(summary) {
  return '<section class="mt-room mt-single" data-mt-screen="calibrate"><div class="mt-card"><header><h1 tabindex="-1">קצב ההקלדה שלך</h1><p>העתיקי שלוש ספרות. כך נדע להפריד בין הזמן לזכור לבין הזמן להקליד.</p></header>' +
    '<label class="mt-option-line"><input type="checkbox" data-mt-timed' + (summary.timed !== false ? ' checked' : '') + '><span>לסמן בלוח גם תשובות שעלו מיד</span></label>' +
    '<p>בלי הסימון הזה אין מדידת זמן. הלוח ממשיך לסמן מה נפתר לבד.</p><div class="mt-actions"><button type="button" class="mt-primary" data-mt-calibrate>להתאמת ההקלדה</button>' + link('#times', 'ללוח שלי') + '</div></div></section>';
}
export function calibrationView(step, digit, total) {
  return '<form class="mt-room mt-play mt-copying" data-mt-screen="calibrate"><div class="mt-console"><div class="mt-console-head">' + link('#times', 'ללוח', 'mt-quiet') + '<span>התאמת הקלדה · <b>' + (step + 1) + ' מתוך ' + total + '</b></span></div>' +
    '<div class="mt-exercise"><p class="mt-why">העתיקי את הספרה</p><div class="mt-equation" dir="ltr"><h1><bdi data-mt-copy>' + digit + '</bdi></h1><span aria-hidden="true">→</span>' + answerInput + '</div><p class="mt-note" data-mt-note role="status"></p></div>' +
    '<div class="mt-answer-tools">' + keypad('אישור') + '<button type="submit" class="mt-native-submit mt-primary">אישור</button></div></div></form>';
}
export function calibrationDone() {
  return '<section class="mt-room mt-single" data-mt-screen="calibrate"><div class="mt-card"><header><h1 tabindex="-1">קצב ההקלדה הותאם</h1><p>האימונים הבאים יתחשבו בקצב היד שלך.</p></header><div class="mt-actions">' + link('#times', 'ללוח שלי', 'mt-primary') + '</div></div></section>';
}
