import { library, labels } from './dialogue-catalog.js';
import { deliveryKey, mergeRoutes, updateAttempt } from './dialogue-dispatch.js';
import { load, save } from './storage.js';

export const dialogueKey = 'astromatika.dialogue.v1';
const languages = Object.keys(labels);
const storyPages = new Map(library.map(({id,pages}) =>
  [id, Array.from({length:pages}, (_, i) => i + 1)]));
const editions = languages.flatMap(lang => Array.from(storyPages, ([id, pages]) => [lang + '-' + id, pages]));
const validTime = n => Number.isSafeInteger(n) && n > 0;
const nextTime = at => Math.min(Number.MAX_SAFE_INTEGER, Math.max(Date.now(), at + 1));
const emptyBook = () => ({page: 1, at: 0, seen: [], marks: {}});

// A visit can move the bookmark backwards. Each phrase has its own last edit,
// including removals, so a stale offline copy cannot bring a phrase back.
export function mergeDialogueProgress(...documents) {
  const books = {};
  for (const [id, pages] of editions) {
    const book = emptyBook();
    const seen = new Set();
    for (const doc of documents) {
      const entry = doc?.books?.[id];
      if (!entry) continue;
      if (pages.includes(entry.page) && validTime(entry.at)) {
        seen.add(entry.page);
        if (Array.isArray(entry.seen)) {
          for (const page of entry.seen) if (pages.includes(page)) seen.add(page);
        }
        if (entry.at > book.at || (entry.at === book.at && entry.page > book.page)) {
          book.page = entry.page;
          book.at = entry.at;
        }
      }
      for (const page of pages) {
        const mark = entry.marks?.[page];
        if (typeof mark?.on !== 'boolean' || !validTime(mark.at)) continue;
        const prev = book.marks[page];
        if (!prev || mark.at > prev.at || (mark.at === prev.at && !mark.on))
          book.marks[page] = {on: mark.on, at: mark.at};
      }
    }
    book.seen = pages.filter(page => seen.has(page));
    if (book.seen.length || Object.keys(book.marks).length) books[id] = book;
  }
  return {books, ...mergeRoutes(documents)};
}

function bookmark(lang, id, page, edit) {
  const pages = storyPages.get(id);
  // Older account scripts route unknown keys to guest storage.
  if (!languages.includes(lang) || !pages ||
      !globalThis.window?.AstroAccounts?.confirmedProgress?.(dialogueKey)) {
    return {page: 1, seen: [], saved: []};
  }
  const key = lang + '-' + id;
  const doc = mergeDialogueProgress(load(dialogueKey));
  const book = doc.books[key] ?? emptyBook();
  if (edit && pages.includes(page)) {
    edit(book);
    doc.books[key] = book;
    save(dialogueKey, doc);
  }
  return {page: book.page, seen: [...book.seen], saved: pages.filter(page => book.marks[page]?.on)};
}

export function getBookmark(lang, id) {
  return bookmark(lang, id);
}

// Where to open a story again. A finished one starts over.
export function resumePage(lang, id) {
  const {page, seen} = bookmark(lang, id), pages = storyPages.get(id).length;
  return page === pages && seen.length === pages ? 1 : page;
}

// The story to invite her back to: the last one she opened that still has
// pages left, or the first one she has not opened yet.
export function nextBook(lang, ids) {
  const signedIn = globalThis.window?.AstroAccounts?.confirmedProgress?.(dialogueKey);
  const {books} = mergeDialogueProgress(signedIn ? load(dialogueKey) : null);
  const visits = ids.map(id => ({id, ...(books[lang + '-' + id] ?? emptyBook())}));
  const started = visits.filter(({id, seen}) => seen.length && seen.length < storyPages.get(id).length)
    .sort((a, b) => b.at - a.at);
  return (started[0] ?? visits.find(({seen}) => !seen.length))?.id;
}

export function markPage(lang, id, page) {
  return bookmark(lang, id, page, book => {
    book.page = page;
    book.at = nextTime(book.at);
    if (!book.seen.includes(page)) book.seen = [...book.seen, page].sort((a, b) => a - b);
  });
}

export function togglePhrase(lang, id, page) {
  return bookmark(lang, id, page, book => {
    const prev = book.marks[page];
    book.marks[page] = {on: !prev?.on, at: nextTime(prev?.at ?? 0)};
  });
}

export function readDeliveries(lang) {
  if (!window.AstroAccounts?.confirmedProgress?.(dialogueKey)) return {};
  return mergeDialogueProgress(load(dialogueKey)).routes?.[lang] || {};
}

export function recordDelivery(lang,book,index,action) {
  if (!languages.includes(lang) || !storyPages.has(book) ||
      !Number.isInteger(index) || index<0 || index>=8 ||
      !window.AstroAccounts?.confirmedProgress?.(dialogueKey)) return {};
  const doc=mergeDialogueProgress(load(dialogueKey));
  doc.routes ??= {};
  const route=doc.routes[lang] ??= {};
  const key=deliveryKey(book,index), previous=route[key];
  const at=nextTime(Math.max(0,...Object.values(route).map(job=>job.at)));
  const current=updateAttempt(previous,index,action,at);
  if(current && current!==previous) {
    route[key]=current;
    save(dialogueKey,doc);
  }
  return route;
}
