import assert from 'node:assert/strict';
import test from 'node:test';
import { drawPuzzle } from '../math-drawing.js';
import { evaluate, mistakeNote, readPuzzle, sequenceJumps, sequencePattern, substitute } from '../math-feedback.js';
import { getQuestion } from '../math-puzzles.js';
import { readEquation } from '../math-speech.js';

const plain = text => text.replace(/[\u2066-\u2069]/g, '');
const seeds = [0, 1, 7, 42, 20261222];
function everyPuzzle(visit, from = seeds) {
  for (const field of [false, true]) for (let world = 0; world < 4; world++) for (let level = 0; level < 6; level++)
    for (let index = 0; index < 5; index++) for (const seed of from)
      visit(getQuestion(world, level, index, seed, field), [world, level, field ? 'field' : 'planet', index, seed].join('/'));
}
const numbers = text => new Set(plain(text).match(/\d+(?:\.\d+)?/g));

test('every wrong answer gets an explanation, and none of them prints the solution', () => {
  const many = [...seeds, ...Array.from({ length: 95 }, (_, i) => 1000 + i * 37)];
  let notes = 0, wordings = new Set();
  everyPuzzle((q, place) => {
    const printed = numbers([q.prompt, q.display, JSON.stringify([q.pairs, q.diagram])].join(' ')), solution = q.options[q.answer];
    q.options.forEach((option, choice) => {
      if (choice === q.answer) return;
      const note = plain(mistakeNote(q, choice));
      notes++;
      wordings.add(note.replace(/\d+(?:\.\d+)?/g, 'N'));
      assert.ok(note.length > 20, place + ' explains something: ' + note);
      assert.notEqual(note, q.retry, place + ' explains ' + option + ' and not only the general rule');
      assert.doesNotMatch(note, /undefined|NaN|Infinity|null|\[object/, place + ' ' + note);
      // Trying her number out can lead to the solution by chance. It stays private then too.
      if (!printed.has(solution)) assert.ok(!numbers(note).has(solution), place + ' reveals ' + solution + ' after ' + option + ': ' + note);
    });
  }, many);
  assert.equal(notes, 2 * 4 * 6 * 5 * many.length * 3);
  assert.ok(wordings.size > 80, 'Different mistakes are explained differently: ' + wordings.size);
});

test('every calculation written in a note is true', () => {
  let checked = 0;
  everyPuzzle((q, place) => q.options.forEach((_, choice) => {
    if (choice === q.answer) return;
    for (const [, left, right] of plain(mistakeNote(q, choice)).matchAll(/((?:\(|\d)[\d.+−×÷() ]*[+−×÷][\d.+−×÷() ]*) = (\d+(?:\.\d+)?)/g)) {
      checked++;
      assert.ok(Math.abs(evaluate(left) - Number(right)) < 0.01, place + ': ' + left + ' = ' + right);
    }
  }));
  assert.ok(checked > 100, 'The notes do show calculations: ' + checked);
});

test('a note can be read aloud without losing a sign', () => {
  everyPuzzle((q, place) => q.options.forEach((_, choice) => {
    if (choice === q.answer) return;
    assert.doesNotMatch(readEquation(plain(mistakeNote(q, choice))), /[★◆◇→×÷=−+()]|undefined/, place);
  }));
});

test('arithmetic follows the order that the notes teach', () => {
  assert.equal(evaluate('2 × 3 + 4'), 10);
  assert.equal(evaluate('4 + 2 × 3'), 10);
  assert.equal(evaluate('(4 + 2) × 3'), 18);
  assert.equal(evaluate('18 × 6 − 18 ÷ 6'), 105);
  assert.equal(evaluate('4 + 2 × 3', true), 18, 'The usual slip adds first');
  assert.equal(substitute('2 × a + b', 7, 3), '2 × 7 + 3');
  assert.equal(substitute('a × (a + b)', 2, 5), '2 × (2 + 5)');
});

test('the order of operations and the brackets each have their own explanation', () => {
  const q = (rule, ask, value) => ({ prompt: 'מה התוצאה לפי הכלל החדש?', display: rule + '\n' + ask, options: ['0', String(value)], answer: 0 });
  assert.match(mistakeNote(q('a ★ b = a + 2 × b', '4 ★ 3 = ?', 18), 1), /לפני הכפל/);
  assert.match(mistakeNote(q('a ★ b = a × (b + 1)', '4 ★ 3 = ?', 13), 1), /מדלגים על הסוגריים/);
  assert.match(mistakeNote(q('a ★ b = 2 × a + b', '7 ★ 3 = ?', 13), 1), /מחליפים בין המספרים/);
  assert.match(mistakeNote(q('a ★ b = 2 × a + b', '7 ★ 3 = ?', 14), 1), /נשאר עוד צעד/);
  assert.match(mistakeNote(q('a ★ b = 2 × a + b', '7 ★ 3 = ?', 11), 1), /במקום להוסיף/);
});

test('each usual slip on the advanced field stages is recognised', () => {
  const slip = (puzzle, value, answer = '999') => plain(mistakeNote({ advanced: true, retry: 'כלל כללי.', prompt: '', ...puzzle, options: [answer, String(value)], answer: 0 }, 1));
  const twice = { display: '8 → (×4 + 3) → (×4 + 3) → ?' };
  assert.match(slip(twice, 131, '143'), /מוסיפים 3 רק בלחיצה האחרונה/);
  assert.match(slip(twice, 8, '143'), /המספר שמתחילים ממנו/);
  assert.match(slip(twice, 35, '143'), /באמצע הדרך/);
  assert.match(slip({ display: '10 → (×3 − 2) → (×3 − 2) → ?' }, 88, '82'), /מחסירים 2 רק בלחיצה האחרונה/);
  const undone = { display: '7 → +7 → −7 → ×3 → ?' };
  assert.match(slip(undone, 27, '21'), /לפני הכפתור ×3 צריך להופיע על הצג 9/);
  assert.match(slip(undone, 13, '21'), /ממש לפני הכפתור ×3/, 'no whole number leads there, so the note asks for the real one');
  assert.doesNotMatch(slip({ display: '6 → ×4 → ÷4 → +5 → ?' }, 16, '11'), /11/, 'the reading before the last button is the solution by chance');

  const turned = { prompt: 'הצג מחליף בין שתי הספרות. מה סכום המספר המקורי והמספר החדש?' };
  assert.match(slip({ ...turned, display: '78' }, 156, '165'), /78 \+ 78/);
  assert.match(slip({ ...turned, display: '55' }, 10, '110'), /סכום הספרות, 5 \+ 5/);
  assert.match(slip({ ...turned, display: '55' }, 100, '110'), /היחידות, 5 \+ 5, ואחר כך את העשרות, 5 \+ 5/);

  const packed = { prompt: 'על כל קבוצת מגשים מלאה מתווספת דגימה אחת. כמה דגימות יֵצאו בסך הכול?', display: '5 מגשים · 7 בכל מגש\n2 מגשים בקבוצה' };
  assert.match(slip(packed, 40, '37'), /35 דגימות ועוד 5\. .*לא על כל מגש/);
  assert.match(slip(packed, 36, '37'), /35 דגימות ועוד 1\. כמה קבוצות שלמות של 2 מגשים יש ב־5 מגשים\?/);

  const way = { prompt: 'כמה צעדים נסע הרכב בסך הכול?', diagram: { top: ['+3', '+2', '−4', '+3'], bottom: [15, 18, 20, 16, 19] } };
  assert.match(slip(way, 24, '12'), /יותר מהדרך כולה/);
  assert.match(slip(way, 8, '12'), /פחות מהדרך כולה. חברי את הצעדים קדימה ואת הצעדים אחורה/);
  assert.match(slip({ ...way, diagram: { ...way.diagram, top: ['+3', '…', '−4', '+3'] } }, 8, '12'), /גם חץ בלי מספר/);
  const burnt = { ...way, prompt: 'בכל צעד הרכב צורך שתי יחידות דלק. כמה יחידות נצרכו?' };
  assert.match(slip(burnt, 8, '24'), /לנסיעה ישרה מ־15 ל־19/);
  assert.match(slip(burnt, 22, '24'), /מספיקות ל־11 צעדים/);
  assert.match(slip(burnt, 12, '24'), /מספר הצעדים/);
});

test('the jumps under a solved sequence describe the rule that made it', () => {
  assert.deepEqual(sequenceJumps([3, 7, 11, 15]), ['+4', '+4', '+4']);
  assert.deepEqual(sequenceJumps([38, 33, 28, 23]), ['−5', '−5', '−5']);
  assert.deepEqual(sequenceJumps([3, 6, 12, 24]), ['×2', '×2', '×2']);
  assert.deepEqual(sequenceJumps([2, 3, 5, 8, 12]), ['+1', '+2', '+3', '+4']);
  assert.deepEqual(sequenceJumps([5, 7, 15, 17, 25]), ['+2', '+8', '+2', '+8']);
  // A rule that no pair of neighbours shows gets no misleading labels.
  assert.equal(sequencePattern([1, 2, 3, 5, 8]), 'sum');
  assert.equal(sequenceJumps([1, 2, 3, 5, 8]), null);
});

test('the drawing shows the open place, then the number she tries, then the solution', () => {
  everyPuzzle((q, place) => {
    const solution = q.options[q.answer], tried = q.options[(q.answer + 1) % 4];
    const open = drawPuzzle(q), trial = drawPuzzle(q, { trial: tried }), solved = drawPuzzle(q, { solved: true });
    const gaps = (open.match(/class="fe-gap"/g) || []).length;
    assert.equal((trial.match(/fe-gap is-trial/g) || []).length, gaps, place);
    assert.doesNotMatch(open + trial, /is-solved/, place + ' keeps the solution private');
    if (gaps) {
      assert.match(trial, new RegExp('is-trial">' + tried.replace('.', '\\.') + '<'), place);
      assert.match(solved, new RegExp('is-solved">' + solution.replace('.', '\\.') + '<'), place);
      assert.doesNotMatch(solved, /\?</, place + ' leaves nothing open once it is solved');
    }
    assert.doesNotMatch(open + trial + solved, /undefined|NaN/, place);
  });
});

test('an arrow left open is written in only on the solved map, and the whole way adds up', () => {
  let found = 0;
  everyPuzzle((q, place) => {
    if (!q.diagram?.top.includes('…')) return;
    found++;
    const legs = html => [...html.matchAll(/class="fm-leg"[^>]*><b[^>]*>([^<]+)</g)].map(match => match[1]);
    const open = legs(drawPuzzle(q)), solved = drawPuzzle(q, { solved: true }), stops = q.diagram.bottom;
    assert.deepEqual(open, q.diagram.top.map(String), place + ' keeps the open arrow open');
    assert.deepEqual(legs(solved), stops.slice(1).map((stop, i) => (stop < stops[i] ? '−' : '+') + Math.abs(stop - stops[i])), place);
    // The explanation adds up these very numbers.
    const way = stops.slice(1).reduce((sum, stop, i) => sum + Math.abs(stop - stops[i]), 0);
    assert.ok(plain(q.explanation).includes('= ' + way + ' צעדים'), place);
    assert.match(drawPuzzle(q), /חסר מספר מעל חץ\?/);
    assert.doesNotMatch(solved, /חסר/, place + ' asks for nothing once it is solved');
  });
  assert.ok(found > 20, 'the maps with an open arrow were checked');
});

test('hours on a clock jump forward past twelve', () => {
  const q = { prompt: 'השעות קופצות בצעדים שווים קדימה. מה השעה החסרה?', display: '4 , 7 , 10 , ? , 4', options: ['1', '2', '3', '13'], answer: 0 };
  assert.equal(readPuzzle(q).kind, 'sequence');
  assert.deepEqual([...drawPuzzle(q, { solved: true }).matchAll(/span 2">([^<]+)</g)].map(match => match[1]), ['+3', '+3', '+3', '+3']);
});
