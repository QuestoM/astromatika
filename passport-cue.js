// The stamp itself is derived from learning evidence. This tab remembers only unread invitations.
import { collections, passportProgress } from './passport.js';
import { load } from './storage.js';

const scope = () => window.AstroAccounts?.scope() || 'guest';
const sessionKey = () => 'astromatika.postcard-notices.v1.' + scope();
const memory = new Map();
let sessionAvailable = true;
const stampIds = ['first', 'second'];
function unread() {
  const key = sessionKey();
  if (!sessionAvailable) return memory.get(key) || [];
  let entries = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved)) entries = saved.filter(e => e && Object.hasOwn(collections, e.area) && stampIds.includes(e.id));
  } catch { sessionAvailable = false; return memory.get(key) || []; }
  memory.set(key, entries);
  return entries;
}
function write(entries) {
  const key = sessionKey();
  memory.set(key, entries);
  try {
    if (entries.length) sessionStorage.setItem(key, JSON.stringify(entries));
    else sessionStorage.removeItem(key);
  } catch { sessionAvailable = false; }
}
const threshold = id => id === 'first' ? 1 : 3;
function eligible(entry) {
  return !window.AstroAccounts?.status().restoring && passportProgress(entry.area, load) >= threshold(entry.id);
}
function destination(entry) {
  const path = '#passport/' + entry.area + '/' + entry.id;
  return location.pathname.endsWith('/math.html') ? './index.html' + path : path;
}
function makeLink(entry) {
  const link = document.createElement('a');
  link.href = destination(entry);
  link.textContent = 'גלויה חדשה מ' + collections[entry.area].guide + ' ✉';
  link.className = 'ac-postcard';
  link.dataset.postcardCue = entry.area + '/' + entry.id;
  return link;
}
function syncMenu() {
  const header = document.querySelector('academy-header');
  if (!header?.menu) return;
  const entries = unread().filter(eligible);
  // A cached result page may return after the child has already opened its postcard.
  document.querySelectorAll('[data-postcard-cue]').forEach(link => {
    if (!entries.some(e => e.area + '/' + e.id === link.dataset.postcardCue)) link.remove();
  });
  const first = entries[0];
  const previous = header.menu.querySelector('.ac-postcard');
  if (first && previous?.getAttribute('href') !== destination(first)) {
    const link = makeLink(first);
    if (previous) previous.replaceWith(link);
    else header.menu.querySelector('h2').after(link);
  } else if (!first) previous?.remove();
  header.trigger.toggleAttribute('data-new-postcard', Boolean(first));
  header.trigger.setAttribute('aria-label', first ? 'כלים ופעולות · מחכה לך גלויה חדשה' : 'כלים ופעולות');
}
export function watchPostcards(area, key) {
  const actor = scope();
  const contribution = value => passportProgress(area, k => k === key ? value : {});
  let previous = contribution(load(key));
  return (next, persist) => {
    if (actor !== scope()) return;
    const count = contribution(next);
    // A second tab might have completed a stamp since this game opened.
    const prior = count > previous ? contribution(load(key)) : count;
    persist();
    previous = count;
    if (count <= prior || actor !== scope()) return;
    const after = passportProgress(area, load);
    const before = after - count + prior;
    const entries = unread().slice();
    for (const id of stampIds) {
      const goal = threshold(id);
      if (before < goal && after >= goal && !entries.some(e => e.area === area && e.id === id))
        entries.push({area, id});
    }
    if (entries.length !== unread().length) {
      write(entries);
      syncMenu();
    }
  };
}
export function resultPostcard(area, eventId) {
  const entries = unread();
  const entry = entries.find(e => e.area === area && (!e.event || e.event === eventId) && eligible(e));
  if (!entry) return null;
  if (!entry.event) {
    entry.event = eventId;
    write(entries);
  }
  return makeLink(entry);
}
export function openPostcard(area, id) {
  const entries = unread();
  if (!entries.some(e => e.area === area && e.id === id && eligible(e))) return;
  write(entries.filter(e => e.area !== area || e.id !== id));
  syncMenu();
}
window.addEventListener('academy-account-changed', syncMenu);
window.addEventListener('academy-progress-updated', syncMenu);
window.addEventListener('pageshow', syncMenu);
syncMenu();
// The classic math page runs its flight engine in a non-module script.
window.AstroPostcards = {watchPostcards, resultPostcard};
