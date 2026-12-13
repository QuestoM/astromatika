// Small enough to load with the account merger. Content generators and the
// practice player are not needed to sync two notebooks or read the star count.
export const validSkill = id => typeof id === 'string' && /^[nsda]-[a-z0-9-]{1,20}$/.test(id);
export const validNumber = n => Number.isFinite(n) && Math.abs(n) <= 999999999;
const validId = id => typeof id === 'string' && /^\d{16}-[a-z\d-]{8,64}$/i.test(id) && Number.isSafeInteger(Number(id.slice(0,16))+1);
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const time = n => integer(n,8640000000000000) && n > 0;
const day = n => integer(n,2932896);
const outcomes = ['demo','guided','win','hint','miss'];
const list = a => Array.isArray(a) ? a : [];
const unique = values => [...new Set(values)].sort((a,b) => a-b);

function later(a,b,rank) {
  if (!a || !b) return a || b;
  const left = rank(a), right = rank(b);
  for (let i=0; i<left.length; i++) if (left[i] !== right[i]) return left[i] > right[i] ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

function observation(last) {
  if (!last || !time(last.at) || !integer(last.code,71) || !outcomes.includes(last.outcome) ||
      !integer(last.step,4) || !day(last.next)) return null;
  const {at,code,outcome,step,next} = last;
  return {at,code,outcome,step,next};
}

// Codes 0–71 denote (story × 12) + variant. The worked example is always 0.
// Keep one last exposure per code and two separate, monotone sets of proof.
// A miss can change the next invitation, never erase success in a story.
function mergeSkill(records) {
  const seen = {};
  for (const r of records) {
    for (const [code,at] of Object.entries(r?.seen || {}))
      if (integer(+code,71) && String(+code) === code && time(at)) seen[code] = Math.max(seen[code] || 0,at);
  }
  const wins = unique(records.flatMap(r => list(r?.wins)).filter(code => integer(code,71) && code > 0));
  const days = unique(records.flatMap(r => list(r?.days)).filter(day)).slice(-366);
  const last = records.map(r => observation(r?.last)).reduce((a,b) =>
    later(a,b,s => [s.at,outcomes.indexOf(s.outcome)]), null);
  return {seen,wins,days,last};
}

function item(i) {
  if (!validSkill(i?.skill) || !integer(i.context,5) || !integer(i.variant,11) ||
      !['demo','guided','solo'].includes(i.mode) || (i.mode === 'demo') !== (i.context === 0 && i.variant === 0)) return null;
  const {skill,context,variant,mode} = i;
  return {skill,context,variant,mode};
}
function checkpoint(run) {
  if (!validId(run?.id)) return null;
  const {id,focus,index,hint} = run;
  if (run.closed === true) return {id,closed:true};
  if (focus !== null && !validSkill(focus) || typeof hint !== 'boolean' ||
      !Array.isArray(run.items) || !run.items.length || run.items.length > 4 || !integer(index,run.items.length) ||
      !Array.isArray(run.results) || run.results.length > run.items.length ||
      ![index,index+1].includes(run.results.length)) return null;
  const items = run.items.map(item);
  if (items.some(i => !i || (focus && i.skill !== focus))) return null;
  const results = [];
  for (const result of run.results) {
    const mode = items[results.length].mode;
    if (typeof result?.correct !== 'boolean' || typeof result.hint !== 'boolean' ||
        (mode === 'demo' ? result.answer !== null || result.correct || result.hint : !validNumber(result.answer)) ||
        (mode === 'guided' && !result.hint)) return null;
    results.push({answer:result.answer,correct:result.correct,hint:result.hint});
  }
  return {id,focus,items,index,hint,results};
}

export function mergePractice(...docs) {
  const keys = [...new Set(docs.flatMap(d => Object.keys(d?.skills || {})).filter(validSkill))].sort().slice(0,36);
  const skills = Object.fromEntries(keys.map(key => [key,mergeSkill(docs.map(d => d?.skills?.[key]))]));
  // Choose an intact snapshot. Progress outranks a later clock, a revealed hint
  // outranks an unanswered copy, and a closed run cannot reappear on refresh.
  const run = docs.map(doc => checkpoint(doc?.run)).reduce((a,b) =>
    later(a,b,s => [s.id,!!s.closed,s.index,s.results?.length,s.hint]), null);
  return {skills,run};
}
