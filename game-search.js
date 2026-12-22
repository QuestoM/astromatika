// Finds games from the words a girl or a parent would type. Hebrew hangs small words on the
// front of a word (בשברים) and changes its ending (שבר, שברים), so words are compared by
// their stem. Everything here runs on her device.
const finals = {ך:'כ', ם:'מ', ן:'נ', ף:'פ', ץ:'צ'};
// Words that describe the search itself and not the subject.
const filler = new Set('משחק משחקים תרגיל תרגילים תרגול לתרגל ללמוד לומדים לומדות לשחק של עם את על איך מה זה עד או יש אני רוצה בשביל כיתה כתה game games the a'
  .split(' ').map(word => fold(word)));

export function fold(value) {
  return String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/[\p{M}\p{Cf}״׳'"`‘’“”]/gu, '')
    .replace(/[ךםןףץ]/g, letter => finals[letter])
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
const words = value => fold(value).split(' ').filter(Boolean);
export function stem(word) {
  const short = word.replace(/(?:יות|ות|ימ|ית|ה|s)$/, '');
  return short.length >= 3 ? short : word;
}
// "והשברים" holds "השברים" and "שברים".
const bare = word => [word.slice(1), word.slice(2)].filter((rest, i) =>
  rest.length >= 3 && [...word.slice(0, i + 1)].every(letter => 'והבלמשכ'.includes(letter)));

// Fields in order of weight: the name, search words, the subject, the description.
const weights = [100, 60, 30, 14];
export const searchText = fields => fields.map(fold).join('|');
export function searchIndex(text) {
  return text.split('|').map(field => words(field).map(word => ({word, stem:stem(word), bare:bare(word)})));
}

// One letter typed wrong, missing, added or swapped with its neighbour.
function near(a, b) {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y ||
    (a.length > 4 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
function quality(query, entry, field, loose) {
  const target = stem(query), prose = field === 3;
  if (entry.word === query) return 1;
  // Short stems and the first two letters of a word meet by chance in a sentence.
  if (entry.stem === target && (!prose || target.length > 3)) return .95;
  if ((!prose || query.length > 2) && entry.word.startsWith(query)) return .75;
  if (query.length > 2 && entry.bare.some(word => word === query || word.startsWith(query) || (!prose && stem(word) === target))) return .65;
  if (loose && !prose && (near(query, entry.word) || near(target, entry.stem))) return .4;
  return 0;
}
function score(query, index, {loose, bare:strip}) {
  let best = 0;
  // The article is part of how she says the word: "הירח" and "ירח" are one search.
  const forms = strip ? bare(query) : query[0] === 'ה' ? bare(query).slice(0, 1) : [];
  for (const form of [query, ...forms])
    index.forEach((field, i) => field.forEach(entry => {
      best = Math.max(best, weights[i] * quality(form, entry, i, loose) * (form === query ? 1 : .8));
    }));
  return best;
}

// Each pass forgives a little more, and runs only when the one before it found nothing:
// a small word stuck to the front, a slip of one letter, then a word that doesn't fit.
const passes = [{every:true}, {every:true, bare:true}, {every:true, bare:true, loose:true}, {bare:true}, {bare:true, loose:true}];

// Returns the positions of the matching games, best first.
export function findGames(query, indexes) {
  const typed = words(query);
  const wanted = typed.filter(word => !filler.has(word) && (typed.length === 1 || !/^\p{L}$/u.test(word)));
  if (!wanted.length) return indexes.map((_, i) => i);
  for (const pass of passes) {
    if (!pass.every && wanted.length === 1) break;
    const rows = indexes.map((index, i) => {
      const scores = wanted.map(word => score(word, index, pass)), hits = scores.filter(Boolean).length;
      return {i, hits, total:scores.reduce((sum, value) => sum + value, 0)};
    }).filter(row => pass.every ? row.hits === wanted.length : row.hits);
    if (rows.length) return rows.sort((a, b) => b.hits - a.hits || b.total - a.total || a.i - b.i).map(row => row.i);
  }
  return [];
}
