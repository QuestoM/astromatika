// The account stores panel numbers only. Text and audio remain in the story.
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

export function validDialogueDocument(value) {
  return record(value) && (Object.keys(value).length === 0 ||
    (Object.keys(value).length === 1 && record(value.books) &&
      Object.entries(value.books).every(([id, book]) => editions.has(id) && validBook(book, editions.get(id)))));
}
