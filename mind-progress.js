import { load, save } from './storage.js';

export const mindKey = 'astromatika.mind.v1';
export const mindIds = Object.freeze(['fold','tower','turn','cogs','nets','mosaic','safe','cargo','orbit','rails']);
export const mindLevels = 12;
export const mindTotal = mindIds.length * mindLevels;
const levels = new Set(mindIds.flatMap(id => Array.from({length:mindLevels}, (_,i) => id + '/' + (i+1))));
const empty = () => ({seed:0, at:0, assisted:false, solved:false, proofs:[]});
const slotKey = (id,n) => {
  const key = id + '/' + n;
  if (!Number.isInteger(n) || !levels.has(key)) throw new TypeError('Invalid challenge');
  return key;
};
const valid = slot => slot && Number.isInteger(slot.seed) && slot.seed >= 0 && slot.seed <= 0xffffffff &&
  Number.isSafeInteger(slot.at) && slot.at > 0 && typeof slot.assisted === 'boolean' && typeof slot.solved === 'boolean' &&
  (slot.seed !== 0 || (!slot.solved && !slot.assisted)) && (slot.seed !== 1 || slot.assisted) &&
  Array.isArray(slot.proofs) && slot.proofs.length <= 2 &&
  slot.proofs.every((proof,i) => {
    if (!Array.isArray(proof) || proof.length !== 2) return false;
    const [seed,hash] = proof;
    return Number.isInteger(seed) && seed >= 2 &&
      (seed < slot.seed || (seed === slot.seed && slot.solved && !slot.assisted)) &&
      typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash) &&
      (!i || (slot.proofs[i-1][0] < seed && slot.proofs[i-1][1] !== hash));
  });

// A replay or a reshuffle is still the same problem. Keep only the first
// two distinct challenges that were solved independently, never a score.
function proofsOf(slots) {
  const candidates = slots.flatMap(s => s.proofs).sort(([a,x],[b,y]) => a-b || (x < y ? -1 : x > y ? 1 : 0));
  // A device on an older illustration revision may have a conflicting
  // receipt for the same seed. Never let it invalidate an existing pair.
  for (const [seed, hash] of candidates) {
    const match = candidates.find(([n,h]) => n > seed && h !== hash);
    if (match) return [[seed, hash], [...match]];
  }
  return candidates.length ? [[...candidates[0]]] : [];
}

// A newer seed always represents later work, even if the device clock runs
// behind. On the same puzzle keep help sticky but honor an independent win.
export function mergeMind(...docs) {
  const slots = {};
  for (const key of levels) {
    const entries = docs.map(doc => doc?.slots?.[key]).filter(valid);
    if (!entries.length) continue;
    const seed = Math.max(...entries.map(s => s.seed));
    const current = entries.filter(s => s.seed === seed);
    const solved = current.some(s => s.solved);
    const assisted = current.some(s => s.assisted) && !current.some(s => s.solved && !s.assisted);
    const at = Math.max(...entries.map(s => s.at));
    slots[key] = {seed, at, assisted, solved, proofs:proofsOf(entries)};
  }
  return {slots};
}

function view(slot) {
  const {seed, assisted, solved, proofs} = slot || empty();
  return {seed, hits:proofs.length, assisted, demo:seed === 0, solved};
}

export function levelState(id,n,raw) {
  const key = slotKey(id,n);
  const slot = (raw ?? load(mindKey)).slots?.[key];
  return view(valid(slot) ? slot : null);
}

function report(raw) {
  const {slots} = mergeMind(raw);
  const unfinished = Object.keys(slots).filter(key => slots[key].proofs.length < 2)
    .sort((a,b) => slots[b].at - slots[a].at);
  return {done:Object.keys(slots).length - unfinished.length, last:unfinished[0]};
}
export function resumeHref(raw) {
  const {last} = report(raw);
  return last ? '#mind/' + last : '#mind';
}
export function summary(raw) {
  const {done,last} = report(raw);
  const label = done + ' מתוך ' + mindTotal + ' שלבים הושלמו';
  return {done, resume:!!last, label, journal:done || last ? label : '',
    detail:'שתי חידות שונות שפתרת לבד באותו שלב מזכות בכוכב.'};
}

async function fingerprint(question) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(question));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
}

export async function updateLevel(id, n, action, seed, question, write = doc => save(mindKey, doc)) {
  const key = slotKey(id,n);
  const account = window.AstroAccounts;
  const owner = account?.scope();
  const allowed = () => owner && owner !== 'guest' && window.AstroAccounts === account &&
    account.scope() === owner && account.confirmedProgress?.(mindKey);
  if (!allowed()) return {...view(null), awarded:0};
  if (seed === undefined) seed = levelState(id,n).seed;
  const hash = action === 'correct' ? await fingerprint(question || 'seed-' + seed) : null;
  function apply() {
    if (!allowed()) return {...view(null), awarded:0};
    const doc = mergeMind(load(mindKey));
    const slot = doc.slots[key] || empty();
    const unchanged = () => ({...view(slot), awarded:0});
    if (seed !== slot.seed) return unchanged();
    const before = slot.proofs.length;
    switch (action) {
      case 'enter':
        if (slot.at && Object.values(doc.slots).every(s => s === slot || s.at < slot.at)) return unchanged();
        break;
      case 'demo':
        if (slot.seed) return unchanged();
        slot.seed = 1;
        slot.assisted = true;
        break;
      case 'wrong':
      case 'hint':
        if (slot.solved || slot.assisted || !slot.seed) return unchanged();
        slot.assisted = true;
        break;
      case 'correct':
        if (!slot.seed || slot.solved) return unchanged();
        slot.solved = true;
        if (!slot.assisted && before < 2 && !slot.proofs.some(([,h]) => h === hash))
          slot.proofs.push([slot.seed, hash]);
        break;
      case 'next':
        if (!slot.solved || slot.seed === 0xffffffff) return unchanged();
        slot.seed++;
        slot.assisted = slot.solved = false;
        break;
      default: throw new TypeError('Invalid challenge action');
    }
    slot.at = Math.min(Number.MAX_SAFE_INTEGER, Math.max(Date.now(), ...Object.values(doc.slots).map(s => s.at + 1)));
    doc.slots[key] = slot;
    // The room supplies the academy's save callback so a new stamp also
    // queues its postcard invitation. Background bookmarks use storage.
    write(doc);
    return {...view(slot), awarded:Number(before < 2 && slot.proofs.length === 2)};
  }
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(mindKey + ':' + owner, apply) : apply();
}
