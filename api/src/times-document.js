// Only learning outcomes and neutral checkpoints belong in the account document.
// A submitted number, partial text or calibration sample is never uploaded.
const fields = (s, names) => s && typeof s === 'object' && !Array.isArray(s) &&
  Object.keys(s).every(k => names.includes(k));
const time = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
const run = s => /^\d{16}-[\da-z-]{8,64}$/i.test(s) && Number.isSafeInteger(Number(s.slice(0,16)) + 1);
const prompt = s => typeof s === 'string' && /^[\da-z_-]{1,72}$/i.test(s);
const fact = s => typeof s === 'string' && /^(?:[1-9]|10)x(?:[1-9]|10)$/.test(s);
const list = (arr, limit, check) => Array.isArray(arr) && arr.length <= limit && arr.every(check);
const rowMode = s => s.mode === 'daily' ? s.row === 0 :
  s.mode === 'row' && Number.isInteger(s.row) && s.row >= 1 && s.row <= 10;
const bool = s => typeof s === 'boolean';
const count = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
function entries(s, count, check) {
  return s && typeof s === 'object' && !Array.isArray(s) && Object.keys(s).length <= count &&
    Object.entries(s).every(([k,v]) => check(k,v));
}
function evidence(r) {
  return fields(r,['known','stamps','cert','recent','setback']) && bool(r.known) &&
    list(r.stamps,16,time) && list(r.cert,3,time) && (r.setback === 0 || time(r.setback)) &&
    list(r.recent,8, a => Array.isArray(a) && a.length === 3 && time(a[0]) && prompt(a[1]) && count(a[2],5));
}
const answer = a => fields(a,['id','correct','fast','assisted']) && fact(a.id) && bool(a.correct) && bool(a.fast) && bool(a.assisted);
function checkpoint(s) {
  return fields(s,['mode','row','current','promptId','phase','answers','helped','startedAt']) && rowMode(s) &&
    fact(s.current) && prompt(s.promptId) && ['question','feedback'].includes(s.phase) &&
    bool(s.helped) && time(s.startedAt) && list(s.answers,6,answer);
}
function session(s) {
  if (!s || !time(s.at)) return false;
  if (s.closed === true) {
    const r = s.result;
    return fields(s,['at','closed','result']) && fields(r,['mode','row','correct','fast','total','at','answers']) &&
      rowMode(r) && time(r.at) && r.total === 6 && count(r.correct,6) && count(r.fast,r.correct) &&
      (r.answers === undefined || (list(r.answers,6,answer) && r.answers.length === r.total &&
        r.answers.filter(a=>a.correct).length === r.correct && r.answers.filter(a=>a.fast).length === r.fast));
  }
  return fields(s,['at','draft']) && checkpoint(s.draft);
}
export function validTimesDocument(d) {
  if (!fields(d,['version','facts','sessions','prefs'])) return false;
  if (d.version !== undefined && d.version !== 1) return false;
  if (d.facts !== undefined && !entries(d.facts,100,(id,r) => fact(id) && evidence(r))) return false;
  if (d.sessions !== undefined && !entries(d.sessions,12,(id,s) => run(id) && session(s))) return false;
  return d.prefs === undefined || (fields(d.prefs,['timed','extraMs']) && Object.entries(d.prefs).every(([k,p]) =>
    fields(p,['value','at']) && time(p.at) && (k === 'timed' ? bool(p.value) : count(p.value,3000))));
}
