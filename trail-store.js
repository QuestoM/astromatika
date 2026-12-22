// Reads and writes today's trail in the small "station" document, next to the
// last game played. Every write keeps the other fields of that document.
import { load, save } from './storage.js';
import { localDay, planTrail, readTrail, stationKey, swapStop, trailProgress } from './daily-trail.js';

const update = change => save(stationKey, {...load(stationKey), ...change});
export function rememberTrack(track) {
  if (load(stationKey).track !== track) update({track});
}
const level = () => load(stationKey).level;

export function todaysTrail(recent, now = Date.now()) {
  const day = localDay(now);
  let trail = readTrail(load(stationKey), day);
  if (!trail) {
    trail = planTrail({day, now, read:load, level:level(), recent});
    update({trail});
  }
  return {day, level:level(), stops:trailProgress(trail, load)};
}
export function swapTodaysStop(id) {
  const trail = readTrail(load(stationKey), localDay());
  if (!trail) return null;
  const next = swapStop({trail, id, read:load, level:level()});
  update({trail:next});
  return next.stops[trail.stops.findIndex(stop => stop.id === id)].id;
}
// A new level changes only suggestions she hasn't started. "A bit of everything" is saved
// as level 0: a document without a level comes from a page that knows nothing about levels,
// and the account keeps the level it already has.
export function chooseLevel(value, recent, now = Date.now()) {
  const doc = {...load(stationKey)}, day = localDay(now), trail = readTrail(doc, day);
  doc.level = value || 0;
  const keep = trail ? trailProgress(trail, load).map((stop, i) => stop.gained || stop.kind === 'continue' ? trail.stops[i] : null) : [];
  doc.trail = planTrail({day, now:Math.max(now, (trail?.at || 0) + 1), read:load, level:value, recent, keep});
  save(stationKey, doc);
}
