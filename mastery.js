// The caller owns storage and chooses a positive confirmation target for each phase.
function checkRequired(required) {
  if (!Number.isInteger(required) || required < 1) {
    throw new RangeError('required must be a positive integer');
  }
}

/** Return the new confirmation counts after one observed response on a named criterion. */
export function recordAttempt(counts, criterion, outcome, required) {
  checkRequired(required);
  const stored = counts[criterion];
  const previous = Number.isInteger(stored) ? Math.max(0, Math.min(required, stored)) : 0;
  switch (outcome) {
    case 'independent-correct':
      return { ...counts, [criterion]: Math.min(required, previous + 1) };
    case 'guided-correct':
      return counts;
    case 'incorrect':
      return { ...counts, [criterion]: Math.max(0, previous - 1) };
    default:
      throw new TypeError('Unknown learning outcome: ' + outcome);
  }
}

/** Completion requires independent confirmations for every criterion in the phase. */
export function hasMastered(criteria, counts, required) {
  checkRequired(required);
  return (
    criteria.length > 0 && criteria.every((id) => Number.isInteger(counts[id]) && counts[id] >= required)
  );
}

/** Rank review for one direction: attempts needing help or correction, unknowns, then clean history. */
export function reviewPriority(evidence) {
  const attempts = evidence?.attempts,
    clean = evidence?.clean;
  if (
    !Number.isInteger(attempts) ||
    attempts < 1 ||
    !Number.isInteger(clean) ||
    clean < 0 ||
    clean > attempts
  ) {
    return 1;
  }
  const misses = attempts - clean;
  return misses > 0 ? 2 + misses / (attempts + 1) : 1 / (attempts + 1);
}
