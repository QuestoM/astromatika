// Legacy saves kept only the independent best and the last round's actual answers.
export function correctCount(round) {
  return Array.isArray(round?.results) ? round.results.filter((answer) => answer?.correct === true).length : 0;
}

export function bestCorrect(state, mode) {
  const stats = state.stats?.[mode];
  return Math.max(Number(stats?.bestCorrect) || 0, Number(stats?.best) || 0, correctCount(state.last?.[mode]));
}
