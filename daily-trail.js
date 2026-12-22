// "The trail of the day": three short stops, chosen from what the academy has
// already saved. Planning is pure. The map reads the documents and stores the plan.
import { directory, parentOf } from './game-directory.js';
import { timesSummary } from './times-engine.js';
import { library } from './dialogue-catalog.js';
import { bodyCount, resumeHref as bodyResume } from './body-progress.js';
import { circuitCount } from './body-oxygen.js';
import { fiveSummary } from './five-progress.js';
import { lessonInProgress } from './science-engine.js';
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
const list = items => Array.isArray(items) ? items : [];
const size = items => new Set(list(items)).size;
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

// Each game reports work in its own unit. In most games that is a count which only grows,
// and a stop starts from the count at the moment it was planned (`work`). A game that
// replaces its records when she plays again is measured by the time written on them: the
// stop starts at the latest time the game had saved (`start`), and counts what was finished
// after it (`since`). Where only new work is saved, the goal says so, `left` tells how much of
// it remains, and `href` leads to it when the game's own way back leads somewhere else.
// A game keeps a way back to many things. `open` says when that is work she left unfinished
// and can finish towards the stop.
const practiced = doc => sum(values(doc.slots), slot => n(slot?.seed) - 1 + Number(slot?.solved === true));
// In the market and with the rover, "next" jumps over the puzzle that gave the only star proof
// of a stage, so the seed can grow by two when she solved one. The lists say after how many
// puzzles a stage returns to the same one (rover-model.js, market-model.js, pizza-orders.js).
const rotations = {
  rover:[3,6,6,4,4,6,4,3,4,4,4,6,5,7,6,6,5,5,6,6,6,6,5,6],
  market:[119,167,83,71,17,61,16,16,16,71,71,77,4,4,6,5,5,7,4,6,5,5,5,6],
};
function jumped(slot, length) {
  const first = slot?.proofs?.[0]?.[0], second = slot.proofs?.[1]?.[0];
  return first && length ? Math.max(0, Math.floor((Math.min(slot.seed, second ?? slot.seed) - 1 - first) / length)) : 0;
}
const solvedIn = game => doc => sum(Object.entries(doc.slots || {}), ([stage, slot]) =>
  n(slot?.seed) - 1 + Number(slot?.solved === true) - jumped(slot, rotations[game][stage - 1]));
// One discovery is a card she opened or solved, a journey in the time machine or a case.
// Reading a card and answering its question is one. The feelings room is hers alone.
const discoveries = doc => new Set([...list(doc.explored), ...list(doc.solved),
  ...Object.keys(doc.proofs || {}).filter(id => list(doc.proofs[id]).some(kind => kind === 'timeline' || kind === 'case')),
].filter(id => typeof id === 'string' && !id.startsWith('feel-'))).size;
const helped = doc => values(doc.slots).filter(slot => slot?.assisted && slot.seed > 1 && !slot.proofs?.length).length;
const observations = doc => sum(values(doc.scenes), scene => n(scene?.discoveries) + Number(scene?.guidedDone === true));
const pagesRead = language => doc => sum(Object.entries(doc.books || {}), ([id, book]) => id.startsWith(language + '-') ? size(book?.seen) : 0);
// The reader saves a page once. The stop leads to the story she opened last that still has pages
// she has not seen: at her bookmark when the next page is new, otherwise at the first new page.
const openStory = (language, doc) => library.map(book => ({...doc.books?.[language + '-' + book.id], id:book.id, pages:book.pages}))
  .filter(book => size(book.seen) && size(book.seen) < book.pages).sort((a, b) => n(b.at) - n(a.at))[0];
function storyHref(language, doc) {
  const open = openStory(language, doc);
  if (!open) return pagesRead(language)(doc) ? '#dialogue/' + language : '';
  let fresh = 1;
  while (open.seen.includes(fresh)) fresh++;
  return '#dialogue/' + language + '/' + open.id + '/' + (open.page === fresh - 1 ? open.page : fresh);
}
const story = (language, levels) => ({id:language, levels, need:5, work:pagesRead(language),
  left:doc => library.reduce((total, book) => total + book.pages, 0) - pagesRead(language)(doc),
  goal:doc => pagesRead(language)(doc) ? 'חמישה עמודים חדשים בסיפור שתבחרי' : 'חמישה עמודים בסיפור שתבחרי',
  href:doc => storyHref(language, doc), open:doc => !!openStory(language, doc)});
// A station of the typing course is saved once, when she first practises it or passes it.
const stations = doc => new Set([...list(doc.practiced), ...list(doc.passed)]).size;
// The market saves orders only in a stage that has no star yet, and a star takes two orders.
const stages = Array.from({length:24}, (_, index) => index + 1);
const proofs = (doc, stage) => Math.min(2, size(doc.slots?.[stage]?.proofs));
function marketHref(doc) {
  const open = stages.filter(stage => proofs(doc, stage) < 2);
  const [last] = open.filter(stage => doc.slots?.[stage]).sort((a, b) => n(doc.slots[b].at) - n(doc.slots[a].at));
  return values(doc.slots).length && open.length ? '#market/' + (last || open[0]) : '';
}
// A tour of the body is saved once, and so is each delivery of the oxygen game.
const bodyWork = doc => values(doc.tours).filter(step => step === 4).length + n(doc.oxygen?.cleared);
const delivering = doc => bodyResume(doc) === '#body/oxygen' || values(doc.tours).filter(step => step === 4).length >= bodyCount;
// The body journey leads back to the tour she opened last, or to the next delivery. It is left
// halfway when that tour is past its first screen, or when she began to draw the route.
const halfway = doc => bodyResume(doc) === '#body/oxygen' ? size(doc.oxygen?.trail) > 1 : [1, 2, 3].includes(doc.tours?.[bodyResume(doc).split('/')[1]]);
// A science station keeps the last place for good. What can be left unfinished there is the tour
// with the host or a comparison. Only a comparison counts, so the stop leads to it, never to
// free play or to the target game.
const stationOf = (id, doc) => doc.scenes?.[tracks[id].resumeHref(doc).split('/')[1]];
const science = (id, levels, goal) => ({id, levels, need:1, goal:() => goal, work:observations,
  open:doc => { const station = stationOf(id, doc); return lessonInProgress(station?.lesson) || (!!station?.run && !station.run.scored); },
  href:doc => stationOf(id, doc) ? '#' + id + '/' + doc.last + '/mission/next' : '',
  shaky:doc => values(doc.scenes).some(scene => scene?.attempts > 1 && !scene.mastered)});
// The house of curiosity always keeps a bookmark. She left something halfway when the card is
// open, or when she began to order a journey or to examine a case.
function exploring(doc) {
  const place = doc.checkpoint?.value;
  return !!place && !['intro', 'correct', 'learn', 'finish'].includes(place.stage) &&
    (place.stage === 'interpret' || size(place.picks) > 0 || place.misses > 0 || list(doc.explored).includes(place.id));
}
// Morse is made of short exercises, and the stop counts them one by one. An accepted answer in
// the first lesson is one. Learning the basics again starts a new history: it counts while it
// is open, on top of the finished lesson.
const basics = 1000;
const answers = lesson => sum(values(lesson?.history), phase => sum(['coached','timed','symbols','soundAndLight','light'], kind => n(phase?.evidence?.[kind])));
const lessonSteps = lesson => lesson?.completed === true ? basics + (lesson.finished === false ? answers(lesson) : 0) : Math.min(basics - 1, answers(lesson));
// In a station every step with one letter is kept for good. A round ends with seven steps of
// words: five are kept as the finished station and two as the message that arrived. While the
// round is open they are read from its plan, and only those that will be kept.
function wordSteps(doc) {
  const run = doc.run;
  if (run?.planVersion !== 2 || !Array.isArray(run.queue) || ![0, 1, 2, 3, 4, 5].includes(run.course)) return 0;
  const waiting = run.queue.filter(step => !step?.remedial && step?.target?.length > 1);
  const message = waiting.filter(step => Number.isInteger(step.scene));
  const first = !run.shortExchange && !list(doc.completed).includes(run.course);
  const fresh = message.length > 0 && !list(doc.deliveries).includes(run.course + '-' + message.at(-1).scene);
  return (first ? Math.max(0, 5 - (waiting.length - message.length)) : 0) + (fresh ? 2 - message.length : 0);
}
const morseSteps = doc => lessonSteps(doc.foundation) + wordSteps(doc) + 5 * size(doc.completed) + 2 * size(doc.deliveries) + 8 * Number(doc.certified === true) +
  sum(values(doc.evidence), letter => n(letter?.models) + n(letter?.copies) + n(letter?.mixed) + n(letter?.choices) + n(letter?.receive?.clean) + n(letter?.send?.clean));
// A draft of free play never closes, so it is not a round she can finish.
const fiveRound = doc => { const last = fiveSummary(doc).last; return !!last && !last.endsWith('/free'); };
const round = (id, levels, extra = () => 0) => ({id, levels, need:1, goal:() => 'סיבוב אחד של חמש שאלות',
  work:doc => n(doc.stats?.[id]?.rounds) + extra(doc),
  shaky:doc => Object.keys(doc.due || {}).some(skill => skill.startsWith(id + '/'))});

// The training ground of the algebra road. Every card gets a time when it is shown and when
// it is answered. A round has four cards. It counts when the round on the table was finished
// after the stop was planned, or when four cards were answered since then.
const cardTimes = doc => values(doc.practice?.skills).flatMap(skill => [n(skill?.last?.at), ...values(skill?.seen).map(n)]);
function trainingRounds(doc, from) {
  const run = doc.practice?.run, recent = cardTimes(doc).filter(at => at > from).length;
  if (!recent) return 0;
  const whole = run?.closed === true || (Array.isArray(run?.results) && run.results.length === run.items?.length);
  const shown = values(doc.practice?.skills).reduce((count, skill) => count + values(skill?.seen).filter(at => at > from).length, 0);
  const waiting = Number(!!run && !whole && run.results?.length === run.index);
  return Number(whole || shown - waiting >= 4);
}

// Two devices of one girl rarely agree on the minute.
const ahead = 120000;

const tasks = [
  // The lab keeps only its twelve newest rounds, so their number stops growing. A time that a
  // wrong clock set far ahead is neither where a stop starts nor work of today.
  {id:'times', levels:[1,2,3], need:1, goal:() => 'אימון קצר אחד בלוח הכפל',
    start:(doc, now) => Math.max(0, ...values(doc.sessions).map(run => n(run?.at)).filter(at => at <= now + ahead)),
    since:(doc, from, now) => values(doc.sessions).filter(run => run?.closed === true && run.at > from && run.at <= now + ahead).length,
    shaky:(doc, now) => values(timesSummary(doc, now).cells).filter(cell => cell.due && (cell.reinforce || cell.stage > 1)).length > 4,
    played:doc => values(doc.facts).length > 0},
  {id:'math', levels:[1,2,3], need:1, goal:() => 'משימה אחת בכוכב שתבחרי', work:doc => n(doc.missions)},
  // One training is a level of three tasks, a story from life, or a round of four cards in
  // the training ground. The road keeps one record per level, and playing again replaces it.
  {id:'five', levels:[3], need:1, goal:() => 'אימון אחד במעבדה',
    start:doc => Math.max(0, ...values(doc.slots).map(slot => n(slot?.at)), ...cardTimes(doc)),
    since:(doc, from) => values(doc.slots).filter(slot => slot?.closed === true && slot.at > from).length + trainingRounds(doc, from),
    open:fiveRound, href:doc => fiveRound(doc) ? '#five/resume' : '#five',
    shaky:(doc, now) => values(doc.practice?.skills).filter(skill => skill?.last && skill.last.next * 86400000 <= now).length > 1,
    played:doc => values(doc.slots).length + values(doc.practice?.skills).length > 0},
  round('quant', [2,3]),
  {id:'mind', levels:[1,2,3], need:2, goal:() => 'שתי חידות', work:practiced, shaky:doc => helped(doc) > 1},
  round('analogies', [2,3]),
  round('context', [2,3]),
  round('logic', [2,3]),
  {id:'market', levels:[1,2], need:2, goal:doc => values(doc.slots).length ? 'שתי הזמנות בדרך לכוכב' : 'שתי הזמנות',
    work:solvedIn('market'), left:doc => sum(stages, stage => 2 - proofs(doc, stage)), href:marketHref, shaky:doc => helped(doc) > 1},
  // Moving the hands of the clock is saved as a bookmark too. Only a round of questions counts.
  {...round('class-clock', [1,2]), open:doc => !!doc.runs?.['class-clock'], href:() => '#class-clock'},
  round('class-measure', [1,2], doc => sum(values(doc.units?.topics), topic => values(topic?.proofs).filter(Boolean).length)),
  {id:'rover', levels:[1,2,3], need:2, goal:() => 'שתי משימות חילוץ', work:solvedIn('rover'), shaky:doc => helped(doc) > 1},
  {id:'typing', levels:[1,2,3], need:1, left:doc => tracks.typing.total - stations(doc),
    goal:doc => stations(doc) ? 'תרגול בתחנה חדשה' : 'תרגול בתחנה אחת', work:doc => size(doc.practiced) + size(doc.passed),
    open:doc => Number.isInteger(doc.run?.stage) && ![...list(doc.practiced), ...list(doc.passed)].includes(doc.run.stage)},
  {id:'morse', levels:[2,3], need:8, goal:() => 'שמונה תרגילים קצרים עם רוני', work:morseSteps,
    played:doc => !!doc.foundation?.history || size(doc.completed) > 0},
  story('en', [1,2,3]),
  story('it', [2,3]),
  {id:'english-vocabulary', levels:[1,2,3], need:1, goal:() => 'סיבוב מילים אחד', work:doc => n(doc.stats?.rounds),
    shaky:(doc, now) => values(doc.words).filter(word => word?.seen && word.due <= now).length > 2},
  round('english-words', [1,2]),
  round('english-radio', [1,2,3]),
  science('physics', [2,3], 'ניסוי אחד'),
  science('astronomy', [1,2,3], 'תצפית אחת'),
  {id:'body', levels:[1,2,3], need:1, work:bodyWork, left:doc => bodyCount + circuitCount - bodyWork(doc),
    goal:doc => delivering(doc) ? 'משלוח אחד בשליחות החמצן' : bodyWork(doc) ? 'סיור חדש אחד בגוף' : 'סיור אחד בגוף',
    href:doc => delivering(doc) ? '#body/oxygen' : '', open:halfway},
  {id:'knowledge', levels:[1,2,3], need:2, goal:() => 'שתי תגליות', work:discoveries, open:exploring},
];
const byId = new Map(tasks.map(task => [task.id, task]));
// A way back is not yet work she left unfinished. In the puzzle rooms every unfinished level
// can be resumed, and only a puzzle she left before solving it counts as interrupted.
const leveled = ['mind','market','rover'];
export function interrupted(game, read) {
  if (!game?.resumeHref) return false;
  const task = byId.get(game.id);
  if (task?.open) return safely(() => !!task.open(read(storageOf(game.id)) || {}), false);
  if (!leveled.includes(game.id)) return true;
  const latest = values(read(storageOf(game.id))?.slots).reduce((last, slot) => slot?.at > (last?.at || 0) ? slot : last, null);
  return !!latest && latest.seed > 0 && !latest.solved;
}
const storageOf = id => id === 'en' || id === 'it' ? 'astromatika.dialogue.v1' : tracks[id].storage;
export const trailGames = Object.freeze(tasks.map(task => task.id));
// What a stop starts from, and how much was done since. Nothing from before today counts.
const origin = (task, doc, now) => task.since ? task.start(doc, now) : task.work(doc);
const gain = (task, doc, stop, day, now) => task.since ? task.since(doc, Math.max(stop.from, startOfDay(day)), now) : task.work(doc) - stop.from;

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

function survey({now, read, level}) {
  const cache = new Map();
  const load = key => { if (!cache.has(key)) cache.set(key, read(key) || {}); return cache.get(key); };
  const games = new Map(directory(load).flatMap(subject => subject.games.map(game => [game.id, {...game, topic:subject.id}])));
  return tasks.map(task => {
    const doc = load(storageOf(task.id)), game = games.get(task.id), from = safely(() => origin(task, doc, now), 0);
    const work = task.since ? 0 : from;
    return {id:task.id, topic:game.topic, from, open:safely(() => interrupted(game, load), false),
      played:work > 0 || !!game.resumeHref || safely(() => !!task.played?.(doc), false), shaky:safely(() => !!task.shaky?.(doc, now), false),
      room:!task.left || safely(() => task.left(doc) >= task.need, true), suits:fits(task, level)};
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
// The map promises a new trail every day, so the games of her last trail (`previous`) step
// aside while others fit. Work she left halfway there may still wait for her.
export function planTrail({day, now = Date.now(), read, level, recent, keep = [], previous = []}) {
  level = validLevel(level);
  const facts = survey({day, now, read, level}), pool = candidates(facts, {day, level, recent});
  const waiting = new Set(facts.filter(item => item.open).map(item => item.id));
  const aside = new Set(previous.filter(stop => stop.done || !waiting.has(stop.id)).map(stop => stop.id));
  const taken = new Set(keep.filter(Boolean).map(stop => stop.id));
  const topics = new Set([...taken].map(id => parentOf(id).id));
  const choose = kinds => {
    for (const repeat of [false, true]) for (const distinct of [true, false]) for (const kind of kinds) {
      const item = pool[kind].find(entry => !taken.has(entry.id) && (repeat || !aside.has(entry.id)) && (!distinct || !topics.has(entry.topic)));
      if (!item) continue;
      taken.add(item.id);
      topics.add(item.topic);
      return {id:item.id, kind, from:item.from};
    }
    // Everything has been finished: a familiar room is always a fair stop.
    const item = facts.find(entry => !taken.has(entry.id));
    taken.add(item.id);
    return {id:item.id, kind:'again', from:item.from};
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
  const stops = trail.stops.map((stop, i) => i === index ? {id:next.id, kind, from:next.from} : stop);
  return {day:trail.day, at:Math.max(now, trail.at + 1), stops};
}

export function trailProgress(trail, read, now = Date.now()) {
  return trail.stops.map(stop => {
    const task = byId.get(stop.id), doc = read(storageOf(stop.id)) || {};
    // A stop she finished today carries a mark, and stays finished whatever its game saves next.
    const gained = stop.done === true ? task.need : Math.max(0, safely(() => gain(task, doc, stop, trail.day, now), 0));
    return {...stop, need:task.need, gained:Math.min(gained, task.need), done:gained >= task.need, goal:safely(() => task.goal(doc), task.goal({})),
      href:safely(() => task.href?.(doc) || '', '')};
  });
}
