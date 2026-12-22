// The saved progress of the four planets, and what it says about where she is.
// Everything here is plain data, so the map, a finished flight and the tests
// all agree on the same next step.
import { deepMath } from './math-deep.js';

export const storeKey = 'astromatika.progress.v1';
export const stageNames = deepMath.labels;
export const roundLength = mode => mode === 'exam' ? 8 : 5;

export const dateKey = (now = new Date()) =>
  [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
export const draftKey = (world, level, mode, field = false) =>
  mode === 'practice' ? world + '-' + level + (field ? '-field' : '') : mode;
export const blank = () => ({ xp: 0, missions: 0, completed: {}, exams: 0, dailyDate: '', sound: true, drafts: {}, lastMission: null, awards: {} });

const validKey = key => /^(?:[0-3]-[0-5](?:-field)?|exam|daily)$/.test(key);
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,140}$/.test(id) && !Object.hasOwn(Object.prototype, id);
// The same pre-ID checkpoint imported on two devices must receive the same completion receipt.
const legacyId = (key, seed) => 'legacy-' + key + '-' + seed;

export function mostRecentDraft(state, preferred, world, today = dateKey()) {
  return Object.keys(state.drafts)
    .filter(key => world === undefined || key.startsWith(world + '-'))
    .filter(key => key !== 'daily' || state.drafts.daily.day === today)
    .sort((a, b) => state.drafts[b].updatedAt - state.drafts[a].updatedAt ||
      Number(b === preferred) - Number(a === preferred))[0] || null;
}

export function normalizeStats(saved, today = dateKey()) {
  const state = blank();
  if (!saved || typeof saved !== 'object') return state;
  for (const key of ['xp', 'missions', 'exams']) {
    if (Number.isSafeInteger(saved[key]) && saved[key] >= 0) state[key] = saved[key];
  }
  if (typeof saved.sound === 'boolean') state.sound = saved.sound;
  if (typeof saved.dailyDate === 'string') state.dailyDate = saved.dailyDate;
  for (const { key } of allStages()) if (saved.completed?.[key]) state.completed[key] = true;
  for (const [id, award] of Object.entries(saved.awards || {})) {
    if (!validId(id) || !award || !Number.isSafeInteger(award.score) || award.score < 0 ||
        award.score > 80 || !['practice', 'exam', 'daily'].includes(award.mode)) continue;
    state.awards[id] = award;
  }
  for (const [key, draft] of Object.entries(saved.drafts || {})) {
    if (!validKey(key) || !draft || !Number.isSafeInteger(draft.seed)) continue;
    const id = validId(draft.id) ? draft.id : legacyId(key, draft.seed);
    if (state.awards[id]) continue;
    const datePart = String(draft.seed).match(/^(\d{4})(\d{2})(\d{2})$/);
    const day = draft.day || (key === 'daily' && datePart ? datePart.slice(1).join('-') : '');
    state.drafts[key] = { ...draft, id, day, updatedAt: Number.isFinite(draft.updatedAt) ? draft.updatedAt : 0 };
  }
  state.lastMission = mostRecentDraft(state, saved.lastMission, undefined, today);
  return state;
}

// Two copies of a checkpoint that describe the same moment of play.
export function draftMarker(draft) {
  if (!draft) return null;
  return JSON.stringify([draft.id, draft.seed, draft.day, draft.index, draft.selected ?? null,
    draft.mistakes || [], !!draft.hintVisible, !!draft.usedHint,
    Array.isArray(draft.history) ? draft.history.map(entry => [entry?.selected, !!entry?.firstTry, entry?.usedHint]) : []]);
}

// Six stages on two routes of four planets, in the order they are offered:
// the same stage on every planet before the next stage, puzzles before field work.
export function allStages() {
  const stages = [];
  for (const field of [false, true])
    for (let level = 0; level < stageNames.length; level++)
      for (let world = 0; world < 4; world++) stages.push({ world, level, field, key: draftKey(world, level, 'practice', field) });
  return stages;
}

export function routeProgress(stats, world, field) {
  return stageNames.map((_, level) => !!stats.completed[draftKey(world, level, 'practice', field)]);
}
export const stagesDone = stats => allStages().filter(({ key }) => stats.completed[key]).length;

// The puzzle that waits for her in an unfinished flight. Every screen that names it asks here.
export function questionNumber(draft, mode = 'practice') {
  const at = Number.isInteger(draft.index) && draft.index >= 0 ? draft.index : 0;
  // A solved puzzle is recorded before she moves on, so the next one is waiting,
  // and that is where the flight reopens.
  const waiting = Array.isArray(draft.history) && mode !== 'exam' && draft.history.length > at ? at + 2 : at + 1;
  return Math.min(roundLength(mode), waiting);
}

// The one mission that the map offers now.
export function nextMission(stats) {
  const key = stats.lastMission;
  if (key && stats.drafts[key]) {
    const mode = key === 'exam' || key === 'daily' ? key : 'practice';
    const [world, level] = mode === 'practice' ? key.split('-').map(Number) : [0, 0];
    return { kind: 'resume', mode, world, level, field: key.endsWith('-field'), question: questionNumber(stats.drafts[key], mode) };
  }
  const open = allStages().find(stage => !stats.completed[stage.key]);
  if (!open) return { kind: 'exam', mode: 'exam', world: 0, level: 0, field: false };
  const { world, level, field } = open;
  return { kind: stats.missions ? 'next' : 'first', mode: 'practice', world, level, field };
}

// Where to go on from a finished stage without leaving its planet.
export function afterStage(stats, { world, level, field }) {
  const open = route => routeProgress(stats, world, route).map((done, at) => done ? -1 : at).filter(at => at >= 0);
  const ahead = open(field);
  const next = ahead.find(at => at > level) ?? ahead[0];
  if (next !== undefined) return { world, level: next, field };
  const other = open(!field)[0];
  return other === undefined ? null : { world, level: other, field: !field };
}

// The daily challenge is new, half done or finished on the learner's own calendar day.
export function dailyState(stats, today = dateKey()) {
  const draft = stats.drafts.daily;
  if (draft?.day === today) return { kind: 'open', question: questionNumber(draft, 'daily') };
  return { kind: stats.dailyDate === today ? 'done' : 'new' };
}

// How one finished puzzle is described in the summary.
export function outcome(entry, exam) {
  if (exam) return entry.correct ? { id: 'alone', icon: 'check', text: 'נכון' } : { id: 'missed', icon: 'close', text: 'לא הפעם' };
  if (entry.usedHint) return { id: 'hinted', icon: 'light', text: 'עם רמז' };
  return entry.firstTry ? { id: 'alone', icon: 'check', text: 'לבד' } : { id: 'retried', icon: 'retry', text: 'בניסיון נוסף' };
}

// Four of five on her own is enough to look at the next stage; otherwise the
// first offer is another round of the same stage. Both stay available.
export const readyToMoveOn = history => history.filter(entry => entry.firstTry).length >= Math.ceil(history.length * 0.8);
