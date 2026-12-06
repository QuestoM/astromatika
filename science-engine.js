import { hasMastered, recordAttempt } from './mastery.js';
export const initialScience = (raw) => ({
  version: 1,
  scenes: { ...(raw?.scenes || {}) },
  last: raw?.last || '',
  lastMode: raw?.lastMode === 'mission' ? 'mission' : 'free',
});
export const sceneRecord = (raw) => ({
  revision: raw?.revision || 0,
  reference: raw?.reference || null,
  lesson: raw?.lesson || null,
  attempts: raw?.attempts || 0,
  discoveries: raw?.discoveries || 0,
  clean: [...new Set(raw?.clean || [])],
  guidedDone: !!raw?.guidedDone,
  needsCoach: !!raw?.needsCoach,
  mastered: !!raw?.mastered,
  history: raw?.history || [],
  free: raw?.free || null,
  run: raw?.run || null,
});
export const controlLabel = (control, value) =>
  control.format?.(value) ?? control.options?.find((o) => o.value === value)?.label ??
  [value, control.unit].filter((part) => part !== undefined).join(' ');

export const defaults = (scene) => Object.fromEntries(scene.controls.map((c) => [c.id, c.value]));
export function snap(control, value) {
  if (!Number.isFinite(Number(value))) return control.value;
  const v = Number(value);
  if (control.options)
    return control.options.reduce((a, b) => (Math.abs(a.value - v) <= Math.abs(b.value - v) ? a : b))
      .value;
  return +Math.min(
    control.max,
    Math.max(control.min, control.min + Math.round((v - control.min) / control.step) * control.step),
  ).toFixed(6);
}
export const settings = (scene, patch = {}) =>
  Object.fromEntries(scene.controls.map((c) => [c.id, snap(c, patch[c.id] ?? c.value)]));
export function scenario(scene, run) {
  const challenge = scene.challenges[run.index],
    a = settings(scene, challenge.setup),
    b = settings(scene, { ...a, ...challenge.target });
  return { challenge, a, b, changed: scene.controls.filter((c) => a[c.id] !== b[c.id]) };
}
export const prepared = (scene, run) => {
  const { b } = scenario(scene, run);
  return scene.controls.every((c) => b[c.id] === run.params[c.id]);
};
export function beginMission(scene, record, random = Math.random) {
  if (record.run && scene.challenges[record.run.index]) return record.run;
  const guided = !record.guidedDone || record.needsCoach;
  // Once a learner can predict a measurement, turn the question around:
  // infer a hidden setting from a real instrument reading. Repeat the forward
  // experiment with guidance after a miss, then try a new observation.
  const lastIndependent = record.history.findLast((h) => h.correct && !h.assisted);
  const wantsMystery = !guided && record.clean.length > 0 &&
    scene.challenges[lastIndependent?.index]?.kind !== 'mystery';
  let candidates = scene.challenges.map((_, i) => i).filter((i) => i > 0);
  const level = candidates.filter((i) => (scene.challenges[i].kind === 'mystery') === wantsMystery);
  if (level.length) candidates = level;
  if (record.attempts) {
    const last = record.history.at(-1)?.index;
    if (candidates.length > 1) candidates = candidates.filter((i) => i !== last);
    const fresh = candidates.filter((i) => !record.clean.includes(i));
    if (!guided && fresh.length) candidates = fresh;
    const times = (i) => record.history.filter((h) => h.index === i).length;
    const min = Math.min(...candidates.map(times));
    candidates = candidates.filter((i) => times(i) === min);
  }
  const index = record.attempts ? candidates[Math.floor(random() * candidates.length)] : 0;
  record.run = {
    id: globalThis.crypto?.randomUUID?.() || Date.now() + '-' + random(),
    index,
    phase: 'observe',
    guided,
    helped: false,
    params: settings(scene, scene.challenges[index].setup),
    t: 0,
    answer: null,
    scored: false,
  };
  return record.run;
}
export function finishObservation(scene, run) {
  if (run.phase !== 'observe') return;
  const { challenge, a, b } = scenario(scene, run);
  if (challenge.kind === 'mystery') {
    run.params = b;
    run.phase = 'predict';
  } else {
    run.params = a;
    run.phase = 'tune';
  }
}
// A saved prediction always identifies a canonical choice. The order printed
// or spoken may differ, including when an earlier run is resumed.
export const scienceChoiceOrder = challenge => challenge.choiceOrder ?? challenge.choices.map((_, index) => index);

export function commitPrediction(scene, run, choice) {
  if (
    run.phase !== 'predict' ||
    !prepared(scene, run) ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= scene.challenges[run.index].choices.length
  )
    return false;
  run.answer = choice;
  run.phase = 'reveal';
  run.t = 0;
  return true;
}
export function finishComparison(scene, record) {
  const r = record.run;
  if (!r || r.phase !== 'reveal' || r.scored || r.t < scene.duration) return false;
  const correct = r.answer === scene.challenges[r.index].answer,
    assisted = r.guided || r.helped;
  r.scored = true;
  r.phase = 'result';
  record.attempts++;
  record.discoveries++;
  record.history = [...record.history, { id: r.id, sequence: record.attempts, index: r.index, correct, assisted }].slice(-32);
  if (correct && r.guided) record.guidedDone = true;
  record.needsCoach = !correct || (!r.guided && r.helped);
  const prior = Object.fromEntries(record.clean.map((id) => [id, 1]));
  const outcome = correct ? (assisted ? 'guided-correct' : 'independent-correct') : 'incorrect';
  const counts = recordAttempt(prior, r.index, outcome, 1);
  record.clean = Object.keys(counts)
    .filter((id) => counts[id] === 1)
    .map(Number);
  record.mastered ||= hasMastered(['prediction'], { prediction: record.clean.length }, 2);
  return true;
}

export const lessonPhases = ['intro', 'landmark', 'observe', 'change', 'repeat', 'check', 'explain', 'skipped', 'done'];
export function lessonInProgress(lesson) {
  return !!lesson && lessonPhases.slice(0, -2).includes(lesson.phase);
}
export function needsFirstLesson(scene, record) {
  if (record.lesson || record.run || record.reference || record.mastered || record.guidedDone ||
      record.attempts || record.discoveries || record.clean.length || record.history.length) return false;
  if (record.free?.t) return false;
  return scene.controls.every((c) => (record.free?.params?.[c.id] ?? c.value) === c.value);
}
export function startLesson(scene, replay = false) {
  return {
    id: replay ? globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random() : 'first-visit',
    phase: 'intro',
    t: 0,
    params: settings(scene, scene.challenges[0].setup),
  };
}
