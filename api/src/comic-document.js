const books = new Set(['kepler', 'luma', 'nitza', 'roni', 'pip', 'lyra']);
const page = n => Number.isInteger(n) && n >= 1 && n <= 50;
const record = v => !!v && typeof v === 'object' && !Array.isArray(v);

// An older tab can still send a pending save. Validate this legacy field,
// but never use a date or a visit count to grant access to a page.
function legacyDays(days) {
  return Array.isArray(days) && days.length <= 50 && days.every((day, i) => {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        (i && days[i-1] >= day)) return false;
    const date = new Date(day + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === day;
  });
}

export function validComicDocument(value) {
  if (!record(value)) return false;
  if (!Object.keys(value).length) return true;
  const { choices, bookmarks, days, lastBook } = value;
  if (!record(choices)) return false;
  if (days !== undefined) {
    if (Object.keys(value).length !== 2 || !legacyDays(days)) return false;
  } else {
    if (Object.keys(value).length !== (lastBook === undefined ? 2 : 3) || !record(bookmarks)) return false;
    if (lastBook !== undefined && (!books.has(lastBook) || !Object.hasOwn(bookmarks,lastBook))) return false;
    if (Object.entries(bookmarks).some(([id, n]) => !books.has(id) || !page(n))) return false;
  }
  return Object.entries(choices).every(([key, choice]) => {
    const [id, number] = key.split('-');
    const n = Number(number);
    return books.has(id) && page(n) && key === id + '-' + n && (choice === 0 || choice === 1);
  });
}
