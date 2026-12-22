// "The trail of the day": three short stops, chosen from what the academy has
// already saved. Planning is pure. The map reads the documents and stores the plan.
import { directory, parentOf } from './game-directory.js';
import { timesSummary } from './times-engine.js';
import { tracks } from './catalog.js';

export const stationKey = 'astromatika.station.v1';
export const trailSize = 3;
export const trailLevels = Object.freeze([
  {id:1, sample:'8 + 5'}, {id:2, sample:'6 × 7'}, {id:3, sample:'3x + 2 = 14'},
]);
export const stopReasons = Object.freeze({
  continue:'עצרת כאן באמצע', strengthen:'כדאי לרענן היום', again:'משחק שכבר הכרת', discover:'עוד לא ניסית',
});

const values = map => Object.values(map || {});
const size = items => new Set(Array.isArray(items) ? items : []).size;
const n = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
const sum = (items, value) => items.reduce((total, item) => total + n(value(item)), 0);
// A saved document can come from an older or a newer version of its game, or from another
// device. One the trail cannot read counts as untouched: the home map opens whatever was saved.
const safely = (measure, otherwise) => {
  try {
    const result = measure();
    return typeof otherwise === 'number' ? n(result) : result;
  } catch { return otherwise; }
};
export const localDay = (now = Date.now()) => {
  const date = new Date(now);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};
export function startOfDay(day) {
  const [year, month, date] = day.split('-').map(Number);
  return +new Date(year, month - 1, date);
}

// Each game reports work in its own unit. The number only grows during a day,
// so a stop is finished by playing the game itself and nothing else has to be saved.
const practiced = doc => sum(values(doc.slots), slot => n(slot?.seed) - 1 + Number(slot?.solved === true));
const helped = doc => values(doc.slots).filter(slot => slot?.assisted && slot.seed > 1 && !slot.proofs?.length).length;
const observations = doc => sum(values(doc.scenes), scene => n(scene?.discoveries) + Number(scene?.guidedDone === true));
const pagesRead = language => doc => sum(Object.entries(doc.books || {}), ([id, book]) => id.startsWith(language + '-') ? size(book?.seen) : 0);
const round = (id, levels, extra = () => 0) => ({id, levels, need:1, goal:() => 'סיבוב אחד של חמש שאלות',
  work:doc => n(doc.stats?.[id]?.rounds) + extra(doc),
  shaky:doc => Object.keys(doc.due || {}).some(skill => skill.startsWith(id + '/'))});

const tasks = [
  {id:'times', levels:[1,2,3], need:1, goal:() => 'אימון קצר אחד בלוח הכפל',
    work:(doc, since) => values(doc.sessions).filter(run => run?.closed && run.at >= since).length,
    shaky:(doc, now) => values(timesSummary(doc, now).cells).filter(cell => cell.due && (cell.reinforce || cell.stage > 1)).length > 4,
    played:doc => values(doc.facts).length > 0},
  {id:'math', levels:[1,2,3], need:1, goal:() => 'משימה אחת בכוכב שתבחרי', work:doc => n(doc.missions)},
  {id:'five', levels:[3], need:1, goal:() => 'אימון אחד במעבדה',
    work:(doc, since) => values(doc.slots).filter(slot => slot?.closed && slot.at >= since).length +
      Number(values(doc.practice?.skills).filter(skill => skill?.last?.at >= since).length > 1),
    shaky:(doc, now) => values(doc.practice?.skills).filter(skill => skill?.last && skill.last.next * 86400000 <= now).length > 1,
    played:doc => values(doc.slots).length + values(doc.practice?.skills).length > 0},
  round('quant', [2,3]),
  {id:'mind', levels:[1,2,3], need:2, goal:() => 'שתי חידות', work:practiced, shaky:doc => helped(doc) > 1},
  round('analogies', [2,3]),
  round('context', [2,3]),
  round('logic', [2,3]),
  {id:'market', levels:[1,2], need:2, goal:() => 'שתי הזמנות', work:practiced, shaky:doc => helped(doc) > 1},
  round('class-clock', [1,2]),
  round('class-measure', [1,2], doc => sum(values(doc.units?.topics), topic => values(topic?.proofs).filter(Boolean).length)),
  {id:'rover', levels:[1,2,3], need:2, goal:() => 'שתי משימות חילוץ', work:practiced, shaky:doc => helped(doc) > 1},
  {id:'typing', levels:[1,2,3], need:1, room:16, goal:() => 'תרגול בתחנה אחת', work:doc => size(doc.practiced) + size(doc.passed)},
  {id:'morse', levels:[2,3], need:1, room:25, goal:doc => doc.foundation?.completed ? 'הודעה אחת לרוני' : 'השיעור הראשון עם רוני',
    work:doc => Number(doc.foundation?.completed === true) + size(doc.completed) + size(doc.deliveries),
    played:doc => !!doc.foundation?.history || size(doc.completed) > 0},
  {id:'en', levels:[1,2,3], need:5, room:168, goal:() => 'חמישה עמודים בסיפור שתבחרי', work:pagesRead('en')},
  {id:'it', levels:[2,3], need:5, room:168, goal:() => 'חמישה עמודים בסיפור שתבחרי', work:pagesRead('it')},
  {id:'english-vocabulary', levels:[1,2,3], need:1, goal:() => 'סיבוב מילים אחד', work:doc => n(doc.stats?.rounds),
    shaky:(doc, now) => values(doc.words).filter(word => word?.seen && word.due <= now).length > 2},
  round('english-words', [1,2]),
  round('english-radio', [1,2,3]),
  {id:'physics', levels:[2,3], need:1, goal:() => 'ניסוי אחד', work:observations,
    shaky:doc => values(doc.scenes).some(scene => scene?.attempts > 1 && !scene.mastered)},
  {id:'astronomy', levels:[1,2,3], need:1, goal:() => 'תצפית אחת', work:observations,
    shaky:doc => values(doc.scenes).some(scene => scene?.attempts > 1 && !scene.mastered)},
  {id:'body', levels:[1,2,3], need:1, goal:() => 'סיור אחד בגוף',
    work:doc => values(doc.tours).filter(step => step === 4).length + n(doc.oxygen?.cleared)},
  {id:'knowledge', levels:[1,2,3], need:2, goal:() => 'שתי תגליות', work:doc => size(doc.explored) + size(doc.solved)},
];
const byId = new Map(tasks.map(task => [task.id, task]));
// In the puzzle rooms every unfinished level can be resumed. Only a puzzle she
// left before solving it counts as a mission that was interrupted.
const leveled = ['mind','market','rover'];
export function interrupted(game, read) {
  if (!game?.resumeHref) return false;
  if (!leveled.includes(game.id)) return true;
  const latest = values(read(storageOf(game.id))?.slots).reduce((last, slot) => slot?.at > (last?.at || 0) ? slot : last, null);
  return !!latest && latest.seed > 0 && !latest.solved;
}
const storageOf = id => id === 'en' || id === 'it' ? 'astromatika.dialogue.v1' : tracks[id].storage;
export const trailGames = Object.freeze(tasks.map(task => task.id));

// A first trail should show how different the rooms are from one another.
const firstVisits = {
  0:['mind','body','market','en','rover','astronomy'],
  1:['market','body','en','mind','class-clock','astronomy'],
  2:['mind','body','rover','en','physics','times'],
  3:['five','physics','logic','rover','it','mind'],
};
function hash(text) {
  let value = 2166136261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  value ^= value >>> 15;
  return Math.imul(value, 2246822519) >>> 0;
}
const validLevel = level => trailLevels.some(item => item.id === level) ? level : undefined;
const fits = (task, level) => level ? task.levels.includes(level) : task.levels.includes(1) && task.levels.includes(2);

export function readTrail(doc, day) {
  const trail = doc?.trail;
  if (!trail || trail.day !== day || !Array.isArray(trail.stops) || trail.stops.length !== trailSize ||
      new Set(trail.stops.map(stop => stop?.id)).size !== trailSize ||
      !trail.stops.every(stop => byId.has(stop?.id) && stopReasons[stop.kind] && Number.isSafeInteger(stop.from) && stop.from >= 0)) return null;
  return trail;
}

function survey({day, now, read, level}) {
  const since = startOfDay(day), cache = new Map();
  const load = key => { if (!cache.has(key)) cache.set(key, read(key) || {}); return cache.get(key); };
  const games = new Map(directory(load).flatMap(subject => subject.games.map(game => [game.id, {...game, topic:subject.id}])));
  return tasks.map(task => {
    const doc = load(storageOf(task.id)), game = games.get(task.id), work = safely(() => task.work(doc, since), 0);
    return {id:task.id, topic:game.topic, work, open:safely(() => interrupted(game, load), false),
      played:work > 0 || !!game.resumeHref || safely(() => !!task.played?.(doc), false), shaky:safely(() => !!task.shaky?.(doc, now), false),
      room:!task.room || task.room - work >= task.need, suits:fits(task, level)};
  });
}

function candidates(facts, {day, level, recent}) {
  const order = kind => (a, b) => hash(day + kind + a.id) - hash(day + kind + b.id);
  const fresh = facts.filter(item => item.room);
  const pool = {
    continue:fresh.filter(item => item.open).sort((a, b) => Number(b.id === recent) - Number(a.id === recent) || order('open')(a, b)),
    strengthen:fresh.filter(item => item.shaky && !item.open).sort(order('due')),
    discover:fresh.filter(item => !item.played && item.suits).sort(order('new')),
    again:fresh.filter(item => item.played && !item.open).sort((a, b) => Number(b.suits) - Number(a.suits) || order('again')(a, b)),
  };
  if (facts.every(item => !item.played)) {
    const list = firstVisits[level || 0];
    const place = item => list.includes(item.id) ? list.indexOf(item.id) : list.length;
    pool.discover.sort((a, b) => place(a) - place(b) || order('new')(a, b));
  }
  return pool;
}

// Keep the stops that already have a story today. Fill the others so that one
// continues, one refreshes and one is new, each from a different subject.
export function planTrail({day, now = Date.now(), read, level, recent, keep = []}) {
  level = validLevel(level);
  const facts = survey({day, now, read, level}), pool = candidates(facts, {day, level, recent});
  const taken = new Set(keep.filter(Boolean).map(stop => stop.id));
  const topics = new Set([...taken].map(id => parentOf(id).id));
  const choose = kinds => {
    for (const distinct of [true, false]) for (const kind of kinds) {
      const item = pool[kind].find(entry => !taken.has(entry.id) && (!distinct || !topics.has(entry.topic)));
      if (!item) continue;
      taken.add(item.id);
      topics.add(item.topic);
      return {id:item.id, kind, from:item.work};
    }
    // Everything has been finished: a familiar room is always a fair stop.
    const item = facts.find(entry => !taken.has(entry.id));
    taken.add(item.id);
    return {id:item.id, kind:'again', from:item.work};
  };
  const wishes = [
    ['continue','strengthen','discover','again'],
    ['strengthen','discover','again','continue'],
    ['discover','again','strengthen','continue'],
  ];
  const stops = wishes.map((kinds, index) => keep[index] || choose(kinds));
  return {day, at:now, stops};
}

// Every press moves on through all the games, so nothing is offered twice in a row.
export function swapStop({trail, id, now = Date.now(), read, level}) {
  level = validLevel(level);
  const index = trail.stops.findIndex(stop => stop.id === id);
  if (index < 0) return trail;
  const facts = survey({day:trail.day, now, read, level});
  const others = new Set(trail.stops.filter(stop => stop.id !== id).map(stop => stop.id));
  const topics = new Set([...others].map(key => parentOf(key).id));
  const ring = facts.filter(item => item.id === id || (item.room && (item.suits || item.open) && !others.has(item.id) && !topics.has(item.topic)))
    .sort((a, b) => hash(trail.day + 'ring' + a.id) - hash(trail.day + 'ring' + b.id));
  const next = ring[(ring.findIndex(item => item.id === id) + 1) % ring.length];
  const kind = next.open ? 'continue' : next.shaky ? 'strengthen' : next.played ? 'again' : 'discover';
  const stops = trail.stops.map((stop, i) => i === index ? {id:next.id, kind, from:next.work} : stop);
  return {day:trail.day, at:Math.max(now, trail.at + 1), stops};
}

export function trailProgress(trail, read) {
  const since = startOfDay(trail.day);
  return trail.stops.map(stop => {
    const task = byId.get(stop.id), doc = read(storageOf(stop.id)) || {};
    // A stop she finished today carries a mark, and stays finished whatever its game saves next.
    const gained = stop.done === true ? task.need : Math.max(0, safely(() => task.work(doc, since), 0) - stop.from);
    return {...stop, need:task.need, gained:Math.min(gained, task.need), done:gained >= task.need, goal:safely(() => task.goal(doc), task.goal({}))};
  });
}
