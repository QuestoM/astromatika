import { comicKey, comicPageCount, comicState, jerusalemDay, visitComics } from './comic-progress.js';

let checkedScope, checkedDay, fullyOpen, timer;

function suspend() {
  clearTimeout(timer);
  timer = undefined;
}

function reset() {
  suspend();
  checkedScope = checkedDay = undefined;
  fullyOpen = false;
}

function scheduleMidnight(now, day) {
  if (timer !== undefined) return;
  // Find the change of calendar date in Jerusalem. A daylight-saving change
  // between now and midnight can make the local day 23 or 25 hours long.
  let low = now, high = now + 27 * 60 * 60 * 1000;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (jerusalemDay(middle) === day) low = middle;
    else high = middle;
  }
  timer = setTimeout(() => { timer = undefined; checkVisit(); }, Math.max(1, high - Date.now()));
}

function checkVisit() {
  const accounts = window.AstroAccounts;
  if (document.hidden || !accounts?.canPlay?.()) {
    reset();
    return;
  }
  const scope = accounts.scope();
  if (checkedScope === scope && fullyOpen) return;
  const now = Date.now(), day = jerusalemDay(now);
  if (checkedScope === scope && checkedDay === day) return;
  suspend();
  // A save synchronously announces an account status change. Mark this
  // visit before saving so both the write and the notification happen once.
  checkedScope = scope;
  checkedDay = day;
  fullyOpen = false;
  const previous = comicState();
  const next = visitComics();
  fullyOpen = next.days.length === comicPageCount;
  if (!fullyOpen && !next.days.includes(day)) return reset();
  if (next.days.length > previous.days.length)
    window.dispatchEvent(new CustomEvent('academy-comic-day', { detail: { scope, day } }));
  if (!fullyOpen) scheduleMidnight(now, day);
}

window.addEventListener('academy-access-changed', checkVisit);
window.addEventListener('academy-account-status', checkVisit);
window.addEventListener('academy-account-changed', checkVisit);
window.addEventListener('academy-progress-updated', event => {
  // A second device or tab can finish unlocking the shelf during this visit.
  if (fullyOpen || event.detail?.scope !== checkedScope || !event.detail?.keys?.includes(comicKey)) return;
  checkedDay = undefined;
  checkVisit();
});
window.addEventListener('pageshow', checkVisit);
window.addEventListener('pagehide', reset);
document.addEventListener('visibilitychange', checkVisit);
checkVisit();
