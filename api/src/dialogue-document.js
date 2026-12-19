// Bookmarks and delivery results contain IDs and counters only. No text or audio.
import limits from './dialogue-limits.js';
const editions = new Map(Object.entries(limits));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const time = value => Number.isSafeInteger(value) && value > 0;

function validBook(book, length) {
  const page = value => Number.isInteger(value) && value >= 1 && value <= length;
  if (!record(book) || Object.keys(book).length !== 4 || !page(book.page) ||
      !Array.isArray(book.seen) || book.seen.length > length || !record(book.marks)) return false;
  if (!book.seen.every((n, i) => page(n) && (!i || n > book.seen[i - 1]))) return false;
  if (book.seen.length) {
    if (!time(book.at) || !book.seen.includes(book.page)) return false;
  } else if (book.page !== 1 || book.at !== 0) return false;
  return Object.entries(book.marks).every(([key, mark]) =>
    page(Number(key)) && String(Number(key)) === key && record(mark) && Object.keys(mark).length === 2 &&
    typeof mark.on === 'boolean' && time(mark.at));
}

function validRoutes(routes) {
  return record(routes) && Object.entries(routes).every(([lang,route]) =>
    (lang === 'en' || lang === 'it') && record(route) && Object.entries(route).every(([key,attempt]) => {
      if (!/^[a-z]+-[1-8]$/.test(key) || !editions.has(lang+'-'+key.split('-')[0])) return false;
      return record(attempt) && Object.keys(attempt).length === 6 && time(attempt.at) && time(attempt.round) &&
        [0,1,2].includes(attempt.help) && [0,1,2,3].includes(attempt.miss) &&
        typeof attempt.done === 'boolean' && [0,1,2].includes(attempt.best) && (!attempt.done || attempt.best > 0);
    }));
}

export function validDialogueDocument(value) {
  return record(value) && (Object.keys(value).length === 0 ||
    (Object.keys(value).every(k=>k==='books' || k==='routes') && record(value.books) &&
      (!Object.hasOwn(value,'routes') || validRoutes(value.routes)) &&
      Object.entries(value.books).every(([id, book]) => editions.has(id) && validBook(book, editions.get(id)))));
}
