// Reads and writes today's trail in the small "station" document, next to the
// last game played. Every write keeps the other fields of that document.
import { load, save } from './storage.js';
import { localDay, planTrail, readTrail, stationKey, swapStop, trailProgress } from './daily-trail.js';

const update = change => save(stationKey, {...load(stationKey), ...change});
export function rememberTrack(track) {
  if (load(stationKey).track !== track) update({track});
}
const account = () => window.AstroAccounts;
const scope = () => account()?.scope?.() || 'guest';

// The trail this page shows today. While `loose` is set it is a suggestion that has not been
// saved: the page was away for a while, and the account may already hold today's trail or
// work from another device.
let own = null;
const mine = (day, who = scope()) => own?.who === who && own.day === day ? own : null;
const answeredSince = time => account()?.status?.().at >= time;
// A page that the account answered a moment ago knows everything it needs.
function away() {
  const status = account()?.status?.();
  return !!status?.user && !!status.cloud && !(Date.now() - status.at < 120000);
}
const sameStops = (a, b) => JSON.stringify(a?.stops) === JSON.stringify(b?.stops);
const tell = () => window.dispatchEvent(new Event('academy-trail-updated'));
// The trail of an earlier day stays in the document until a new one replaces it.
const lastStops = doc => readTrail(doc, doc.trail?.day)?.stops;

// A map that wakes on a new day asks the account before it saves a plan. Until the answer
// arrives she sees a suggestion made from this device's copies. The answer brings either
// the trail she already has today or the work that the new trail should start from.
function ask(waiting) {
  const answered = () => {
    if (own !== waiting || !waiting.loose || scope() !== waiting.who || !answeredSince(waiting.since)) return;
    const before = waiting.trail;
    settle(waiting.day, waiting.now + Date.now() - waiting.since, waiting.recent);
    if (!sameStops(before, own.trail)) tell();
  };
  Promise.resolve().then(() => account().sync()).then(answered, () => {});
}
function settle(day, now, recent) {
  const doc = load(stationKey);
  let trail = readTrail(doc, day);
  if (!trail) {
    trail = planTrail({day, now, read:load, level:doc.level, recent, previous:lastStops(doc)});
    update({trail});
  }
  own = {who:scope(), day, trail};
  return trail;
}
function current(day, now, recent) {
  const doc = load(stationKey), saved = readTrail(doc, day), held = mine(day);
  if (saved) {
    own = {who:scope(), day, trail:saved};
    return saved;
  }
  // The account holds a trail of another day, written by a device whose clock shows another
  // date. Answering it with a new plan would make the two devices rewrite each other with
  // every poll. This page keeps showing its own trail and saves again only when she does something.
  if (held && !held.loose) return held.trail;
  if (held && !answeredSince(held.since)) return held.trail;
  if (held || !away()) return settle(day, now, recent);
  const trail = planTrail({day, now, read:load, level:doc.level, recent, previous:lastStops(doc)});
  own = {who:scope(), day, trail, loose:true, since:Date.now(), now, recent};
  ask(own);
  return trail;
}
// What she sees right now: the saved trail, or the one this page still holds.
const shown = day => readTrail(load(stationKey), day) || mine(day)?.trail || null;
const keep = trail => {
  own = {who:scope(), day:trail.day, trail};
  update({trail});
};

// Her first work in a stop makes the trail hers: no later suggestion replaces it. A stop she
// finished is marked, so that it stays finished on every device whatever she plays next.
function progress(trail, now) {
  const stops = trailProgress(trail, load, now);
  if (stops.some((stop, i) => stop.done && !trail.stops[i].done) || (!trail.kept && stops.some(stop => stop.gained)))
    keep({...trail, kept:true, stops:trail.stops.map((stop, i) => stops[i].done ? {...stop, done:true} : stop)});
  return stops;
}
export function todaysTrail(recent, now = Date.now()) {
  const day = localDay(now);
  return {day, level:load(stationKey).level, stops:progress(current(day, now, recent), now)};
}
// A game can replace the record of a finished round as soon as she plays again, long before
// she returns to the map. The account reports every change of its state, which follows each
// save of a game, and the mark is written then. This never plans a trail.
export function markTodaysStops(now = Date.now()) {
  const day = localDay(now), held = mine(day);
  // A suggestion that the account has just answered is planned again from what arrived.
  if (held?.loose && answeredSince(held.since)) return;
  const trail = shown(day);
  if (trail?.stops.some(stop => !stop.done)) progress(trail, now);
}
globalThis.window?.addEventListener?.('academy-account-status', () => markTodaysStops());
// She is about to play a stop. The trail she chose from is the one that counts from now on.
export function keepTodaysTrail() {
  if (own?.loose && own.who === scope()) keep(own.trail);
}
export function swapTodaysStop(id, now = Date.now()) {
  const day = localDay(now), trail = shown(day);
  if (!trail) return null;
  const next = swapStop({trail, id, now, read:load, level:load(stationKey).level});
  if (next === trail) return null;
  keep({...next, kept:true});
  return next.stops[trail.stops.findIndex(stop => stop.id === id)].id;
}
// A new level changes only suggestions she hasn't started. "A bit of everything" is saved
// as level 0: a document without a level comes from a page that knows nothing about levels,
// and the account keeps the level it already has.
export function chooseLevel(value, recent, now = Date.now()) {
  const day = localDay(now), trail = shown(day);
  const started = trail ? trailProgress(trail, load, now).map((stop, i) => stop.gained || stop.kind === 'continue' ? trail.stops[i] : null) : [];
  const next = planTrail({day, now:Math.max(now, (trail?.at || 0) + 1), read:load, level:value, recent, keep:started});
  own = {who:scope(), day, trail:{...next, kept:true}};
  save(stationKey, {...load(stationKey), level:value || 0, trail:own.trail});
}
