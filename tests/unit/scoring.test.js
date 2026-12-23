import { describe, it, expect } from 'vitest';
import { RATING_ORDER, liveScore, ratingFor, betterRating, isRating } from '../../03-game/src/game/scoring.js';

describe('scoring: live score', () => {
  it('computes 100 per lit beacon, 20 per remaining tide and -5 per undo', () => {
    const level = { tideLimit: 7 };
    expect(liveScore(level, { litCount: 2, used: 3, undoCount: 1 })).toBe(200 + 80 - 5);
    expect(liveScore(level, { litCount: 0, used: 0, undoCount: 0 })).toBe(140);
    expect(liveScore(level, { litCount: 3, used: 5, undoCount: 4 })).toBe(300 + 40 - 20);
  });

  it('clamps spent tide at zero so the score never rewards overspending', () => {
    const level = { tideLimit: 7 };
    expect(liveScore(level, { litCount: 1, used: 9, undoCount: 2 })).toBe(100 - 10);
  });
});

describe('scoring: ratings', () => {
  it('returns S through sMax, A through aMax and B for any other funded win', () => {
    const level = { rating: { sMax: 3, aMax: 5 } };
    expect([0, 1, 2, 3].map((used) => ratingFor(level, used))).toEqual(['S', 'S', 'S', 'S']);
    expect([4, 5].map((used) => ratingFor(level, used))).toEqual(['A', 'A']);
    expect([6, 7, 12].map((used) => ratingFor(level, used))).toEqual(['B', 'B', 'B']);
  });

  it('orders ratings and validates rating letters', () => {
    expect(RATING_ORDER).toEqual({ B: 1, A: 2, S: 3 });
    expect(betterRating('B', 'A')).toBe('A');
    expect(betterRating('A', 'B')).toBe('A');
    expect(betterRating('A', 'S')).toBe('S');
    expect(betterRating('S', 'S')).toBe('S');
    expect(isRating('S')).toBe(true);
    expect(isRating('A')).toBe(true);
    expect(isRating('B')).toBe(true);
    expect(isRating('C')).toBe(false);
    expect(isRating(undefined)).toBe(false);
  });
});
