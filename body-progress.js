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
  let last;
  for (const doc of docs) {
    for (const id of bodyIds) {
      const step = doc?.tours?.[id];
      if (valid(step)) tours[id] = Math.max(tours[id] ?? 0, step);
    }
    const {id,at} = doc?.last || {};
    if (bodyIds.includes(id) && valid(doc.tours?.[id]) && Number.isSafeInteger(at) && at > 0 &&
        (!last || at > last.at || (at === last.at && id < last.id))) last = {id,at};
  }
  return last ? {tours,last} : {tours};
}

function report(raw) {
  const {tours,last} = mergeBody(raw);
  const done = Object.values(tours).filter(n => n === 4).length;
  const next = last && tours[last.id] < 4 ? last.id : bodyIds.find(id => tours[id] < 4);
  return {done,next};
}
export function resumeHref(raw) {
  const {next} = report(raw);
  return next ? '#body/' + next : '#body';
}
export function summary(raw) {
  const {done,next} = report(raw);
  const label = done + ' מתוך ' + bodyCount + ' סיורים הושלמו';
  return {done, resume:!!next, label, journal:done || next ? label : '',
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
      if (doc.last?.id === id) return unchanged;
    } else if (target !== current + 1) return unchanged;
    const next = Math.max(target,current);
    doc.tours[id] = next;
    doc.last = {id,at:Math.min(Number.MAX_SAFE_INTEGER,Math.max(Date.now(),(doc.last?.at || 0) + 1))};
    write(doc);
    return {...view(next), awarded:Number(next === 4 && current !== 4)};
  }
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(bodyKey + ':' + owner,apply) : apply();
}
