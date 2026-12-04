import { vocabulary } from '../vocabulary-data.js';
import { advanceRound, answerTurn, beginRound, vocabularyState } from '../vocabulary-engine.js';

export function fullVocabularyHistory() {
  const state = vocabularyState();
  const start = Date.UTC(2025, 0, 1);
  const word = vocabulary[0];
  for (let i = 0; i < 16; i++) {
    const at = start + i * 86400000;
    const run = beginRound(state, [word], { mode: 'type' }, at);
    run.stream = 'd010056acb9732ab' + (i % 4);
    run.serial = (state.finished[run.stream] || 0) + 1;
    run.id = 'round-' + run.stream + ':' + run.serial;
    answerTurn(state, word.en, at);
    advanceRound(state, [word], at);
  }
  const example = state.words[word.id];
  state.words = Object.fromEntries(
    vocabulary.map((w, i) => [
      w.id,
      {
        ...example,
        updated: example.updated + i,
        due: example.due + i,
        setback: start + i,
      },
    ]),
  );
  for (const stream of Object.keys(state.finished)) state.finished[stream] = 4000;
  state.lists.library = {
    id: 'library',
    name: 'כל המילים שלמדתי',
    updated: start,
    entries: vocabulary.map((w, i) => ({ id: w.id, en: w.en, he: w.he, updated: start + i })),
  };
  state.stats.rounds = 16000;
  return state;
}
