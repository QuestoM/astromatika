// What the lab tells a learner about her own table: which facts wait for her,
// why one came up now, when it returns and a way to work it out. Everything is
// derived from the saved evidence, so nothing here needs a new saved field.
import { timesFacts } from './times-engine.js';

export const tierNames = ['בתחילת הדרך', 'נפתר לבד', 'שליפה שוטפת', 'נזכר גם למחרת', 'נקלט לאורך זמן'];
export const marks = ['·', '✓', '◆', '✦', '★'];
// What moves a fact up one step, and the stars that step is worth.
export const ladder = [
  {tier:1, how:'ענית נכון בעצמך.', stars:1},
  {tier:2, how:'התשובה עלתה מיד.', stars:1},
  {tier:3, how:'זכרת שוב אחרי יום.', stars:0},
  {tier:4, how:'זכרת שוב אחרי עוד שלושה ימים.', stars:2},
];
export function tierCounts(summary) {
  const counts = [0, 0, 0, 0, 0];
  for (const fact of timesFacts) counts[summary.cells[fact.id].stage]++;
  return counts;
}

// Keeps a calculation in reading order inside a Hebrew sentence.
const ltr = text => '\u2066' + text + '\u2069';
const product = (a, b) => ltr(a + ' × ' + b);

// ---- What waits now -------------------------------------------------------

// The same three groups the scheduler draws from. A fact appears in one only:
// a mistake is a better reason to meet again than the time that has passed.
export function waiting(summary, row = 0) {
  const cells = timesFacts.map(fact => summary.cells[fact.id]).filter(cell => !row || cell.a === row);
  const again = [], check = [], fresh = [], later = [];
  for (const cell of cells) {
    if (!cell.lastAt) fresh.push(cell);
    else if (cell.reinforce || cell.stage < 2) again.push(cell);
    else (cell.due ? check : later).push(cell);
  }
  const missed = cell => Number(cell.lastOutcome === 'miss');
  again.sort((a, b) => missed(b) - missed(a) || b.lastAt - a.lastAt);
  check.sort((a, b) => a.dueAt - b.dueAt);
  later.sort((a, b) => a.dueAt - b.dueAt);
  return {again, check, fresh, later};
}

const spoken = list => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' או ' + list.at(-1);
export function laneReason(lane, cells) {
  if (lane === 'check') return 'עבר זמן מאז שזכרת';
  if (lane === 'fresh') return 'עוד לא פגשת';
  const seen = new Set(cells.map(cell => cell.lastOutcome));
  const causes = [['miss', 'טעות'], ['assisted', 'הצצה'], ['slow', 'מחשבה ארוכה']]
    .filter(([outcome]) => seen.has(outcome)).map(([, word]) => word);
  return causes.length ? 'אחרי ' + spoken(causes) : 'כדי לחזק את הזיכרון';
}

// ---- When a fact returns --------------------------------------------------

const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];
export function dayPhrase(at, now = Date.now()) {
  const start = new Date(now), end = new Date(at);
  const midnight = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((midnight(end) - midnight(start)) / 86400000);
  if (days <= 0) return at <= now ? 'עכשיו' : 'היום';
  if (days === 1) return 'מחר';
  if (days === 2) return 'מחרתיים';
  if (days < 7) return end.getDay() === 6 ? 'בשבת' : 'ביום ' + weekdays[end.getDay()];
  if (days === 7) return 'בעוד שבוע';
  if (days === 14) return 'בעוד שבועיים';
  return 'בעוד ' + days + ' ימים';
}

// `when` is short enough for a list; `why` finishes the sentence "it returns".
export function comesBack(cell, now = Date.now()) {
  if (!cell.lastAt) return {when:'', why:''};
  if (cell.reinforce || cell.stage < 2) return {when:'בקרוב', why:{
    miss:'כדי לנסות שוב אחרי הטעות',
    assisted:'כדי לפתור אותו בלי לראות קודם את התשובה',
    slow:'עד שהתשובה תעלה מיד',
  }[cell.lastOutcome] || 'כדי לחזק את הזיכרון'};
  const when = dayPhrase(cell.dueAt, now);
  // An earlier success is on record, but a later slip still has to be made good.
  if (cell.stage < cell.earned) return {when, why:'כדי לוודא שהוא חזר לזיכרון'};
  return {when, why:['', '', 'כדי לבדוק אם הוא נשאר בזיכרון', 'כדי לבדוק אם הוא נשאר גם אחרי כמה ימים', 'לבדיקה קצרה'][cell.stage]};
}

export function returnLine(cell, now = Date.now()) {
  const {when, why} = comesBack(cell, now);
  if (!when) return 'עוד לא פגשת אותו בשידור.';
  return (when === 'עכשיו' ? 'הוא מחכה לך עכשיו, ' : 'הוא יחזור ' + when + ', ') + why + '.';
}

export function laterLine(later, now = Date.now()) {
  if (!later.length) return '';
  const when = dayPhrase(later[0].dueAt, now);
  const count = later.filter(cell => dayPhrase(cell.dueAt, now) === when).length;
  return when + (count === 1 ? ' יחזור תרגיל אחד לבדיקה.' : ' יחזרו ' + count + ' תרגילים לבדיקה.');
}

// ---- Around one question --------------------------------------------------

// Shown before she answers, so it speaks about the last meeting and never
// about the product.
export function whyNow(cell, {answers = [], helped = false} = {}) {
  if (answers.some(answer => answer.id === cell.id && !answer.correct)) return 'פספסת אותו קודם בשידור. עכשיו מהזיכרון.';
  if (helped && cell.lastOutcome !== 'miss') return 'ראית את התשובה לפני כמה דקות. עכשיו מהזיכרון.';
  if (!cell.lastAt) return 'תרגיל חדש בלוח שלך.';
  if (cell.lastOutcome === 'miss') return 'טעית בו בפעם הקודמת. ננסה שוב.';
  if (cell.lastOutcome === 'assisted') return 'בפעם הקודמת ראית קודם את התשובה.';
  if (cell.lastOutcome === 'slow') return 'בפעם הקודמת לקח זמן להיזכר.';
  if (cell.stage < 2) return 'פתרת אותו לבד. נחזק את הזיכרון.';
  if (!cell.due) return 'חיזוק לתרגיל שכבר הצלחת בו.';
  if (cell.stage < cell.earned) return 'בודקות שהוא חזר לזיכרון.';
  return 'עבר זמן מאז שזכרת אותו. הוא עוד שם?';
}

// What the typed number says about the slip. The product is already on screen.
export function slipNote({a, b, answer}, typed) {
  if (!Number.isInteger(typed) || typed === answer) return '';
  const wrote = 'כתבת ' + typed + '. ';
  if (typed === a + b) return wrote + 'זה ' + a + ' ועוד ' + b + ', וכאן כופלים.';
  if (answer > 9 && typed === Number([...String(answer)].reverse().join(''))) return wrote + 'הספרות נכונות, רק הסדר התהפך.';
  for (const [x, y, group, missing] of [[a - 1, b, b, true], [a, b - 1, a, true], [a + 1, b, b, false], [a, b + 1, a, false]]) {
    if (typed !== x * y || Math.min(x, y) < 1 || Math.max(x, y) > 10) continue;
    return wrote + 'זה ' + product(x, y) + (missing ? '. חסרה עוד קבוצה של ' + group + '.' : '. יש כאן קבוצה של ' + group + ' יותר מדי.');
  }
  const other = timesFacts.find(fact => fact.answer === typed);
  return other ? wrote + 'זאת התוצאה של ' + product(other.a, other.b) + '.' : wrote.trim();
}

// ---- A way to remember ----------------------------------------------------

// The factor that makes the product easiest to rebuild decides the method.
// `groups` splits the dot picture the way the calculation does; a missing
// group is one to take away from ten.
const methods = [
  [1, m => ({text:'כפול 1 משאיר את המספר כמו שהוא.', steps:[], groups:[1]})],
  [10, m => ({text:m + ' עשרות.', steps:[], groups:[10]})],
  [2, m => ({text:'מחברים את המספר לעצמו.', steps:[m + ' + ' + m + ' = ' + 2 * m], groups:[1, 1]})],
  [5, m => ({text:'חצי מכפול 10.', steps:['10 × ' + m + ' = ' + 10 * m, 5 * m + ' + ' + 5 * m + ' = ' + 10 * m], groups:[5]})],
  [9, m => ({text:'כפול 10, ומורידים קבוצה אחת.', steps:['10 × ' + m + ' = ' + 10 * m, 10 * m + ' − ' + m + ' = ' + 9 * m], groups:[9], missing:1})],
  [4, m => ({text:'פעמיים כפול 2.', steps:['2 × ' + m + ' = ' + 2 * m, '2 × ' + 2 * m + ' = ' + 4 * m], groups:[2, 2]})],
  [3, m => ({text:'כפול 2, ועוד קבוצה אחת.', steps:['2 × ' + m + ' = ' + 2 * m, 2 * m + ' + ' + m + ' = ' + 3 * m], groups:[2, 1]})],
  [6, m => ({text:'כפול 5, ועוד קבוצה אחת.', steps:['5 × ' + m + ' = ' + 5 * m, 5 * m + ' + ' + m + ' = ' + 6 * m], groups:[5, 1]})],
  [8, m => ({text:'מכפילים ב־2 שלוש פעמים.', steps:[2, 4, 8].map(n => '2 × ' + n / 2 * m + ' = ' + n * m), groups:[4, 4]})],
  [7, m => ({text:'כפול 5, ועוד כפול 2.', steps:['5 × ' + m + ' = ' + 5 * m, '2 × ' + m + ' = ' + 2 * m, 5 * m + ' + ' + 2 * m + ' = ' + 7 * m], groups:[5, 2]})],
];
export function wayToRemember({a, b, answer}, cells) {
  const [factor, build] = methods.find(([n]) => n === a || n === b);
  const way = {missing:0, byRows:factor === a, ...build(factor === a ? b : a)};
  if (answer === 56) Object.assign(way, {text:'ארבע ספרות ברצף: ' + ltr('5, 6, 7, 8') + '.', steps:['56 = 7 × 8']});
  // A solved mirror is the shortest way of all, and she found it herself.
  const mirror = a !== b && cells?.[b + 'x' + a];
  if (mirror?.stage > 0) way.known = 'כמו ' + product(b, a) + ', שכבר פתרת לבד.';
  return way;
}
