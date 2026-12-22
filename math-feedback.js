// What a wrong answer tells the learner. Each note puts her own number back
// into the visible puzzle, shows what would happen there and names one thing
// to compare. It never prints the solution, not even by coincidence. The same
// reading of the puzzle also draws the tiles, so the note and the picture
// cannot disagree.
import { number } from './math-puzzles.js';

const ltr = value => '\u2066' + value + '\u2069';
const shown = value => value < 0 ? ltr('−' + number(-value)) : number(value);
const same = (a, b) => Math.abs(a - b) < 1e-9;
const steps = values => values.slice(1).map((value, i) => value - values[i]);
const allSame = values => values.length > 0 && values.every(value => same(value, values[0]));
const clean = value => String(value).replace(/[\u2066-\u2069]/g, '');

// ---- Reading the puzzle -------------------------------------------------

// Split a puzzle into the pieces that a drawing or an explanation needs.
export function readPuzzle(q) {
  if (q.diagram) return { kind: 'map', ...q.diagram };
  if (q.pairs) return { kind: 'pairs', pairs: q.pairs };
  const display = clean(q.display || ''), lines = display.split('\n');
  if (display.includes(' , ')) return { kind: 'sequence', items: display.split(' , ').map(text => ({
    text, gap: text.includes('?'), marked: text.startsWith('['), value: text.includes('?') ? null : Number(text.replace(/[[\]]/g, '')),
  })) };
  if (/^a [★◆◇] b = /.test(display)) return { kind: 'rules', rules: lines.slice(0, -1), ask: lines.at(-1) };
  if (display.includes(' → ')) return { kind: 'chain', items: display.split(' → ').map(text => ({
    text, gap: text.includes('?'), button: !/^[\d?]+$/.test(text),
  })) };
  return { kind: 'text', lines };
}
const gapOf = items => items.findIndex(item => item.gap);

// ---- Rules such as "a ★ b = 2 × a + b" ----------------------------------

function spellOut(rule) {
  return rule.replace(/([0-9ab)])(?=[ab(])/g, '$1 × ');
}
export function substitute(rule, a, b) {
  return spellOut(rule).replace(/[ab]/g, name => name === 'a' ? number(a) : number(b));
}
// With flat=true addition binds tighter than multiplication. That is the usual
// slip, so the note can recognise it instead of guessing.
export function evaluate(expression, flat = false) {
  const tokens = expression.match(/\d+(?:\.\d+)?|[+−×÷()]/g);
  let at = 0;
  const levels = flat ? ['×÷', '+−'] : ['+−', '×÷'];
  const read = depth => {
    if (depth === 2) {
      if (tokens[at] !== '(') return Number(tokens[at++]);
      at++;
      const inside = read(0);
      at++;
      return inside;
    }
    let value = read(depth + 1);
    while (at < tokens.length && levels[depth].includes(tokens[at])) {
      const sign = tokens[at++], next = read(depth + 1);
      value = sign === '+' ? value + next : sign === '−' ? value - next : sign === '×' ? value * next : value / next;
    }
    return value;
  };
  return read(0);
}
const press = (button, value) => evaluate((value < 0 ? '(0 − ' + number(-value) + ')' : number(value)) + ' ' + button.replace(/^\(|\)$/g, ''));
const undo = { '+': (value, n) => value - n, '−': (value, n) => value + n, '×': (value, n) => value / n, '÷': (value, n) => value * n };
// The reading that a button must start from to end on this value.
const unpress = (button, value) => [...button.matchAll(/([+−×÷])\s*(\d+)/g)].reverse()
  .reduce((reading, [, sign, n]) => undo[sign](reading, Number(n)), value);
// The last operation a careful solver would do, and everything before it.
function lastStep(expression) {
  let depth = 0;
  const signs = [...expression].flatMap((sign, at) => {
    depth += Number(sign === '(') - Number(sign === ')');
    return depth === 0 && /[+−×÷]/.test(sign) ? [{ sign, at }] : [];
  });
  const last = signs.filter(({ sign }) => '+−'.includes(sign)).at(-1) || signs.at(-1);
  return { ...last, before: expression.slice(0, last.at).trim(), rest: expression.slice(last.at) };
}

// ---- Words --------------------------------------------------------------

// Working out her answer can land on the solution by chance. A note then uses
// its next wording, unless that number is already printed in the puzzle.
function wordingFor(q, value) {
  const digits = text => clean(text).match(/\d+(?:\.\d+)?/g) || [];
  const solution = String(q.options[q.answer]);
  const printed = digits([q.prompt, q.display, JSON.stringify([q.pairs, q.diagram]), value].join(' ')).includes(solution);
  return (...wordings) => printed ? wordings[0] : wordings.find(text => !digits(text).includes(solution)) ?? wordings.at(-1);
}

function move(from, to) {
  if (same(from, to)) return 'לא זזים';
  return (to > from ? 'עולים ב־' : 'יורדים ב־') + number(Math.abs(to - from));
}
const here = value => 'אם נשים כאן ' + number(value) + ', ';
const turns = (from, to) => 'לפי התשובה שלך ' + shown(from) + ' הופך ל־' + shown(to);
const counted = (count, one, many) => count === 1 ? one : number(count) + ' ' + many;
const hourWords = count => ['לא עובר זמן', 'עוברת שעה אחת', 'עוברות שעתיים'][count] || 'עוברות ' + count + ' שעות';

// ---- Sequences ----------------------------------------------------------

// The operation between neighbours, when one short pattern explains them all.
export function sequencePattern(values) {
  const jumps = steps(values), ratios = values.slice(1).map((value, i) => value / values[i]);
  if (allSame(jumps)) return 'equal';
  if (allSame(ratios)) return 'factor';
  if (allSame(steps(jumps))) return 'growing';
  if (values.length > 3 && values.slice(2).every((value, i) => same(value, values[i] + values[i + 1]))) return 'sum';
  for (const period of [2, 3])
    if (jumps.length > period && jumps.slice(period).every((jump, i) => same(jump, jumps[i]))) return 'cycle' + period;
  const every = (list, start) => list.filter((_, i) => i % 2 === start);
  if ([0, 1].some(start => allSame(every(ratios, start)) && allSame(every(jumps, 1 - start)))) return 'alternating';
  const lane = start => every(values, start);
  if ([0, 1].every(start => allSame(steps(lane(start))) || allSame(lane(start).slice(1).map((v, i) => v / lane(start)[i])))) return 'lanes';
  return 'rule';
}
// Labels that can sit between the tiles once the puzzle is solved.
export function sequenceJumps(values) {
  const pattern = sequencePattern(values);
  if (['sum', 'lanes', 'rule'].includes(pattern)) return null;
  const jumps = steps(values), ratios = values.slice(1).map((value, i) => value / values[i]);
  const signed = jump => (jump < 0 ? '−' : '+') + number(Math.abs(jump));
  const scaled = ratio => ratio < 1 ? '÷' + number(1 / ratio) : '×' + number(ratio);
  if (pattern === 'factor') return ratios.map(scaled);
  if (pattern !== 'alternating') return jumps.map(signed);
  const factors = [0, 1].find(start => allSame(ratios.filter((_, i) => i % 2 === start)) &&
    allSame(jumps.filter((_, i) => i % 2 !== start)));
  return jumps.map((jump, i) => i % 2 === factors ? scaled(ratios[i]) : signed(jump));
}

function sequenceNote(q, items, value, say) {
  const marked = items.flatMap((item, i) => item.marked ? [i] : []);
  if (marked.length === 2) {
    const [small, big] = marked.map(i => items[i].value).sort((a, b) => a - b);
    return say('אם ההפרש הוא ' + number(value) + ', אז ' + ltr(small + ' + ' + value + ' = ' + number(small + value)) +
      '. האות הגדול יותר הוא ' + big + '.', 'הפרש של ' + number(value) + ' לא מביא מ־' + small + ' ל־' + big + '.');
  }
  // A repaired reading is a gap too: the number in brackets is known to be wrong.
  const gap = marked.length ? marked[0] : gapOf(items);
  const values = items.map((item, i) => i === gap ? Number(q.options[q.answer]) : item.value);
  const step = Math.max(0, gap - 1);
  const [from, to] = gap ? [values[gap - 1], value] : [value, values[1]];
  const known = i => i >= 0 && i + 1 < values.length && i !== gap && i + 1 !== gap;
  const pair = i => 'מ־' + number(values[i]) + ' ל־' + number(values[i + 1]);
  const nearest = period => {
    for (let far = period; far < values.length; far += period)
      for (const i of [step - far, step + far]) if (known(i)) return i;
    return -1;
  };
  const mine = 'מ־' + number(from) + ' ל־' + number(to);
  if (/השעות/.test(q.prompt)) {
    const hours = (a, b) => (b - a + 12) % 12, other = nearest(1);
    return say(here(value) + mine + ' ' + hourWords(hours(from, to)) + '. כמה שעות עוברות ' + pair(other) + '?',
      'ספרי את השעות ' + mine + ', ואז ' + pair(other) + '. האם יוצא אותו מספר?');
  }
  const pattern = sequencePattern(values);
  if (pattern === 'equal') return say(here(value) + mine + ' ' + move(from, to) + '. מה קורה ' + pair(nearest(1)) + '?',
    'השווי את הקפיצה ' + mine + ' לקפיצה ' + pair(nearest(1)) + '. הן צריכות להיות שוות.');
  if (pattern === 'growing') return say(here(value) + mine + ' ' + move(from, to) + '. רשמי גם את הקפיצות האחרות. האם הן משתנות באותו קצב?',
    'רשמי את הקפיצה ' + mine + ' ואת שאר הקפיצות. האם הן משתנות באותו קצב?');
  if (pattern.startsWith('cycle')) {
    const other = nearest(Number(pattern.at(-1)));
    if (other >= 0) return say(here(value) + mine + ' ' + move(from, to) + '. הקפיצות חוזרות לפי סדר. השווי לקפיצה ' + pair(other) + '.',
      'הקפיצות חוזרות לפי סדר. השווי את הקפיצה ' + mine + ' לקפיצה ' + pair(other) + '.');
  }
  if (pattern === 'sum') {
    const start = values.findIndex((_, i) => i + 2 < values.length && ![i, i + 1, i + 2].includes(gap));
    return 'בדקי איך ' + values[start] + ' ו־' + values[start + 1] + ' יוצרים את ' + values[start + 2] + '. ' +
      here(value) + 'הקשר הזה לא יתקיים.';
  }
  if (pattern === 'lanes') {
    const lane = values.map((v, i) => i === gap ? value : v).filter((_, i) => i % 2 === gap % 2);
    return 'קראי רק כל מספר שני. ' + here(value) + 'מקבלים ' + ltr(lane.map(number).join(', ')) + '. האם אותו צעד חוזר בכולם?';
  }
  const other = nearest(pattern === 'alternating' ? 2 : 1);
  return turns(from, to) + '. איזו פעולה הופכת את ' + number(values[other]) +
    ' ל־' + number(values[other + 1]) + '? בדקי אותה גם כאן.';
}

// ---- New symbols --------------------------------------------------------

function rulesNote(q, { rules, ask }, value, say) {
  const table = Object.fromEntries(rules.map(line => [line[2], line.slice(8)]));
  const nested = ask.match(/^\((\d+) ([★◆◇]) (\d+)\) ([★◆◇]) (\d+) = \?$/);
  if (nested) {
    const [, x, sign, y] = nested, inner = substitute(table[sign], x, y);
    return same(evaluate(inner), value)
      ? number(value) + ' היא התוצאה של הסוגריים בלבד. עכשיו הציבי אותה במקום המספר השמאלי.'
      : 'מתחילים בסוגריים: ' + ltr(inner) + '. את התוצאה מציבים במקום המספר השמאלי.';
  }
  const [, left, sign, right, total] = ask.match(/^([\d?]+) ([★◆◇]) ([\d?]+) = ([\d?]+)$/);
  const rule = table[sign];
  if (total !== '?') {
    const a = left === '?' ? value : Number(left), b = right === '?' ? value : Number(right);
    const written = substitute(rule, a, b);
    return say(here(value) + 'מחשבים ' + ltr(written + ' = ' + number(evaluate(written))) + '. צריך לקבל ' + total + '.',
      here(value) + 'מחשבים ' + ltr(written) + '. האם יוצא ' + total + '?');
  }
  const written = substitute(rule, left, right), plain = written.replace(/[()]/g, '');
  if (left !== right && same(evaluate(substitute(rule, right, left)), value))
    return number(value) + ' מתקבל כשמחליפים בין המספרים. האות ' + ltr('a') + ' היא המספר שמשמאל לסימן, ' + left + '.';
  if (plain !== written && same(evaluate(plain), value))
    return number(value) + ' מתקבל כשמדלגים על הסוגריים. מתחילים במה שבתוכם.';
  if (plain === written && same(evaluate(written, true), value))
    return number(value) + ' מתקבל כשמחברים או מחסירים לפני הכפל. כפל וחילוק קודמים.';
  const { sign: last, before, rest } = lastStep(written);
  if (same(evaluate(before), value)) return number(value) + ' הוא ' + ltr(before.replace(/^\((.*)\)$/, '$1')) + '. נשאר עוד צעד: ' + ltr(rest) + '.';
  if ('+−'.includes(last) && same(evaluate(before + (last === '+' ? ' − ' : ' + ') + rest.slice(1)), value))
    return number(value) + (last === '+' ? ' מתקבל כשמחסירים בסוף במקום להוסיף.' : ' מתקבל כשמוסיפים בסוף במקום להחסיר.') + ' בדקי את הסימן האחרון בכלל.';
  return 'אחרי שמציבים מקבלים ' + ltr(written) + '. חשבי שוב, צעד אחרי צעד.';
}

// ---- Buttons that change a reading --------------------------------------

function chainNote(q, items, value, say) {
  const gap = gapOf(items), item = items[gap];
  const play = (from, start) => items.slice(from).filter(step => step.button)
    .reduce((readings, step) => [...readings, press(step.text, readings.at(-1))], [start]);
  const end = Number(items.at(-1).text);
  if (item.button) {
    const button = item.text.replace('?', number(value)).replace(/[()]/g, '');
    const start = Number(items[gap - 1].text);
    return say('אם על הכפתור כתוב ' + ltr(button) + ', הצג עובר מ־' + start + ' ל־' + shown(press(button, start)) +
      '. הוא צריך להגיע ל־' + items[gap + 1].text + '.', 'כפתור שכתוב עליו ' + ltr(button) + ' לא מעביר את הצג מ־' + start + ' ל־' + items[gap + 1].text + '.');
  }
  if (gap < items.length - 1) {
    const reached = play(gap, value).at(-1), begin = 'אם ' + (gap ? 'כאן על הצג ' : 'מתחילים ב־') + number(value) + ', בסוף יופיע ';
    return say(begin + shown(reached) + '. צריך להופיע ' + end + '.', begin + 'מספר ' + (reached < end ? 'קטן' : 'גדול') + ' מ־' + end + '.');
  }
  const start = Number(items[0].text), readings = play(1, start), buttons = readings.length - 1;
  const seen = readings.slice(1, -1).findIndex(reading => same(reading, value));
  if (seen >= 0) return number(value) + ' מופיע על הצג באמצע הדרך. יש עוד כפתור ללחוץ עליו.';
  if (buttons > 1 && same(value, start)) return number(value) + ' הוא המספר שמתחילים ממנו. לחצי על הכפתורים לפי הסדר, אחד אחרי השני.';
  if (q.advanced) {
    const pressed = items.filter(step => step.button).map(step => step.text.replace(/[()]/g, '')), last = pressed.at(-1);
    const [, factor, sign, extra] = last.match(/^×(\d+) ([+−]) (\d+)$/) || [];
    // The same double button twice: multiplying both times but adding once is the usual slip.
    if (factor && pressed.every(button => button === last) && same(press(sign + ' ' + extra, start * factor ** buttons), value)) {
      const [once, always] = sign === '+' ? ['מוסיפים ', 'מוסיפה '] : ['מחסירים ', 'מחסירה '];
      return number(value) + ' מתקבל כש' + once + extra + ' רק בלחיצה האחרונה. כל לחיצה גם מכפילה ב־' + factor + ' וגם ' + always + extra + '.';
    }
    const needed = unpress(last, value), before = 'לפני הכפתור ' + ltr(last), look = 'בדקי מה מופיע על הצג ממש ' + before + '. האם הכפתור מביא משם ל־' + number(value) + '?';
    if (needed < 0 || !Number.isInteger(needed)) return look;
    return say('כדי לסיים ב־' + number(value) + ', ' + before + ' צריך להופיע על הצג ' + number(needed) + '. מה מופיע שם באמת?', look);
  }
  if (buttons > 1) return say('אחרי הכפתור הראשון על הצג ' + number(readings[1]) + '. המשיכי מהמספר הזה לכפתור הבא.',
    'לחצי על הכפתורים לפי הסדר. כל כפתור פועל על המספר שכבר מופיע על הצג.');
  const written = 'על הכפתור כתוב ' + ltr(items[1].text.replace(/[()]/g, '')) + '. ', way = 'מ־' + start + ' ל־' + number(value);
  return say(written + way + ' ' + move(start, value) + '. האם זה מה שהכפתור עושה?', written + 'האם הוא מעביר ' + way + '?');
}

// ---- Tables -------------------------------------------------------------

function straightLine(pairs) {
  const [[x, y], [x2, y2]] = pairs, slope = (y2 - y) / (x2 - x);
  const line = input => y + (input - x) * slope;
  return pairs.every(([input, output]) => same(line(input), output)) ? line : null;
}
function pairsNote(q, value, say) {
  const rows = q.pairs.map(row => row.map(Number)), gap = q.pairs.findIndex(row => row.includes('?'));
  const known = rows.filter((_, i) => i !== gap);
  const line = known.length > 1 && straightLine(known), [x, y] = known[0];
  const compare = 'בשורה אחרת ' + number(x) + ' הופך ל־' + number(y) + '. האם זו אותה פעולה?';
  if (gap < 0) {
    const [amount, extra] = q.prompt.match(/\d+/g)?.map(Number) || [];
    const [first, second] = known;
    if (/^נכנסו/.test(q.prompt)) return 'לפי הטבלה, ' + known.at(-1)[0] + ' מגשים הם ' + known.at(-1)[1] +
      ' דגימות. כמה מגשים נוספו מאז עד ' + amount + '?';
    if (/^המונה/.test(q.prompt)) return say('ב־' + number(value) + ' מגשים יש ' + number(line(value)) + ' דגימות. המונה מראה ' + amount + '.',
      'ב־' + number(value) + ' מגשים יש ' + (line(value) < amount ? 'פחות' : 'יותר') + ' מ־' + amount + ' דגימות.');
    if (extra) return 'השאלה היא רק על ' + extra + ' המגשים החדשים. בדקי בטבלה כמה דגימות מוסיף מגש אחד.';
    return 'השווי בין שתי שורות סמוכות בטבלה. המונה עבר מ־' + first[1] + ' ל־' + second[1] + '.';
  }
  if (/בפעם השנייה/.test(q.prompt)) return line && same(line(rows[gap][0]), value)
    ? number(value) + ' יוצא בפעם הראשונה. עכשיו הכניסי אותו שוב למכונה.'
    : 'קודם מצאי מה יוצא כשמכניסים ' + number(rows[gap][0]) + '. את המספר הזה מכניסים שוב.';
  if (q.pairs[gap][0] === '?' && line) {
    const rule = 'לפי הכלל של שאר השורות, כשנכנס ' + number(value) + ' ', wanted = number(rows[gap][1]);
    return say(rule + 'יוצא ' + shown(line(value)) + '. בשורה הזאת יצא ' + wanted + '.',
      rule + 'יוצא מספר ' + (line(value) < rows[gap][1] ? 'קטן' : 'גדול') + ' מ־' + wanted + '.');
  }
  const [input, output] = q.pairs[gap][0] === '?' ? [value, rows[gap][1]] : [rows[gap][0], value];
  return turns(input, output) + '. ' + compare;
}

// ---- Stations and arrows ------------------------------------------------

function mapNote(q, value, say) {
  const { top, bottom, operationLabel = '' } = q.diagram;
  const arrowGap = top.findIndex(label => /\?/.test(label)), stationGap = bottom.findIndex(label => /\?/.test(label));
  const stations = bottom.map(Number);
  if (arrowGap < 0 && stationGap < 0) {
    const apart = Math.abs(stations.at(-1) - stations[0]), travelled = steps(stations).reduce((sum, jump) => sum + Math.abs(jump), 0);
    if (same(value, apart)) return number(value) + ' הוא המרחק בין ההתחלה לסוף. השאלה היא על כל הדרך, כולל החזרה.';
    if (!/דלק/.test(q.prompt)) {
      if (value > travelled) return number(value) + ' צעדים הם יותר מהדרך כולה. ספרי כל חץ פעם אחת.';
      return number(value) + ' צעדים הם פחות מהדרך כולה. ' +
        (top.includes('…') ? 'גם חץ בלי מספר הוא חלק מהדרך.' : 'חברי את הצעדים קדימה ואת הצעדים אחורה.');
    }
    if (same(value, travelled)) return number(value) + ' הוא מספר הצעדים. כמה יחידות דלק צורך כל צעד?';
    const fuel = number(value) + ' יחידות דלק מספיקות ל', reach = number(value / 2);
    if (same(value, 2 * apart)) return fuel + 'נסיעה ישרה מ־' + stations[0] + ' ל־' + stations.at(-1) + '. הרכב שינה כיוון בדרך, וכל צעד צורך דלק.';
    return fuel + '־' + reach + ' צעדים. חברי את הצעדים של כל החצים. האם יוצא ' + reach + '?';
  }
  const step = arrowGap >= 0 ? arrowGap : Math.max(0, stationGap - 1);
  const from = stationGap === step ? value : stations[step], to = stationGap === step + 1 ? value : stations[step + 1];
  const signed = /^[+−]/.test(top[step]);
  if (signed) {
    const forward = top[step][0] === '+', way = to >= from ? 'קדימה' : 'אחורה';
    const scale = Number(operationLabel.match(/\d+/)?.[0] || 1);
    if (arrowGap >= 0) {
      const drove = 'אם הרכב נסע ' + counted(value, 'צעד אחד', 'צעדים') + ' מ־' + from + ', הוא ';
      return say(drove + 'היה מגיע ל־' + number(from + (forward ? 1 : -1) * value * scale) + '. הוא הגיע ל־' + to + '.',
        drove + 'לא היה מגיע ל־' + to + '.');
    }
    const written = '. על החץ כתוב ' + ltr(top[step]) + '.';
    if (/מעגל/.test(operationLabel)) {
      const moved = forward ? (to - from + 10) % 10 : (from - to + 10) % 10;
      return say(here(value) + 'הרכב עובר ' + counted(moved, 'תחנה אחת', 'תחנות') + ' ' + (forward ? 'קדימה' : 'אחורה') + ', מ־' + from + ' ל־' + to + written,
        'ספרי את התחנות מ־' + from + ' ל־' + to + ' ' + (forward ? 'קדימה' : 'אחורה') + written);
    }
    const eachStep = scale > 1 ? ' ' + operationLabel : '';
    return say(here(value) + 'הרכב זז מ־' + from + ' ל־' + to + ', כלומר ' + counted(Math.abs(to - from), 'סימון אחד', 'סימונים') + ' ' + way + written + eachStep,
      'ספרי את הסימונים מ־' + from + ' ל־' + to + written + eachStep);
  }
  const arrow = arrowGap >= 0 ? value : Number(top[step]);
  if (/ממוצע/.test(q.prompt)) return say('התחנה הבאה נמצאת בדיוק באמצע. לפי התשובה שלך המרחקים הם ' +
    number(Math.abs(to - from)) + ' ו־' + number(Math.abs(arrow - to)) + '.',
    'התחנה הבאה נמצאת בדיוק באמצע. בדקי אם ' + number(to) + ' באמצע בין ' + number(from) + ' ל־' + number(arrow) + '.');
  if (/מכפילים את התחנה בשתיים/.test(q.prompt) && stationGap !== step + 1)
    return say(here(value) + 'מקבלים ' + ltr('2 × ' + from + ' + ' + arrow + ' = ' + (2 * from + arrow)) + '. צריך להגיע ל־' + to + '.',
      'הכפילי את ' + from + ' בשתיים והוסיפי ' + arrow + '. האם יוצא ' + to + '?');
  const over = 'מעל החץ ' + number(arrow);
  const mine = turns(from, to) + ' כש' + over + '. ';
  if (q.retry) return mine + q.retry;
  const other = top.findIndex((label, i) => i !== arrowGap && i !== stationGap && i + 1 !== stationGap);
  return mine + 'בצעד אחר ' + number(stations[other]) + ' הופך ל־' + number(stations[other + 1]) + ' כשמעל החץ ' + top[other] + '. האם זו אותה פעולה?';
}

// ---- Everything written as a line ---------------------------------------

function textNote(q, lines, value, say) {
  const text = lines.join('\n'), numbers = text.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  if (/\dx|x /.test(text) && text.includes(' = ')) {
    const [left, right] = text.split(' = ').map(side => {
      const [, factor, extra] = side.match(/^(\d*)x(?: \+ (\d+))?$/);
      return Number(factor || 1) * value + Number(extra || 0);
    });
    return say('אם ' + ltr('x') + ' הוא ' + number(value) + ', צד אחד שווה ' + number(left) + ' והצד השני ' + number(right) + '. צריך לקבל אותו מספר.',
      'כתבי ' + number(value) + ' במקום ' + ltr('x') + ' בכל צד. האם יוצא אותו מספר?');
  }
  if (/המקום ה־/.test(text)) {
    const place = numbers.pop(), [first, second] = numbers, jump = second - first, count = (value - first) / jump;
    const question = 'כמה קפיצות יש מהמקום הראשון עד המקום ה־' + place + '?';
    if (count > 0 && same(count, Math.round(count))) return say('כדי להגיע מ־' + first + ' ל־' + number(value) + ' צריך ' +
      counted(count, 'קפיצה אחת', 'קפיצות') + '. ' + question, 'ספרי את הקפיצות מ־' + first + ' ל־' + number(value) + '. ' + question);
    return 'מתחילים ב־' + first + ' וזזים בכל פעם ב־' + Math.abs(jump) + '. לא נוחתים על ' + number(value) + '.';
  }
  if (/^\[/.test(text)) {
    const pair = text.match(/\[[^\]]*\?[^\]]*\]/)[0], mate = Number(pair.match(/\d+/)[0]);
    return say(here(value) + 'הסכום בזוג הוא ' + number(value + mate) + '. חברי זוג אחר שמופיע בשלמותו והשווי.',
      'חברי את ' + number(value) + ' ו־' + mate + '. עכשיו חברי זוג אחר שמופיע בשלמותו. האם הסכומים שווים?');
  }
  if (/מעוין מסמן חיסור/.test(q.prompt)) {
    const sum = lines[0].replace(' = ?', '').replaceAll('◆', '−').replaceAll('★', '+');
    if (same(evaluate(sum.replace(/[()]/g, '')), value)) return number(value) + ' מתקבל כשמדלגים על הסוגריים. מתחילים במה שבתוכם.';
    return 'בסימנים רגילים זה ' + ltr(sum) + '. התחילי במה שבתוך הסוגריים.';
  }
  const [amount, size] = numbers;
  if (/מגשים דרושים/.test(q.prompt)) {
    const room = value * size;
    if (value < 2) return (value ? 'במגש אחד יש מקום רק ל־' + size + ' דגימות.' : 'הדגימות צריכות מגשים.') + ' יש ' + amount + ' דגימות.';
    if (room < amount) return say('ב־' + value + ' מגשים יש מקום ל־' + room + ' דגימות. יש ' + amount + ', ולא לכולן יש מקום.',
      'ב־' + value + ' מגשים אין מקום לכל ' + amount + ' הדגימות.');
    return say('ב־' + value + ' מגשים יש מקום ל־' + room + ' דגימות. יש רק ' + amount + '. האם כל המגשים נחוצים?',
      'ב־' + value + ' מגשים יש מקום ליותר מ־' + amount + ' דגימות. האם כל המגשים נחוצים?');
  }
  if (/יישארו/.test(q.prompt)) return value >= size
    ? 'מ־' + value + ' דגימות אפשר למלא עוד מגש של ' + size + '. כמה יישארו אחריו?'
    : say('אם נשארו ' + value + ', ארזו ' + (amount - value) + '. האם אפשר לחלק ' + (amount - value) + ' בדיוק למגשים של ' + size + '?',
      'אם נשארו ' + value + ', כל השאר ארוזות במגשים מלאים. האם אפשר לחלק אותן בדיוק למגשים של ' + size + '?');
  if (/שתי הספרות/.test(q.prompt)) {
    const turned = Number(String(amount).padStart(2, '0').split('').reverse().join(''));
    if (value === amount) return value + ' הוא המספר המקורי. חברי אליו את המספר שאחרי ההחלפה.';
    if (value === turned) return value + ' הוא המספר שאחרי ההחלפה. חברי אליו את המספר המקורי.';
    if (value === 2 * amount) return value + ' הוא ' + ltr(amount + ' + ' + amount) + '. צריך לחבר את ' + amount + ' למספר שאחרי ההחלפה.';
    const units = amount % 10, tens = (amount - units) / 10;
    if (value === tens + units) return value + ' הוא סכום הספרות, ' + ltr(tens + ' + ' + units) + '. צריך לחבר שני מספרים של שתי ספרות.';
    return 'חברי קודם את היחידות, ' + ltr(units + ' + ' + tens) + ', ואחר כך את העשרות, ' + ltr(tens + ' + ' + units) + '.';
  }
  if (/מתווספת/.test(q.prompt)) {
    const packed = amount * size, group = numbers[2], added = value - packed;
    if (!added) return value + ' הן הדגימות בלי המתנות. כמה קבוצות שלמות יש?';
    const made = value + ' הן ' + packed + ' דגימות ועוד ' + added + '. ';
    if (added === amount) return made + 'דגימה אחת מתווספת על כל קבוצה של ' + group + ' מגשים, לא על כל מגש.';
    return made + 'כמה קבוצות שלמות של ' + group + ' מגשים יש ב־' + amount + ' מגשים?';
  }
  return '';
}

export function mistakeNote(q, choice) {
  const value = Number(q.options[choice]), puzzle = readPuzzle(q), say = wordingFor(q, value);
  const note = puzzle.kind === 'sequence' ? sequenceNote(q, puzzle.items, value, say)
    : puzzle.kind === 'rules' ? rulesNote(q, puzzle, value, say)
    : puzzle.kind === 'chain' ? chainNote(q, puzzle.items, value, say)
    : puzzle.kind === 'pairs' ? pairsNote(q, value, say)
    : puzzle.kind === 'map' ? mapNote(q, value, say)
    : textNote(q, puzzle.lines, value, say);
  return note || q.retry || 'קראי שוב את החידה ובדקי את המספר שבחרת.';
}
