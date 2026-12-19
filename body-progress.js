import { boardFor, circuitCount, validTrail } from './body-oxygen.js';
import { load, save } from './storage.js';

export const bodyKey = 'astromatika.body.v1';
export const bodyIds = Object.freeze([
  'itch','sweat','sleep','memory','volume','balance','sugar','brush',
  'pupil','blink','smell','sneeze','breath','hiccup','pulse','blood',
  'digestion','hunger','elbow','effort','joint','reflex','touch','cut',
  'dry','flake','cream','sun','wax','pressure','runny','stuffy','pins',
  'chill','goose','wrinkle','voice','tears','focus','loose','growl','freeze',
]);
export const bodyCount = bodyIds.length;

// Store only the furthest step. 3 opens the check, 4 records completion.
const valid = n => Number.isInteger(n) && n >= 0 && n <= 4;
const view = n => ({step:Math.min(n,3), solved:n === 4});
export function stateFor(id, raw = load(bodyKey)) {
  if (!bodyIds.includes(id)) throw new TypeError('Unknown tour');
  const n = raw?.tours?.[id];
  return view(valid(n) ? n : 0);
}

export function mergeBody(...docs) {
  const tours = {};
  let last,oxygen;
  for (const doc of docs) {
    for (const id of bodyIds) {
      const step = doc?.tours?.[id];
      if (valid(step)) tours[id] = Math.max(tours[id] ?? 0, step);
    }
    const o=doc?.oxygen;
    if(validOxygen(o)&&newerRun(o,oxygen)) {
      oxygen={cleared:o.cleared,variant:o.variant,trail:[...o.trail],help:o.help,at:o.at};
    }
    const {id,at} = doc?.last || {};
    if (bodyIds.includes(id) && valid(doc.tours?.[id]) && Number.isSafeInteger(at) && at > 0 &&
        (!last || at > last.at || (at === last.at && id < last.id))) last = {id,at};
  }
  return {tours,...last&&{last},...oxygen&&{oxygen}};
}

function newerRun(candidate,best){
  if(!best||candidate.cleared!==best.cleared)return !best||candidate.cleared>best.cleared;
  if(candidate.at!==best.at)return candidate.at>best.at;
  // Resolve equal clocks deterministically, whichever device merges first.
  const key=o=>[o.variant,+o.help,...o.trail].join(',');
  return key(candidate)>key(best);
}

function validOxygen(o) {
  return !!o&&Number.isSafeInteger(o.at)&&o.at>0&&Number.isInteger(o.cleared)&&o.cleared>=0&&o.cleared<=circuitCount&&
    Number.isInteger(o.variant)&&o.variant>=0&&o.variant<4&&typeof o.help==='boolean'&&Array.isArray(o.trail)&&
    (!o.trail.length||(o.cleared<circuitCount&&validTrail(boardFor(o.cleared,o.variant),o.trail)));
}

// A draft belongs only to the next uncompleted route. Replaying any earlier
// board leaves the draft and its independent credit untouched.
export function storeOxygen(run,write=doc=>save(bodyKey,doc)) {
  const account=window.AstroAccounts, owner=account?.scope();
  if(!owner||owner==='guest'||!account.confirmedProgress?.(bodyKey))return;
  const doc=mergeBody(load(bodyKey));
  const best=doc.oxygen?.cleared||0;
  if(run.cleared<best||run.cleared>best+1)return;
  const at=Math.min(Number.MAX_SAFE_INTEGER,Math.max(Date.now(),(doc.last?.at||0)+1,(doc.oxygen?.at||0)+1));
  const value={...run,trail:[...run.trail],at};
  if(!validOxygen(value))throw new TypeError('Invalid oxygen route');
  doc.oxygen=value;
  write(doc);
}

function report(raw) {
  const {tours,last,oxygen} = mergeBody(raw);
  const done = Object.values(tours).filter(n => n === 4).length;
  const next = last && tours[last.id] < 4 ? last.id : bodyIds.find(id => tours[id] < 4);
  const route=oxygen && oxygen.cleared<circuitCount && (oxygen.at>(last?.at||0)||!next);
  return {done,next,route,cleared:oxygen?.cleared};
}
export function resumeHref(raw) {
  const {next,route} = report(raw);
  if(route)return '#body/oxygen';
  return next ? '#body/' + next : '#body';
}
export function summary(raw) {
  const {done,next,route,cleared} = report(raw);
  const label = done + ' מתוך ' + bodyCount + ' סיורים הושלמו' + (cleared!==undefined?' · '+cleared+' מתוך '+circuitCount+' משלוחים':'');
  return {done, resume:!!(route||next), label, journal:done || next || route ? label : '',
    detail:'בכל סיור אפשר לגלות איך הגוף פועל ולזכות בכוכב גם אחרי ניסיון נוסף.'};
}

const steps = ['enter','step1','step2','check','correct'];
export async function advance(id,action,write = doc => save(bodyKey,doc)) {
  const target = steps.indexOf(action);
  if (!bodyIds.includes(id) || (target < 0 && action !== 'retry')) throw new TypeError('Unknown tour action');
  const account = window.AstroAccounts;
  const owner = account?.scope();
  const blocked = () => !owner || owner === 'guest' || window.AstroAccounts !== account ||
    account.scope() !== owner || !account.confirmedProgress?.(bodyKey);
  const inactive = () => ({...view(0), awarded:0});
  if (blocked()) return inactive();
  function apply() {
    if (blocked()) return inactive();
    const doc = mergeBody(load(bodyKey));
    const current = doc.tours[id] ?? 0;
    const unchanged = {...view(current), awarded:0};
    // Review is local to the reader. A saved step can only advance one at a time.
    if (action === 'enter') {
      if (doc.last?.id === id && (doc.oxygen?.at||0)<doc.last.at) return unchanged;
    } else if (target !== current + 1) return unchanged;
    const next = Math.max(target,current);
    doc.tours[id] = next;
    doc.last = {id,at:Math.min(Number.MAX_SAFE_INTEGER,Math.max(Date.now(),(doc.last?.at || 0)+1,(doc.oxygen?.at||0)+1))};
    write(doc);
    return {...view(next), awarded:Number(next === 4 && current !== 4)};
  }
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(bodyKey + ':' + owner,apply) : apply();
}
