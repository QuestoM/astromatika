import { readFivePractice, updateFivePractice } from './five-progress.js';
import { mergePractice, validSkill, validNumber } from './practice-progress.js';

const intervals = [1,3,7,14,30];
const dayMs = 86400000;
// Schedule by the learner's local school day. UTC arithmetic on calendar
// components makes a day across a daylight-saving change exactly one step.
function calendarDay(at = Date.now()) {
  const d = new Date(at);
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / dayMs;
}
const asDate = day => new Date(day * dayMs).toISOString().slice(0,10);
const codeOf = item => item.context * 12 + item.variant;
const blank = () => ({seen:{},wins:[],days:[],last:null});

function levelOf(record) {
  const stories = new Set(record.wins.map(code => Math.floor(code / 12))).size;
  return stories >= 3 && record.days.length >= 2 ? 3 : Math.min(2,stories);
}

export function practiceMastered(doc) {
  const {skills} = mergePractice(doc?.practice);
  return Object.values(skills).filter(record => levelOf(record) === 3).length;
}

export function practiceOverview(ids) {
  const {skills,run} = readFivePractice();
  const day = calendarDay(), byId = {};
  let due = 0, mastered = 0;
  for (const id of new Set(ids)) {
    if (!validSkill(id)) continue;
    const r = skills[id] || blank();
    const info = byId[id] = {wins:r.wins.length, level:levelOf(r), days:r.days.length,
      due:!!r.last && r.last.next <= day, next:r.last ? asDate(r.last.next) : null};
    if (info.due) due++;
    if (info.level === 3) mastered++;
  }
  const draft = run && !run.closed && run.items.every(item => byId[item.skill]) ? run : null;
  return {byId,draft,due,mastered};
}

// The road only mentions that a return is waiting. Which one, and why, belongs
// to the workshop itself.
export function practiceDue() {
  const day = calendarDay();
  return Object.values(readFivePractice().skills).filter(({last}) => last && last.next <= day).length;
}

function lesson(skill,last) {
  const intro = !last ? ['demo','guided'] : ['demo','miss','hint'].includes(last.outcome) ? ['guided'] : [];
  return [...intro,'solo'].map(mode => ({skill,mode}));
}

function plan(ids,focus,skills,priority) {
  const day = calendarDay(), cards = [];
  const last = id => skills[id]?.last;
  const add = skill => cards.push(...lesson(skill,last(skill)));
  if (focus) add(focus);
  else {
    // Cover the oldest weak skills first, then scheduled returns. Sample the
    // next unintroduced skill in the least explored subject, in teaching order.
    if (priority) add(priority);
    const known = ids.filter(last);
    const due = known.filter(id => last(id).next <= day).sort((a,b) =>
      Number(last(a).outcome === 'win') - Number(last(b).outcome === 'win') ||
      last(a).next - last(b).next || last(a).at - last(b).at);
    const count = id => known.filter(other => other[0] === id[0]).length;
    // Stay with the first arithmetic trail until she has tried it or
    // deliberately chosen another topic. The maps themselves remain open.
    const end=ids.indexOf('n-leftover');
    const basics = ids[0]==='n-fill' && end>=0 ? ids.slice(0,end+1) : [];
    const early = known.every(id=>basics.includes(id)) && basics.find(id=>!last(id));
    const fresh = early || ids.filter(id => !last(id)).sort((a,b) => count(a) - count(b))[0];
    for (const id of due) {
      if (id !== priority) add(id);
      if (cards.length >= 4) break;
    }
    // Reserve all three steps before starting a new subject, so the learner
    // gets to try it independently in this same round.
    if (fresh && cards.length <= 1) add(fresh);
    for (const id of known.sort((a,b) => last(a).at - last(b).at)) {
      if (cards.length >= 4) break;
      if (!cards.some(i => i.skill === id)) add(id);
    }
  }
  while (cards.length < 4) cards.push({skill:cards[0].skill,mode:'solo'});
  return cards.slice(0,4);
}

// Variants 1–3 teach the basic move, 4–7 vary it and 8–11 ask for transfer.
// Shift each story by one position per pass through all twelve numbers.
// Six passes cover every pair exactly once, reserving (0,0) for the demo.
function pick(skill,seen) {
  // Use the skill's stable identity, so a later card planned before the demo
  // is shown follows the same sequence as an immediate, single-skill run.
  const seed = [...skill].reduce((n,c) => n + c.charCodeAt(0),0);
  let chosen, oldest = Infinity;
  for (let n=1; n<72; n++) {
    const variant = n % 12;
    const frame = (variant + Math.floor(n / 12)) % 6;
    const context = frame ? 1 + (frame - 1 + seed) % 5 : 0;
    const at = seen[context * 12 + variant] || 0;
    if (at < oldest) {
      chosen = {context,variant};
      oldest = at;
      if (!oldest) break;
    }
  }
  return chosen;
}

function prepare(cards,skills) {
  const planned = {};
  return cards.map(({skill,mode}) => {
    const seen = planned[skill] ??= {...skills[skill]?.seen};
    const pair = mode === 'demo' ? {context:0,variant:0} : pick(skill,seen);
    seen[codeOf(pair)] = Math.max(Date.now(),...Object.values(seen)) + 1;
    return {skill,...pair,mode};
  });
}

function showCurrent({skills,run}) {
  const item = run.items[run.index];
  run.hint = item?.mode === 'guided';
  if (!item) return;
  const record = skills[item.skill] ??= blank();
  record.seen[codeOf(item)] = Math.max(Date.now(),...Object.values(record.seen).map(at => at+1));
}

export async function startPractice(ids,focus = null,completed = null) {
  if (!ids.length || !ids.every(validSkill) || (focus !== null && !ids.includes(focus)))
    throw new TypeError('Invalid workshop selection');
  return updateFivePractice((memory,newId) => {
    // Continuing from the last solution skips the receipt, not the save.
    // A stale button must never replace a newer round from another tab.
    let priority;
    if (completed) {
      const run = memory.run;
      if (!run || run.closed || run.id !== completed.id || run.results.length !== run.items.length ||
          run.index !== completed.index || run.focus !== focus) return false;
      const result = run.results.at(-1), skill = run.items.at(-1).skill;
      if ((!result.correct || result.hint) && ids.includes(skill)) priority = skill;
    }
    const items = prepare(plan([...new Set(ids)],focus,memory.skills,priority),memory.skills);
    memory.run = {id:newId(),focus,items,index:0,hint:false,results:[]};
    showCurrent(memory);
    return true;
  });
}

function observe(record,item,outcome) {
  const code = codeOf(item), day = calendarDay(), previous = record.last;
  const at = Math.max(Date.now(),(previous?.at || 0)+1);
  let step = 0, next = day;
  if (outcome === 'win') {
    if (!record.wins.includes(code)) record.wins.push(code);
    // Resuming yesterday's exact problem may earn a win, but a new day's
    // retrieval needs fresh numbers. This also covers two offline copies of
    // a shared checkpoint submitted on opposite sides of midnight.
    if (calendarDay(record.seen[code]) !== day) return;
    if (!record.days.includes(day)) record.days.push(day);
    // Rehearsing early, even repeatedly, cannot push a scheduled check back.
    if (previous?.outcome === 'win' && day < previous.next) {
      step = previous.step;
      next = previous.next;
    } else {
      if (previous?.outcome === 'win') step = Math.min(intervals.length-1,previous.step+1);
      next = day + intervals[step];
    }
  }
  record.last = {at,code,outcome,step,next};
}

function reinforce({run,skills},skill) {
  const remaining = run.items.length - run.index - 1;
  if (!remaining) return;
  const tail = run.items.slice(run.index+1).filter(item => item.skill !== skill);
  const cards = [...lesson(skill,skills[skill].last),...tail].slice(0,remaining);
  const example = cards.findIndex(item=>item.mode==='demo');
  if (example>=0 && cards.length-example<3) cards.splice(example);
  while (cards.length < remaining) cards.push({skill,mode:'solo'});
  run.items.splice(run.index+1,remaining,...prepare(cards.slice(0,remaining),skills));
}

export async function practiceAction(draft,action,value) {
  return updateFivePractice(memory => {
    const {run,skills} = memory;
    if (!run || run.closed || run.id !== draft?.id || run.index !== draft.index ||
        run.results.length !== draft.results?.length) return false;
    const item = run.items[run.index], prior = draft.items?.[run.index];
    if (!item) {
      if (action !== 'next') return false;
      memory.run = {id:run.id,closed:true};
      return true;
    }
    if (item.skill !== prior?.skill || item.mode !== prior.mode || codeOf(item) !== codeOf(prior)) return false;
    if (action === 'next') {
      if (run.results.length <= run.index) return false;
      run.index++;
      showCurrent(memory);
      return true;
    }
    if (run.results.length > run.index) return false;
    const record = skills[item.skill] ??= blank();
    if (action === 'hint' && item.mode === 'solo' && !run.hint) {
      run.hint = true;
      observe(record,item,'hint');
      return true;
    }
    if (action !== 'answer') return false;
    const demo = item.mode === 'demo';
    if (!demo && (!validNumber(value?.answer) || typeof value.correct !== 'boolean')) return false;
    const correct = !demo && value.correct, hint = run.hint || item.mode === 'guided';
    // A correct answer with an opened clue is already the supported turn.
    // Preserve hint=true on its receipt and reserve wins for fresh solo work.
    const outcome = demo ? 'demo' : !correct ? 'miss' : hint ? 'guided' : 'win';
    run.results.push({answer:demo ? null : value.answer,correct,hint});
    observe(record,item,outcome);
    if (outcome === 'miss' || (outcome === 'guided' && item.mode==='solo')) reinforce(memory,item.skill);
    return true;
  });
}
