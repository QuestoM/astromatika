// The in-progress workshop may replay four numeric results. Closed runs keep
// just their identity. No question text, general text input or profile data.
const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
const fields = (v,names) => object(v) && Object.keys(v).every(k => names.includes(k));
const integer = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
const time = n => integer(n,8640000000000000) && n > 0;
const day = n => integer(n,2932896);
const skill = id => typeof id === 'string' && /^[nsda]-[a-z0-9-]{1,20}$/.test(id);
const list = (a,max,valid) => Array.isArray(a) && a.length <= max && a.every(valid);

function evidence(r) {
  if (!fields(r,['wins','days','seen','last']) || !list(r.wins,71,n => integer(n,71) && n > 0) ||
      !list(r.days,366,day) || !object(r.seen) ||
      !Object.entries(r.seen).every(([k,at]) => integer(+k,71) && String(+k) === k && time(at))) return false;
  const s = r.last;
  return s === null || (fields(s,['at','code','outcome','step','next']) && time(s.at) && integer(s.code,71) &&
    ['demo','guided','win','hint','miss'].includes(s.outcome) && integer(s.step,4) && day(s.next));
}

function checkpoint(run) {
  if (typeof run?.id !== 'string' || !/^\d{16}-[a-z\d-]{8,64}$/i.test(run.id) ||
      !Number.isSafeInteger(Number(run.id.slice(0,16))+1)) return false;
  if (run.closed === true) return fields(run,['id','closed']);
  if (!fields(run,['id','focus','items','index','hint','results']) || !(run.focus === null || skill(run.focus)) ||
      typeof run.hint !== 'boolean' || !list(run.items,4,i => fields(i,['skill','context','variant','mode']) &&
        skill(i.skill) && (!run.focus || run.focus === i.skill) && integer(i.context,5) && integer(i.variant,11) &&
        ['demo','guided','solo'].includes(i.mode) && (i.mode === 'demo') === (i.context === 0 && i.variant === 0)) ||
      !run.items.length || !integer(run.index,run.items.length)) return false;
  return list(run.results,run.items.length,(r,index) => {
    if (!fields(r,['answer','correct','hint']) || typeof r.hint !== 'boolean' || typeof r.correct !== 'boolean') return false;
    const mode = run.items[index].mode;
    if (mode === 'demo') return r.answer === null && !r.correct && !r.hint;
    return Number.isFinite(r.answer) && Math.abs(r.answer) <= 999999999 && (mode !== 'guided' || r.hint);
  }) && [run.index,run.index+1].includes(run.results.length);
}

export function validPracticeDocument(d) {
  return fields(d,['skills','run']) && object(d.skills) && Object.keys(d.skills).length <= 36 &&
    Object.entries(d.skills).every(([id,r]) => skill(id) && evidence(r)) && (d.run === null || checkpoint(d.run));
}
