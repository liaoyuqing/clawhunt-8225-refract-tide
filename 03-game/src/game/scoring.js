// Score and rating rules, shared by the HUD, the solver audits and the tests.
export const RATING_ORDER = { B: 1, A: 2, S: 3 };

export function liveScore(level, { litCount, used, undoCount }) {
  return 100 * litCount + 20 * Math.max(0, level.tideLimit - used) - 5 * undoCount;
}

/** S: at most par; A: at most aMax; B: any other win inside the tide limit. */
export function ratingFor(level, used) {
  if (used <= level.rating.sMax) return 'S';
  if (used <= level.rating.aMax) return 'A';
  return 'B';
}

export function betterRating(a, b) {
  return (RATING_ORDER[a] || 0) > (RATING_ORDER[b] || 0) ? a : b;
}

export function isRating(value) {
  return value === 'S' || value === 'A' || value === 'B';
}
