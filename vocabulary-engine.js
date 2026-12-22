// Each independent retrieval can extend a word's interval once per UTC day.
// Seeing a translation, uncovering a hint, or turning a card over never proves recall.
const day = 86400000;
const intervals = [0, 1, 3, 7, 14, 30, 60];
export const modes = {
  mixed: 'המסע של פיפ', flash: 'כרטיסיות', meaning: 'מאנגלית לעברית', word: 'מעברית לאנגלית',
  listen: 'זיהוי משמיעה', type: 'כתיבה מהזיכרון', context: 'המילה במשפט',
};
export const normalize = text => String(text ?? '').normalize('NFKC').toLowerCase()
  .replace(/[׳‘’]/g, "'").replace(/\s+/g, ' ').trim();
export const spelling = text => normalize(text).replace(/[.!?,]+$/u, '').trim();
const uniqueId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
// A resumed round keeps the counter stream of the browser that created it.
// Copies of that round can therefore sync without crediting one turn twice.
let deviceId;
function streamId(state) {
  if (!deviceId) {
    const key = 'astromatika.vocabulary-device';
    deviceId = uniqueId().replace(/-/g, '').slice(0, 16);
    try {
      deviceId = localStorage.getItem(key) || deviceId;
      localStorage.setItem(key, deviceId);
    } catch { /* The current page can still play without persistent storage. */ }
  }
  const account = globalThis.AstroAccounts?.scope?.() || 'guest';
  const prefix = deviceId + (account === 'guest' ? 'g' : 'a');
  const busy = Object.values(state.parked).map(run => run.stream);
  let stream = prefix;
  for (let slot = 1; busy.includes(stream); slot++) stream = prefix + '-' + slot;
  return stream;
}
export function reviewDue(stage, now) { return now + intervals[stage] * day; }
export function wordCounts(word) {
  if (word?.counts) return word.counts;
  return word?.seen ? {legacy:[word.seen, word.correct || 0]} : {};
}
export function vocabularyState(raw = {}) {
  const value = raw?.version === 1 ? raw : {};
  return {version: 1, words: value.words || {}, lists: value.lists || {}, run: value.run || null,
    parked: value.parked || {}, finished: value.finished || {}, last: value.last || null, stats: value.stats || {rounds: 0, best: 0}};
}
function shuffled(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function activeLists(state) {
  return Object.values(state.lists).filter(list => !list.deleted).sort((a, b) => b.updated - a.updated);
}
export function newList(state, title, now = Date.now()) {
  const name = title.trim();
  if (!name || name.length > 60) return null;
  const id = 'list-' + uniqueId();
  return state.lists[id] = {id, name, entries: [], updated: now};
}
function customWordId(en, he) {
  const pair = JSON.stringify([normalize(en), normalize(he)]);
  let hash = 14695981039346656037n;
  for (const byte of new TextEncoder().encode(pair)) hash = BigInt.asUintN(64,(hash ^ BigInt(byte)) * 1099511628211n);
  return 'custom-' + hash.toString(36);
}
export function addEntry(list, en, he, inventory, now = Date.now()) {
  en = en.trim(); he = he.trim();
  if (list.deleted || !en || !he || en.length > 80 || he.length > 160 ||
      list.entries.some(w => normalize(w.en) === normalize(en) && normalize(w.he) === normalize(he))) return null;
  const canonical = inventory.find(w => normalize(w.en) === normalize(en) && normalize(w.he) === normalize(he));
  const id = canonical?.id || customWordId(en,he);
  return appendEntry(list, en, he, id, now);
}
function appendEntry(list, en, he, id, now) {
  const entry = {id, en, he, updated:Math.max(now,(list.removed?.[id] || 0) + 1)};
  list.entries.push(entry);
  list.updated = Math.max(list.updated,entry.updated);
  return entry;
}
// Preserve source line numbers for correction in the original pasted sheet.
export function parseVocabularyPaste(text, list, inventory) {
  const dictionary = new Map(inventory.map(w => [normalize(w.en), w]));
  const pair = (en, he) => JSON.stringify([normalize(en), normalize(he)]);
  const existing = new Set((list?.entries || []).map(w => pair(w.en, w.he)));
  const result = {rows:[], added:0, duplicates:0, invalid:0};
  for (const [index, raw] of String(text).split(/\r\n?|\n/).entries()) {
    if (!raw.trim()) continue;
    const parts = raw.split(/\t|→|=>|\s+[-–—]\s+/u).map(part => part.trim());
    const en = parts[0], known = dictionary.get(normalize(en));
    const he = parts.length === 1 ? known?.he || '' : parts[1];
    const row = {line:index+1, en, he, status:'new'};
    if (parts.length > 2) row.reason = 'צריך מפריד אחד בין המילה לפירוש.';
    else if (!en || !/\p{Script=Latin}/u.test(en) || /\p{Script=Hebrew}/u.test(en)) row.reason = 'כתבי קודם את המילה באנגלית.';
    else if (!he) row.reason = 'צריך להוסיף פירוש למילה.';
    else if (en.length > 80 || he.length > 160) row.reason = 'אפשר עד 80 תווים באנגלית ו־160 בפירוש.';
    if (row.reason) {row.status='invalid';result.invalid++;}
    else if (existing.has(pair(en,he))) {row.status='duplicate';result.duplicates++;}
    else {
      existing.add(pair(en,he));
      row.id = known && normalize(known.he) === normalize(he) ? known.id : customWordId(en,he);
      result.added++;
    }
    result.rows.push(row);
  }
  return result;
}
export function importVocabularyPaste(text, list, inventory, now = Date.now()) {
  const result = parseVocabularyPaste(text, list, inventory);
  if (result.invalid || list.deleted) return result;
  for (const row of result.rows) {
    if (row.status === 'new') appendEntry(list, row.en, row.he, row.id, now);
  }
  return result;
}
export function removeEntry(list, id, now = Date.now()) {
  const entry = list.entries.find(word => word.id === id);
  if (list.deleted || !entry) return;
  list.entries = list.entries.filter(word => word.id !== id);
  const removedAt = Math.max(now,entry.updated || 0,list.removed?.[id] || 0);
  list.removed = {...list.removed, [id]:removedAt};
  list.updated = Math.max(list.updated,removedAt);
}
export function wordPool(state, inventory, {listId = '', band = 0, topic = ''} = {}) {
  if (listId) {
    const list = state.lists[listId];
    if (!list || list.deleted) return [];
    const byId = new Map(inventory.map(w => [w.id, w]));
    return list.entries.map(entry => byId.get(entry.id) || entry);
  }
  if (!band && !topic) return inventory;
  return inventory.filter(w => (!band || Number(w.band) === Number(band)) && (!topic || w.topic === topic));
}
function blankSentence(word) {
  if (!word.example) return '';
  // Whole-word replacement keeps 'he' from removing the letters inside 'the'.
  const parts = word.example.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g);
  let found = false;
  const result = parts.map(token => {
    if (normalize(token) !== normalize(word.en)) return token;
    found = true;
    return '____';
  }).join('');
  return found ? result : '';
}
export function contextSentence(word) { return blankSentence(word); }
function pickTargets(state, pool, now) {
  const due = pool.filter(w => state.words[w.id] && state.words[w.id].due <= now)
    .sort((a, b) => state.words[a.id].due - state.words[b.id].due);
  const unseen = pool.filter(w => !state.words[w.id]);
  const scheduled = pool.filter(w => state.words[w.id]?.due > now)
    .sort((a, b) => state.words[a.id].due - state.words[b.id].due);
  // Keep room for a discovery alongside due reviews when both are available.
  return [...due.slice(0, unseen.length ? 3 : 5), ...unseen, ...due.slice(unseen.length ? 3 : 5), ...scheduled].slice(0, 5);
}
function plan(state, words, mode) {
  const queue = [];
  function push(w, kind) { queue.push({id: w.id, kind}); }
  if (mode !== 'mixed') {
    words.forEach(w => push(w, mode));
    return queue;
  }
  // Interleave new fronts with retrieval. A new word returns after another activity if possible.
  const kinds = ['meaning', 'word', 'listen', 'type', 'context'];
  const tests = words.map((w, i) => {
    const kind = kinds[((state.words[w.id]?.seen || 0) + i) % kinds.length];
    return kind === 'context' && !blankSentence(w) ? 'meaning' : kind;
  });
  for (let i = 0; i < words.length; i++) {
    if (!state.words[words[i].id]) push(words[i], 'flash');
    if (i) push(words[i - 1], tests[i - 1]);
  }
  push(words.at(-1), tests.at(-1));
  return queue;
}
function currentTurn(run, inventory, random) {
  const word = run.wordSnapshots.find(w => w.id === run.items[run.index]);
  const mode = run.steps[run.index];
  const c = {key: word.id, mode, phase: 'prompt', hinted: false};
  if (mode === 'flash' || mode === 'type') return c;
  if (run.visit && mode === 'listen') {
    c.options = shuffled(run.wordSnapshots.map(w => w.meaning), random);
    c.correctIndex = c.options.indexOf(word.meaning);
    return c;
  }
  if (run.visit && mode === 'context') {
    c.options = shuffled([word.en, ...word.foils], random);
    c.correctIndex = c.options.indexOf(word.en);
    return c;
  }
  // A sentence may come with wrong options of its own. They are read from the
  // dictionary, never from the saved round, and only while the sentence is the same.
  const foils = mode === 'context' && inventory.find(w => w.id === word.id && w.example === word.example)?.foils;
  if (foils) {
    c.options = shuffled([word.en, ...foils], random);
    c.correctIndex = c.options.indexOf(word.en);
    return c;
  }
  const english = mode === 'word' || mode === 'context';
  const side = english ? 'en' : 'he';
  const opposite = english ? 'he' : 'en';
  const used = new Set([normalize(word[side])]);
  const choices = [word[side]];
  const seenOpposites = new Set([normalize(word[opposite])]);
  // Start with a small local pool where possible, then draw from the full library for a short list.
  for (const pool of [run.wordSnapshots, inventory]) {
    if (choices.length === 4) break;
    const candidates = pool === inventory ? shuffled(inventory.filter(w => !word.band || w.band === word.band), random) : shuffled(pool, random);
    for (const other of candidates) {
      const value = normalize(other[side]), paired = normalize(other[opposite]);
      if (!value || used.has(value) || seenOpposites.has(paired)) continue;
      used.add(value); seenOpposites.add(paired); choices.push(other[side]);
      if (choices.length === 4) break;
    }
  }
  if (choices.length === 1) return {...c, mode: 'type'};
  c.options = shuffled(choices, random);
  c.correctIndex = c.options.indexOf(word[side]);
  return c;
}
export function parkRound(state) {
  if (!state.run) return;
  state.parked[state.run.id] = state.run;
  state.run = null;
}
export function resumeParkedRound(state, id) {
  const selected = state.parked[id];
  if (!selected) return;
  parkRound(state);
  delete state.parked[id];
  state.run = selected;
}
export function beginRound(state, inventory, config = {}, now = Date.now(), random = Math.random) {
  if (state.run) return state.run;
  const mode = Object.hasOwn(modes, config.mode) ? config.mode : 'mixed';
  const eligible = wordPool(state, inventory, config);
  const pool = mode === 'context' ? eligible.filter(blankSentence) : eligible;
  if (!pool.length) return null;
  const visit = config.visit;
  const words = visit ? visit.words : pickTargets(state, pool, now);
  const queue = visit ? visit.queue : plan(state, words, mode);
  const stream = streamId(state);
  const serial = (state.finished[stream] || 0) + 1;
  const run = {id: 'round-' + stream + ':' + serial, stream, serial, source: config.listId ? 'list' : 'core', listId: config.listId || '',
    band: Number(config.band) || 0, topic: config.topic || '', mode, index: 0, items: queue.map(x => x.id), steps: queue.map(x => x.kind),
    ...(visit ? {visit:visit.id} : {}),
    wordSnapshots: visit ? words : words.map(w => ({id:w.id, en:w.en, he:w.he, ...(w.band ? {band:w.band}:{}),
      ...(w.example ? {example:w.example}:{}), ...(w.exampleHe ? {exampleHe:w.exampleHe}:{})})),
    retries: [], results: [], updated: now};
  run.current = currentTurn(run, inventory, random);
  return state.run = run;
}
export function answerTurn(state, answer, now = Date.now()) {
  const run = state.run, c = run?.current;
  if (!c || c.phase === 'feedback') return false;
  const word = run.wordSnapshots.find(w => w.id === c.key);
  const flash = c.mode === 'flash';
  if (flash && c.phase !== 'revealed') return false;
  if (!flash && c.mode !== 'type' && (!Number.isInteger(answer) || !c.options[answer])) return false;
  const correct = flash ? null : c.mode === 'type' ? spelling(answer) === spelling(word.en) : answer === c.correctIndex;
  const prev = state.words[word.id] || {stage:0, due:now, seen:0, correct:0, lastProofDay:-1};
  const counts = wordCounts(prev), stream = run.stream || run.id;
  const [seen, right] = counts[stream] || [0, 0];
  const next = {...prev, counts:{...counts, [stream]:[seen + 1, right + Number(correct === true)]},
    seen:prev.seen + 1, updated:now};
  if (!flash) {
    delete next.reviewed;
    next.review = run.id + '/' + run.index;
    next.outcome = !correct ? 'miss' : c.hinted ? 'hint' : 'recall';
    if (correct) next.correct++;
    if (correct && !c.hinted) {
      if (run.visit && c.mode === 'type') next.cityProof = true;
      if (next.lastProofDay !== Math.floor(now / day)) {
        next.stage = Math.min(intervals.length - 1, next.stage + 1);
        next.lastProofDay = Math.floor(now / day);
        next.proofDays = [...(next.proofDays || []), next.lastProofDay].slice(-6);
        next.due = reviewDue(next.stage, now);
      }
    } else {
      next.setback = now;
      if (!correct) next.stage = Math.max(0, next.stage - 1);
      next.due = now + 10 * 60000;
      if (!run.retries.includes(word.id)) {
        // One new retrieval after at least one other card, including a final short repair if possible.
        run.retries.push(word.id);
        const other = run.wordSnapshots.find(w => w.id !== word.id);
        if (run.index === run.items.length - 1 && other) { run.items.push(other.id); run.steps.push('flash'); }
        run.items.push(word.id);
        run.steps.push(run.visit ? c.mode : c.mode === 'meaning' ? 'word' : 'meaning');
      }
    }
  }
  if (flash && prev.outcome) next.reviewed = prev.reviewed ?? prev.updated;
  state.words[word.id] = next;
  c.phase = 'feedback';
  c.answer = answer;
  c.correct = correct;
  run.results.push({key:word.id, mode:c.mode, correct, assisted:c.hinted});
  run.updated = now;
  return true;
}
export function roundTotals(run) {
  const trials = run.results.filter(r => r.correct !== null);
  return { tried:trials.length, right:trials.filter(r => r.correct).length,
    independent:trials.filter(r => r.correct && !r.assisted).length,
    cards:run.results.length - trials.length };
}
export function advanceRound(state, inventory, now = Date.now(), random = Math.random) {
  const run = state.run;
  if (run?.current.phase !== 'feedback') return false;
  if (++run.index === run.items.length) {
    const totals = roundTotals(run);
    state.last = {id:run.id, source:run.source, listId:run.listId, mode:run.mode,
      ...(run.visit ? {visit:run.visit} : {}), results:run.results, updated:now, ...totals};
    state.stats = {rounds:(state.stats.rounds || 0) + 1, best:Math.max(state.stats.best || 0, totals.right)};
    if (run.serial) state.finished[run.stream] = Math.max(state.finished[run.stream] || 0,run.serial);
    else state.finished[run.id] = 1;
    const resume = Object.keys(state.parked).sort()[0];
    state.run = state.parked[resume] || null;
    if (resume) delete state.parked[resume];
  } else {
    run.current = currentTurn(run, inventory, random);
    run.updated = now;
  }
  return true;
}
