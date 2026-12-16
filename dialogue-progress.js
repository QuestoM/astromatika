import { load, save } from './storage.js';

export const dialogueKey = 'astromatika.dialogue.v1';
const languages = ['en', 'it'];
const stories = ['runway', 'midnight', 'scoop'];
const bookIds = languages.flatMap(lang => stories.map(id => lang + '-' + id));
const pageNumbers = Array.from({length: 18}, (_, i) => i + 1);
const validPage = n => Number.isInteger(n) && n >= 1 && n <= pageNumbers.length;
const validTime = n => Number.isSafeInteger(n) && n > 0;
const nextTime = at => Math.min(Number.MAX_SAFE_INTEGER, Math.max(Date.now(), at + 1));
const emptyBook = () => ({page: 1, at: 0, seen: [], marks: {}});

// A visit can move the bookmark backwards. Each phrase has its own last edit,
// including removals, so a stale offline copy cannot bring a phrase back.
export function mergeDialogueProgress(...documents) {
  const books = {};
  for (const id of bookIds) {
    const book = emptyBook();
    const seen = new Set();
    for (const doc of documents) {
      const entry = doc?.books?.[id];
      if (!entry) continue;
      if (validPage(entry.page) && validTime(entry.at)) {
        seen.add(entry.page);
        if (Array.isArray(entry.seen)) {
          for (const page of entry.seen) if (validPage(page)) seen.add(page);
        }
        if (entry.at > book.at || (entry.at === book.at && entry.page > book.page)) {
          book.page = entry.page;
          book.at = entry.at;
        }
      }
      for (const page of pageNumbers) {
        const mark = entry.marks?.[page];
        if (typeof mark?.on !== 'boolean' || !validTime(mark.at)) continue;
        const prev = book.marks[page];
        if (!prev || mark.at > prev.at || (mark.at === prev.at && !mark.on))
          book.marks[page] = {on: mark.on, at: mark.at};
      }
    }
    book.seen = pageNumbers.filter(page => seen.has(page));
    if (book.seen.length || Object.keys(book.marks).length) books[id] = book;
  }
  return {books};
}

function bookmark(lang, id, edit) {
  // Older account scripts route unknown keys to guest storage.
  if (!languages.includes(lang) || !stories.includes(id) ||
      !globalThis.window?.AstroAccounts?.confirmedProgress?.(dialogueKey)) {
    return {page: 1, seen: [], saved: []};
  }
  const key = lang + '-' + id;
  const doc = mergeDialogueProgress(load(dialogueKey));
  const book = doc.books[key] ?? emptyBook();
  if (edit) {
    edit(book);
    doc.books[key] = book;
    save(dialogueKey, doc);
  }
  return {page: book.page, seen: [...book.seen], saved: pageNumbers.filter(page => book.marks[page]?.on)};
}

export function getBookmark(lang, id) {
  return bookmark(lang, id);
}

export function markPage(lang, id, page) {
  if (!validPage(page)) return getBookmark(lang, id);
  return bookmark(lang, id, book => {
    book.page = page;
    book.at = nextTime(book.at);
    if (!book.seen.includes(page)) book.seen = [...book.seen, page].sort((a, b) => a - b);
  });
}

export function togglePhrase(lang, id, page) {
  if (!validPage(page)) return getBookmark(lang, id);
  return bookmark(lang, id, book => {
    const prev = book.marks[page];
    book.marks[page] = {on: !prev?.on, at: nextTime(prev?.at ?? 0)};
  });
}
