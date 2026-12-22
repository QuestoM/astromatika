// Finds games from the words a girl or a parent would type. Hebrew hangs small words on the
// front of a word (בשברים) and changes its ending (שבר, שברים), so words are compared by
// their stem. Everything here runs on her device.
const finals = {ך:'כ', ם:'מ', ן:'נ', ף:'פ', ץ:'צ'};
const quotes = '״׳\'"`‘’“”';
const plain = value => String(value ?? '').normalize('NFKD').toLowerCase()
  .replace(new RegExp('[\\p{M}\\p{Cf}' + quotes + ']', 'gu'), '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const closed = word => word.replace(/[ךםןףץ]/g, letter => finals[letter]);
export const fold = value => closed(plain(value));

// Words that describe the search itself, or the girl who is searching, and not the subject.
const filler = new Set(('משחק משחקים משחקי תרגיל תרגילים תרגילי תרגול לתרגל ללמוד לומדים לומדות לשחק של עם את על איך מה זה עד או יש אני רוצה בשביל ' +
  'עובד עובדת כיתה כתה כיתות גיל בת בנות ילדות ילדה ילדים שלי שלנו game games the a').split(' ').map(fold));
// Beside one of these a number is her class or her age. Elsewhere it belongs to a name: "5 יחידות".
const counted = new Set(['כיתה', 'כתה', 'כיתות', 'גיל', 'בת', 'בנות', 'ילדות', 'ילדה', 'ילדים'].map(fold));

// Endings of the plural, the feminine and the joined form (כוכבי לכת) come off, unless too little
// is left. The ת of a joined form (מעבדת הפיזיקה) needs four letters left: כספת is not כסף.
export function stem(word) {
  const short = word.replace(/(?:יות|ות|ימ|ית|ה|י|s)$/, '');
  if (short !== word) return short.length >= 3 ? short : word;
  return /^[א-ת]{4,}ת$/.test(word) ? word.slice(0, -1) : word;
}
// "והשברים" holds "השברים" and "שברים", and "מהחלל" holds "חלל". Only the small words that are
// really written this way come off: מ, ש and כ alone begin too many words of their own (מספרים, שפות).
const bare = word => [/^[ובלה]/, /^(?:ו[בלה]|מה|ש[בל])/].map(front => word.replace(front, ''))
  .filter(rest => rest !== word && rest.length >= 3);
const about = (set, word) => set.has(word) || bare(word).some(rest => set.has(rest));

// Where a word is found decides what it is worth: in the name of the game (100), among its search
// words (60), in what is inside it or on its shelf (30), in the sentence that describes it (14).
const weights = [100, 60, 30, 14];
// How it is found decides the rest: the word itself (1), another form of it such as שבר for שברים
// (.95), the beginning of a word she is still typing (.75), the same word behind a prefix letter
// in the game's text (.65), a guess (.4). A prefix letter taken off her own word keeps .8 of that.
const [same, form, start, behind, slip, stripped] = [1, .95, .75, .65, .4, .8];

export const searchText = fields => fields.map(field => String(field ?? '').replace(/\|/g, ' ')).join('|');
// Each word keeps the way it is written on screen, to show her which word a guess was read as.
export function searchIndex(text) {
  const parts = new RegExp('[^\\p{L}\\p{N}\\p{M}' + quotes + ']+', 'u'), edge = new RegExp('^[' + quotes + ']+|[' + quotes + ']+$', 'g');
  return text.split('|').map(field => field.normalize('NFKD').replace(/\p{Cf}/gu, '').split(parts)
    .map(shown => ({shown:shown.replace(edge, ''), word:fold(shown)})).filter(entry => entry.word)
    .map(entry => ({...entry, stem:stem(entry.word), bare:bare(entry.word)})));
}

// Letters that sound the same to a child who spells by ear.
const alike = new Set(['אע', 'אה', 'עה', 'כק', 'כח', 'טת', 'סש'].flatMap(([a, b]) => [a + b, b + a]));
// In a word of six letters or more, one wrong letter after the first is nearly always a typing slip.
const long = 6;
// A slip keeps the first sound of the word and gets one thing wrong that children do get wrong:
// a letter that sounds the same (מטמטיקה), a missing or added א ה ו י (אנגלת), a letter typed
// twice (רובוטט), two neighbours in the wrong order (אלגרבה). In a short word any other letter
// makes another word: עיגול is not עיכול, and עוגה is not נוגה.
function near(a, b) {
  if (a === b || a.length < 4 || b.length < 3 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i), any = i > 0 && Math.min(a.length, b.length) >= long;
  if (x.length === y.length) return b.length > 3 && ((any || alike.has(x[0] + y[0])) && x.slice(1) === y.slice(1) ||
    i > 0 && a.length > 4 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  const [more, less, whole] = x.length > y.length ? [x, y, a] : [y, x, b];
  if (!i || more.slice(1) !== less) return false;
  return any || more[0] === whole[i - 1] || 'אהוי'.includes(more[0]) && Math.min(a.length, b.length) > 3;
}

function quality(typed, entry, prose) {
  if (entry.word === typed.text) return same;
  // Short stems and the first two letters of a word meet by chance in a sentence.
  if (typed.forms && entry.stem === typed.stem && (!prose || typed.stem.length > 3)) return form;
  if (typed.half && (!prose || typed.text.length > 2) && entry.word.startsWith(typed.text)) return start;
  // Letters come off one side only, and the word stays as it is: with both stripped מפות meets
  // שפות, and with the ending changed as well אדמה meets האדם.
  if (typed.own && typed.text.length > 2 && entry.bare.some(word => word === typed.text || typed.half && word.startsWith(typed.text))) return behind;
  return 0;
}
function reach(forms, index) {
  let best = 0;
  for (const typed of forms) for (let field = 0; field < typed.fields; field++) for (const entry of index[field])
    best = Math.max(best, weights[field] * typed.worth * quality(typed, entry, field === 3));
  return best;
}
// A guess is a slip, or a word that needed both a prefix letter taken off and another ending.
function guess(forms, index) {
  let best = 0, meant = '';
  for (const typed of forms) for (let field = 0; field < Math.min(3, typed.fields); field++) for (const entry of index[field]) {
    const value = weights[field] * typed.worth * slip;
    if (value > best && (near(typed.text, entry.word) || near(typed.stem, entry.stem) || typed.stem === entry.stem && typed.text.length > 2))
      [best, meant] = [value, entry.shown];
  }
  return {slip:best, meant};
}

// One typed word against every game: {strict, slip, meant} for each of them.
function grade({word, whole, exact}, indexes) {
  const shape = (text, worth, fields, more) => ({text, stem:stem(text), worth, fields, ...more});
  // A word read through the other keyboard has to be a whole name or search word, in any of its forms.
  if (exact) return indexes.map(index => ({strict:reach([shape(word, 1, 3, {forms:true})], index), slip:0}));
  const own = shape(word, 1, 4, {own:true, forms:true, half:!whole});
  const forms = [own];
  // The article is part of how she says the word: "הירח" and "ירח" are one search.
  if (word[0] === 'ה' && word.length > 3) forms.push(shape(word.slice(1), stripped, 4, {forms:true, half:!whole}));
  // A word that some name or search word holds is read as she typed it: מספרים is not מ and ספרים.
  // Otherwise the prefix comes off in the same step, so a sentence that happens to say "בחלל"
  // does not hide the games about חלל. What is left has to stand in a game as it is, or begin a
  // word there once four letters of it are typed: לבשל is not the beginning of בשליפה.
  if (!indexes.some(index => reach([{...own, fields:3}], index))) {
    if (word[0] !== 'ה') for (const rest of bare(word)) forms.push(shape(rest, stripped, 3, {half:!whole && rest.length > 3}));
    // A two-letter noun behind ה, ב or ל (הלב, ביד) has to be a whole name or search word.
    if (/^[הבל]..$/u.test(word) && !filler.has(word.slice(1))) forms.push(shape(word.slice(1), stripped, 2));
  }
  const strict = indexes.map(index => reach(forms, index));
  // A word that some game knows is not a slip of another word.
  return strict.some(Boolean) ? strict.map(value => ({strict:value, slip:0})) : indexes.map(index => ({strict:0, ...guess(forms, index)}));
}

// The word she is still typing may be half a word. A word is finished when another follows it
// or when it ends in a final letter (ם ן ץ ף ך): "דף" is not the beginning of "דפוסים".
function typedWords(query, finished) {
  const list = plain(query).split(' ').filter(Boolean);
  return list.map((raw, i) => ({word:closed(raw), exact:finished, whole:finished || i < list.length - 1 || /[ךםןףץ]$/.test(raw)}));
}

// Each pass forgives a little more, and runs only when the one before it found nothing:
// every word as it is, every word with slips, then some of the words, then those with slips.
const passes = [{every:true}, {every:true, slips:true}, {}, {slips:true}];

function lookup(query, indexes, certain) {
  const typed = typedWords(query, certain), aged = typed.some(({word}) => about(counted, word));
  const wanted = typed.filter(({word}) => !about(filler, word) && (typed.length === 1 || !/^\p{L}$/u.test(word)) && !(aged && /^\p{N}+$/u.test(word)));
  if (!wanted.length) return {games:indexes.map((_, i) => i), guess:null, all:true};
  if (certain && wanted.some(({word}) => word.length < 3)) return {games:[], guess:null};
  const table = wanted.map(item => grade(item, indexes));
  // Once some words may be missing, none of the others may be half a word as well.
  const whole = wanted.at(-1).whole ? table : [...table.slice(0, -1), grade({...wanted.at(-1), whole:true}, indexes)];
  for (const pass of certain ? passes.slice(0, 1) : passes) {
    if (!pass.every && wanted.length === 1) break;
    const rows = indexes.map((_, i) => {
      const marks = (pass.every ? table : whole).map(column => column[i]), scores = marks.map(mark => mark.strict || (pass.slips ? mark.slip : 0));
      return {i, marks, hits:scores.filter(Boolean).length, total:scores.reduce((sum, value) => sum + value, 0)};
    }).filter(row => pass.every ? row.hits === wanted.length : row.hits)
      .sort((a, b) => b.hits - a.hits || b.total - a.total || a.i - b.i);
    if (rows.length) return {games:rows.map(row => row.i), partial:!pass.every, guess:pass.slips
      ? new Map(rows.map(row => [row.i, row.marks.filter(mark => !mark.strict && mark.slip).map(mark => mark.meant)])) : null};
  }
  return {games:[], guess:null};
}

// The keys of the Israeli keyboard, for a word typed with the other language switched on. The
// comma, period and semicolon keys are ת, ץ and ף, so this reads the text before it is folded.
// A key that gives no letter in the other language (q and w, or ת in an English word) shows
// that she did type in the language she meant.
const keys = ['qwertyuiopasdfghjkl;\'zxcvbnm,./', '/\'קראטוןםפשדגכעיחלךף,זסבהנמצתץ.'];
function otherKeys(text) {
  const typed = text.trim().toLowerCase(), latin = /[a-z]/.test(typed);
  if (latin === /[א-ת]/.test(typed)) return '';
  const [from, to] = latin ? keys : [keys[1], keys[0]];
  const read = [...typed].map(key => to[from.indexOf(key)] ?? key).join('').replace(/\s+/g, ' ');
  return /^[\p{L}\p{N} ]+$/u.test(read) ? read : '';
}

// Returns {games, guess, partial, all, layout, meant}. games holds the positions of the matching
// games, best first. guess is set when only guesses matched: for each game, the words her words
// were read as. partial says that no game holds all her words. all says that her words name
// nothing to look for, so every game is returned. layout is set when nothing matched until the
// keys were read in the other language ('he' or 'en'), with meant the text that was understood.
export function searchGames(query, indexes) {
  const found = lookup(query, indexes);
  if (found.games.length) return found;
  const meant = otherKeys(String(query ?? '')), again = meant ? lookup(meant, indexes, true) : found;
  return again.games.length && !again.all ? {...again, layout:/[א-ת]/.test(meant) ? 'he' : 'en', meant} : found;
}
// The positions of the matching games, best first.
export const findGames = (query, indexes) => searchGames(query, indexes).games;
