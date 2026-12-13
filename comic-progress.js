import { load, save } from './storage.js';

export const comicKey = 'astromatika.comics.v1';
export const comicPageCount = 50;
const pageKey = /^(?:kepler|roni|nitza|lyra|luma|pip)-([1-9]|[1-4][0-9]|50)$/;
const calendar = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function jerusalemDay(at = Date.now()) {
  const parts = Object.fromEntries(calendar.formatToParts(at).map(p => [p.type, p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}

function validDay(value, currentDay) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || (currentDay && value > currentDay)) return false;
  const instant = new Date(value + 'T00:00:00Z');
  return Number.isFinite(instant.getTime()) && instant.toISOString().slice(0, 10) === value;
}

function firstDays(days) {
  return [...new Set(days)].sort().slice(0, comicPageCount);
}

function clean(record, currentDay) {
  const days = firstDays((Array.isArray(record?.days) ? record.days : []).filter(day => validDay(day, currentDay)));
  const choices = {};
  for (const [id, choice] of Object.entries(record?.choices || {})) {
    const page = pageKey.exec(id);
    if (page && Number(page[1]) <= days.length && (choice === 0 || choice === 1)) choices[id] = choice;
  }
  return { days, choices };
}

function validThrough(currentDay, ...confirmed) {
  // The API validates visits against its own Jerusalem clock. A slower device
  // must retain dates that the server has already acknowledged.
  let limit = currentDay;
  for (const record of confirmed) {
    for (const day of Array.isArray(record?.days) ? record.days : []) {
      if (typeof day === 'string' && day > limit && validDay(day)) limit = day;
    }
  }
  return limit;
}

export function mergeComicProgress(base, local, remote) {
  const currentDay = validThrough(jerusalemDay(), base, remote);
  const [b, l, r] = [base, local, remote].map(record => clean(record, currentDay));
  const days = firstDays([...b.days, ...l.days, ...r.days]);
  const choices = {};
  const keys = new Set([...Object.keys(b.choices), ...Object.keys(l.choices), ...Object.keys(r.choices)]);
  for (const key of [...keys].sort()) {
    const before = b.choices[key], left = l.choices[key], right = r.choices[key];
    // A changed answer beats an unchanged copy. There is no erase action.
    // Opposing first choices, made independently, have no common answer. A
    // deterministic tie-break converges on both devices and can be edited again.
    if (left === undefined || left === before) choices[key] = right ?? left ?? before;
    else if (right === undefined || right === before) choices[key] = left;
    else choices[key] = Math.max(left, right);
  }
  return { days, choices };
}

// Earlier account scripts put unknown keys in guest storage. The confirmed
// snapshot is available only for a verified account and a supported key.
function confirmedRecord() {
  return globalThis.window?.AstroAccounts?.confirmedProgress?.(comicKey);
}

export function comicState() {
  const confirmed = confirmedRecord();
  return confirmed ? clean(load(comicKey), validThrough(jerusalemDay(), confirmed)) : { days: [], choices: {} };
}

export function visitComics() {
  const confirmed = confirmedRecord();
  if (!confirmed) return { days: [], choices: {} };
  const day = jerusalemDay();
  const record = load(comicKey);
  const state = clean(record, validThrough(day, confirmed));
  if (state.days.length < comicPageCount && !state.days.includes(day)) {
    state.days.push(day);
    state.days.sort();
    save(comicKey, state);
  } else if (Array.isArray(record?.days) && record.days.length > comicPageCount) {
    // Compact an older record once, including any oversized pending upload.
    save(comicKey, state);
  }
  return state;
}

export function chooseComic(speaker, page, choice) {
  const state = comicState();
  if (typeof speaker !== 'string' || !Number.isInteger(page) || page > state.days.length ||
      (choice !== 0 && choice !== 1)) return state;
  const key = speaker + '-' + page;
  if (!pageKey.test(key) || state.choices[key] === choice) return state;
  state.choices[key] = choice;
  save(comicKey, state);
  return state;
}
