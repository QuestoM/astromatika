import { load, save } from './storage.js';

export const knowledgeKey = 'astromatika.knowledge.v1';
export const knowledgeRates = Object.freeze({ explored: 1, solved: 2, proof: 3 });

const safeId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,95}$/i.test(id) &&
  !['constructor', 'prototype'].includes(id);
const listHas = (list, value) => Array.isArray(list) && list.includes(value);
const union = (...lists) => [...new Set(lists.flatMap(list => Array.isArray(list) ? list.filter(safeId) : []))].sort();
const keys = (...maps) => [...new Set(maps.flatMap(map => Object.keys(map || {}).filter(safeId)))].sort();
const time = receipt => Number.isSafeInteger(receipt?.at) && receipt.at >= 0 ? receipt.at : 0;

const signature = value => JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);

function latest(...receipts) {
  return receipts.filter(item => item && typeof item === 'object').reduce((best, item) => {
    if (!best || time(item) !== time(best)) return !best || time(item) > time(best) ? item : best;
    // Simultaneous edits to one field resolve identically on either device.
    // If both edited the same favorite at the same instant, the removal wins.
    if ('on' in item && item.on !== best.on) return item.on ? best : item;
    return signature(item.value) > signature(best.value) ? item : best;
  }, null);
}

// Receipts describe explicit actions. Advancing a cursor never creates a receipt.
export function mergeKnowledge(...docs) {
  const snapshots = docs.filter(Boolean);
  const field = name => snapshots.map(doc => doc[name]);
  const proofMaps = field('proofs'), marks = field('marks');
  return {
    explored: union(...field('explored')),
    solved: union(...field('solved')),
    proofs: Object.fromEntries(keys(...proofMaps).map(id => [id, union(...proofMaps.map(map => map?.[id]))])),
    marks: Object.fromEntries(keys(...marks).map(id => [id, latest(...marks.map(map => map?.[id]))])),
    checkpoint: latest(...field('checkpoint')),
  };
}

export function knowledgeSummary(doc = {}) {
  const { explored, solved, proofs, marks, checkpoint } = mergeKnowledge(doc);
  // The shelf starts with what she put there last.
  const favorites = Object.keys(marks).filter(id => marks[id]?.on === true).sort((a, b) => time(marks[b]) - time(marks[a]));
  return { explored, solved, proofs, favorites,
    resume: checkpoint?.value == null ? null : structuredClone(checkpoint.value) };
}

export const readKnowledge = () => knowledgeSummary(load(knowledgeKey));

// Scenario responses belong to the current screen. Only its neutral completion
// may enter sync even if a caller passes additional fields by mistake.
function learningAction(id, change) {
  if (id.startsWith('feel-')) return change.proof === 'reflection' ? {proof:'reflection'} : {};
  return change;
}

export function advanceKnowledge(doc, id, change, now = Date.now()) {
  if (!safeId(id)) throw new TypeError('Invalid knowledge card ID');
  change = learningAction(id, change);
  const next = mergeKnowledge(doc);
  if (change.explored === true) next.explored = union(next.explored, [id]);
  if (change.solved === true) next.solved = union(next.solved, [id]);
  if (safeId(change.proof)) next.proofs[id] = union(next.proofs[id], [change.proof]);
  if (typeof change.favorite === 'boolean' && (next.marks[id]?.on === true) !== change.favorite)
    next.marks[id] = { on: change.favorite, at: Math.max(now, time(next.marks[id]) + 1) };
  if (Object.hasOwn(change, 'resume') && signature(next.checkpoint?.value ?? null) !== signature(change.resume))
    next.checkpoint = { value: structuredClone(change.resume), at: Math.max(now, time(next.checkpoint) + 1) };
  return next;
}

export async function recordKnowledge(id, change = {}) {
  if (!safeId(id)) throw new TypeError('Invalid knowledge card ID');
  change = learningAction(id, change);
  const currentScope = () => window.AstroAccounts?.scope() || 'guest';
  const scope = currentScope();
  function apply() {
    if (scope !== currentScope()) return { ...readKnowledge(), awarded: 0 };
    const before = load(knowledgeKey);
    const next = advanceKnowledge(before, id, change);
    let awarded = 0;
    if (change.explored === true && !listHas(before.explored, id)) awarded += knowledgeRates.explored;
    if (change.solved === true && !listHas(before.solved, id)) awarded += knowledgeRates.solved;
    if (safeId(change.proof) && !union(before.proofs?.[id]).length) awarded += knowledgeRates.proof;
    if (JSON.stringify(mergeKnowledge(before)) !== JSON.stringify(next)) save(knowledgeKey, next);
    return { ...knowledgeSummary(next), awarded };
  }
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(knowledgeKey + ':' + scope, apply) : apply();
}

const feelingPrefix = 'feel-';
const feelingId = id => typeof id === 'string' ? id.replace(/^feel-/, '') : '';
export function feelingProofs(proofs = {}) {
  return new Set(Object.entries(proofs).filter(([id, kinds]) => id.startsWith(feelingPrefix) &&
    safeId(feelingId(id)) && listHas(kinds, 'reflection')).map(([id]) => feelingId(id)));
}
export const completedFeelings = () => feelingProofs(readKnowledge().proofs);
// A neutral completion receipt is the entire activity record. Never include an
// answer, emotional state, interpretation, note or activity checkpoint.
export function completeFeeling(id) {
  const name = feelingId(id);
  if (!safeId(name)) throw new TypeError('Invalid scenario ID');
  return recordKnowledge(feelingPrefix + name, {proof:'reflection'});
}
