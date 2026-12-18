import { load, save } from './storage.js';
import { comicTitles } from './comic-titles.js';

export const comicKey = 'astromatika.comics.v1';
export const comicPageCount = 50;
const books = new Set(Object.keys(comicTitles));
const validPage = page => Number.isInteger(page) && page >= 1 && page <= comicPageCount;
const validChoice = choice => choice === 0 || choice === 1;

function clean(record) {
  // Old records carried a visit calendar and no bookmark. Their decisions
  // still belong to the reader, irrespective of how many visits were saved.
  const choices = {}, bookmarks = {};
  for (const [key, choice] of Object.entries(record?.choices || {})) {
    const [book, number] = key.split('-');
    const page = Number(number);
    if (books.has(book) && validPage(page) && key === book + '-' + page && validChoice(choice))
      choices[key] = choice;
  }
  for (const [book, page] of Object.entries(record?.bookmarks || {}))
    if (books.has(book) && validPage(page)) bookmarks[book] = page;
  const result = { choices, bookmarks };
  if (books.has(record?.lastBook) && bookmarks[record.lastBook]) result.lastBook = record.lastBook;
  return result;
}

// Intentional rereads and revised decisions beat an unchanged copy. For
// simultaneous edits to the same key, converge on the same value regardless
// of sync order or device clocks. No reader action deletes a saved key.
function mergeValue(before, left, right) {
  if (left === undefined || left === before) return right ?? left ?? before;
  if (right === undefined || right === before) return left;
  return left > right ? left : right;
}

function mergeNumbers(base, local, remote) {
  const merged = {};
  const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  for (const key of [...keys].sort()) merged[key] = mergeValue(base[key], local[key], remote[key]);
  return merged;
}

export function mergeComicProgress(base, local, remote) {
  const [b, l, r] = [base, local, remote].map(clean);
  const merged = {
    choices: mergeNumbers(b.choices, l.choices, r.choices),
    bookmarks: mergeNumbers(b.bookmarks, l.bookmarks, r.bookmarks),
  };
  const last = mergeValue(b.lastBook, l.lastBook, r.lastBook);
  if (last) merged.lastBook = last;
  return merged;
}

// Unsupported account builds would otherwise write into unscoped guest storage.
function current() {
  if (globalThis.window?.AstroAccounts?.confirmedProgress?.(comicKey)) return clean(load(comicKey));
}

export function comicState() {
  return current() ?? clean();
}

export function lastComicBookmark(state = comicState()) {
  const id = state?.lastBook;
  const page = state?.bookmarks?.[id];
  if (books.has(id) && validPage(page)) return { id, page };
}

function update(book, page, choice) {
  const state = current();
  if (!state) return clean();
  if (!books.has(book) || !validPage(page)) return state;
  const key = book + '-' + page;
  const changed = validChoice(choice) && state.choices[key] !== choice;
  if (!changed && state.bookmarks[book] === page && state.lastBook === book) return state;
  state.bookmarks[book] = page;
  state.lastBook = book;
  if (changed) state.choices[key] = choice;
  save(comicKey, state);
  return state;
}

export function bookmarkComic(book, page) {
  return update(book, page);
}

export function chooseComic(book, page, choice) {
  return validChoice(choice) ? update(book, page, choice) : comicState();
}
