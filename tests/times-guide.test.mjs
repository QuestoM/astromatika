import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceTimes, pickTimesFact, timesFacts, timesSummary } from '../times-engine.js';
import { comesBack, dayPhrase, laneReason, laterLine, returnLine, slipNote, tierCounts, waiting, wayToRemember, whyNow } from '../times-guide.js';

const DAY = 86400000, start = new Date(2026, 2, 1, 10).getTime();
const plain = text => text.replace(/[\u2066\u2069]/g, '');
const answered = (doc, id, at, extra = {}) => {
  const fact = timesFacts.find(item => item.id === id);
  return advanceTimes(doc, {id, at, attemptId:id + '-' + at, answer:String(fact.answer), elapsedMs:1500, ...extra});
};
const cellOf = (doc, id, now) => timesSummary(doc, now).cells[id];

test('a first visit has one group: the whole table is new', () => {
  const summary = timesSummary({}, start), groups = waiting(summary);
  assert.deepEqual([groups.again, groups.check, groups.later].map(list => list.length), [0, 0, 0]);
  assert.equal(groups.fresh.length, 100);
  assert.equal(waiting(summary, 7).fresh.length, 10);
  assert.deepEqual(tierCounts(summary), [100, 0, 0, 0, 0]);
  assert.equal(whyNow(summary.cells['7x8']), 'תרגיל חדש בלוח שלך.');
});

test('each fact waits in one group, and the group says why it returned', () => {
  let doc = answered({}, '7x8', start, {answer:'54'});
  doc = answered(doc, '6x9', start + 1000, {elapsedMs:9000});
  doc = answered(doc, '2x3', start + 2000);
  doc = answered(doc, '4x5', start + 3000, {assisted:true});
  const soon = waiting(timesSummary(doc, start + 5000));
  assert.deepEqual(soon.again.map(cell => cell.id), ['7x8', '4x5', '6x9'], 'the mistake comes first');
  assert.equal(laneReason('again', soon.again), 'אחרי טעות, הצצה או מחשבה ארוכה');
  assert.equal(laneReason('again', soon.again.slice(0, 1)), 'אחרי טעות');
  assert.equal(laneReason('again', soon.again.slice(-1)), 'אחרי מחשבה ארוכה');
  assert.deepEqual(soon.later.map(cell => cell.id), ['2x3']);
  assert.equal(laterLine(soon.later, start + 5000), 'מחר יחזור תרגיל אחד לבדיקה.');
  const nextDay = waiting(timesSummary(doc, start + DAY + 60000));
  assert.deepEqual(nextDay.check.map(cell => cell.id), ['2x3']);
  assert.equal(laterLine(nextDay.later), '');
  const listed = Object.values(nextDay).flat().map(cell => cell.id);
  assert.equal(new Set(listed).size, 100);
  assert.equal(listed.length, 100);
});

test('whatever the scheduler picks from its lanes is also shown as waiting', () => {
  let doc = {};
  for (const [n, fact] of timesFacts.entries()) {
    if (n % 3 === 0) doc = answered(doc, fact.id, start + n * 1000);
    if (n % 7 === 1) doc = answered(doc, fact.id, start + n * 1000, {answer:'0'});
  }
  const now = start + 2 * DAY, summary = timesSummary(doc, now), groups = waiting(summary);
  const shown = new Set([...groups.again, ...groups.check, ...groups.fresh].map(cell => cell.id));
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    const fact = pickTimesFact(doc, {turn:n, now, random});
    assert.ok(shown.has(fact.id), fact.id + ' was offered without a reason on the board');
  }
});

test('the return of a fact follows its own schedule', () => {
  let doc = answered({}, '7x8', start);
  assert.equal(returnLine(cellOf(doc, '7x8', start + 5000), start + 5000), 'הוא יחזור מחר, כדי לבדוק אם הוא נשאר בזיכרון.');
  assert.equal(returnLine(cellOf(doc, '7x8', start + DAY), start + DAY), 'הוא מחכה לך עכשיו, כדי לבדוק אם הוא נשאר בזיכרון.');
  assert.equal(whyNow(cellOf(doc, '7x8', start + DAY)), 'עבר זמן מאז שזכרת אותו. הוא עוד שם?');
  doc = answered(doc, '7x8', start + DAY);
  // 1 March 2026 is a Sunday; the third check is due on Thursday.
  assert.equal(comesBack(cellOf(doc, '7x8', start + DAY + 5), start + DAY + 5).when, 'ביום חמישי');
  doc = answered(doc, '7x8', start + 4 * DAY);
  assert.equal(returnLine(cellOf(doc, '7x8', start + 4 * DAY + 5), start + 4 * DAY + 5), 'הוא יחזור בעוד שבועיים, לבדיקה קצרה.');
  doc = answered(doc, '7x8', start + 5 * DAY, {answer:'54'});
  assert.equal(returnLine(cellOf(doc, '7x8', start + 5 * DAY + 5)), 'הוא יחזור בקרוב, כדי לנסות שוב אחרי הטעות.');
  doc = answered(doc, '7x8', start + 6 * DAY);
  const repairing = cellOf(doc, '7x8', start + 6 * DAY + 5);
  assert.ok(repairing.stage < repairing.earned);
  assert.equal(returnLine(repairing, start + 6 * DAY + 5), 'הוא יחזור מחר, כדי לוודא שהוא חזר לזיכרון.');
  assert.equal(whyNow(cellOf(doc, '7x8', start + 7 * DAY)), 'בודקות שהוא חזר לזיכרון.');
  assert.equal(returnLine(cellOf({}, '7x8', start)), 'עוד לא פגשת אותו בשידור.');
});

test('a practised answer without a clock never speaks about time', () => {
  const doc = answered({}, '7x8', start, {elapsedMs:null}), cell = cellOf(doc, '7x8', start + 5);
  assert.equal(whyNow(cell), 'פתרת אותו לבד. נחזק את הזיכרון.');
  assert.equal(returnLine(cell), 'הוא יחזור בקרוב, כדי לחזק את הזיכרון.');
  assert.equal(laneReason('again', [cell]), 'כדי לחזק את הזיכרון');
});

test('a fact missed earlier in the round says so when it returns', () => {
  const cell = cellOf(answered({}, '7x8', start, {answer:'1'}), '7x8', start + 60000);
  const answers = [{id:'7x8', correct:false}, {id:'2x2', correct:true}];
  assert.equal(whyNow(cell, {answers, helped:true}), 'פספסת אותו קודם בשידור. עכשיו מהזיכרון.');
  assert.equal(whyNow(cell), 'טעית בו בפעם הקודמת. ננסה שוב.');
  assert.equal(whyNow(cellOf({}, '7x8', start), {helped:true}), 'ראית את התשובה לפני כמה דקות. עכשיו מהזיכרון.');
});

test('days are counted on the calendar, not in blocks of 24 hours', () => {
  const evening = new Date(2026, 2, 1, 23, 30).getTime();
  const at = (day, hour = 9) => new Date(2026, 2, day, hour).getTime();
  assert.equal(dayPhrase(evening - 1, evening), 'עכשיו');
  assert.equal(dayPhrase(evening + 60000, evening), 'היום');
  assert.deepEqual([2, 3, 4, 6, 7, 8, 11, 15].map(day => dayPhrase(at(day), evening)),
    ['מחר', 'מחרתיים', 'ביום רביעי', 'ביום שישי', 'בשבת', 'בעוד שבוע', 'בעוד 10 ימים', 'בעוד שבועיים']);
});

test('a reason shown before the answer never prints the product', () => {
  for (const fact of timesFacts) {
    let doc = {};
    const notes = [whyNow(cellOf(doc, fact.id, start)), whyNow(cellOf(doc, fact.id, start), {helped:true})];
    for (const extra of [{answer:'0'}, {assisted:true}, {elapsedMs:9000}, {elapsedMs:null}, {}]) {
      const cell = cellOf(answered({}, fact.id, start, extra), fact.id, start + 5);
      notes.push(whyNow(cell), whyNow(cell, {helped:true}), whyNow({...cell, due:true}));
    }
    for (const note of notes) {
      assert.ok(note.length > 0 && note.length <= 45, note);
      assert.doesNotMatch(note, /\d/, fact.id + ' ' + note);
    }
  }
});

test('a slip note is true for every wrong number she can type', () => {
  const fact = (a, b) => ({a, b, answer:a * b});
  assert.equal(slipNote(fact(7, 8), 56), '');
  assert.equal(slipNote(fact(7, 8), undefined), '');
  assert.equal(slipNote(fact(7, 8), 15), 'כתבת 15. זה 7 ועוד 8, וכאן כופלים.');
  assert.equal(slipNote(fact(7, 8), 65), 'כתבת 65. הספרות נכונות, רק הסדר התהפך.');
  assert.equal(plain(slipNote(fact(7, 8), 48)), 'כתבת 48. זה 6 × 8. חסרה עוד קבוצה של 8.');
  assert.equal(plain(slipNote(fact(7, 8), 49)), 'כתבת 49. זה 7 × 7. חסרה עוד קבוצה של 7.');
  assert.equal(plain(slipNote(fact(7, 8), 64)), 'כתבת 64. זה 8 × 8. יש כאן קבוצה של 8 יותר מדי.');
  assert.equal(plain(slipNote(fact(7, 8), 54)), 'כתבת 54. זאת התוצאה של 6 × 9.');
  assert.equal(slipNote(fact(7, 8), 53), 'כתבת 53.');
  for (const item of timesFacts) for (let typed = 0; typed <= 120; typed++) {
    const note = plain(slipNote(item, typed));
    if (typed === item.answer) { assert.equal(note, ''); continue; }
    assert.ok(note.startsWith('כתבת ' + typed + '.'), note);
    for (const [, x, y] of note.matchAll(/(\d+) × (\d+)/g)) assert.equal(x * y, typed, item.id + ' ' + note);
    const gap = note.match(/קבוצה של (\d+)/);
    if (gap) assert.equal(Math.abs(item.answer - typed), Number(gap[1]), item.id + ' ' + note);
    assert.equal(gap ? note.includes('חסרה') : false, Boolean(gap) && typed < item.answer);
  }
});

test('every method is correct arithmetic that ends at the product, drawn with the right dots', () => {
  for (const item of timesFacts) {
    const way = wayToRemember(item);
    assert.ok(way.text.length > 0);
    for (const step of way.steps) {
      const [left, right] = step.split(' = ');
      const value = text => {
        const [x, sign, y] = text.split(' ');
        return sign === undefined ? Number(x) : {'×':x * y, '+':Number(x) + Number(y), '−':x - y}[sign];
      };
      assert.equal(value(left), value(right), item.id + ' ' + step);
    }
    if (way.steps.length) assert.ok(way.steps.at(-1).match(/\d+/g).map(Number).includes(item.answer), item.id);
    const size = way.byRows ? item.a : item.b;
    assert.equal(way.groups.reduce((sum, n) => sum + n, 0), size, item.id + ' groups cover the whole picture');
    assert.ok(way.missing === 0 || size + way.missing === 10);
  }
});

test('a mirror she already solved is offered as the first way', () => {
  const doc = answered({}, '8x7', start), cells = timesSummary(doc, start + 5).cells;
  assert.equal(plain(wayToRemember({a:7, b:8, answer:56}, cells).known), 'כמו 8 × 7, שכבר פתרת לבד.');
  assert.equal(wayToRemember({a:8, b:7, answer:56}, cells).known, undefined);
  assert.equal(wayToRemember({a:7, b:7, answer:49}, cells).known, undefined);
});
