import { describe, it, expect } from 'vitest';
import { STORE_KEY, emptyStore, loadStore, saveStore, memoryBacking } from '../../03-game/src/game/storage.js';

function validStore() {
  return {
    version: 1,
    best: { '1-1': { rating: 'S', score: 380, steps: 3 }, '1-2': { rating: 'A', score: 330, steps: 6 } },
    sessions: {
      '1-2': { levelId: '1-2', orientations: [0, 1, 0, 1], used: 2, undoCount: 1, undoStack: [0, 1] },
    },
    lastLevelId: '1-2',
    muted: true,
  };
}

describe('storage: namespaced persistence', () => {
  it('starts empty with the versioned shape and the documented key', () => {
    expect(STORE_KEY).toBe('refract-tide:v1');
    expect(emptyStore()).toEqual({ version: 1, best: {}, sessions: {}, lastLevelId: null, muted: false });
    const backing = memoryBacking();
    expect(loadStore(backing)).toEqual(emptyStore());
    backing.setItem('other-key', 'value');
    expect(backing.keys()).toEqual(['other-key']);
    expect(loadStore(backing).best).toEqual({});
  });

  it('round-trips best results, in-progress sessions, last level and mute flag', () => {
    const backing = memoryBacking();
    const store = validStore();
    expect(saveStore(backing, store)).toBe(true);
    expect(backing.getItem(STORE_KEY)).toContain('"version":1');
    const loaded = loadStore(backing);
    expect(loaded).toEqual(store);
    expect(loaded.sessions['1-2'].orientations).not.toBe(store.sessions['1-2'].orientations);
  });

  it('falls back to empty state for missing, corrupt or unknown-version data', () => {
    expect(loadStore(memoryBacking({ [STORE_KEY]: '{broken json' }))).toEqual(emptyStore());
    expect(loadStore(memoryBacking({ [STORE_KEY]: JSON.stringify({ version: 2, best: {}, muted: 'yes' }) }))).toEqual(emptyStore());
    expect(loadStore(null)).toEqual(emptyStore());
  });

  it('drops invalid records while keeping sanitised valid ones', () => {
    const raw = {
      version: 1,
      best: {
        good: { rating: 'A', score: 330, steps: 5 },
        wrongRating: { rating: 'Z', score: 330, steps: 5 },
        wrongScore: { rating: 'S', score: '330', steps: 5 },
        fractionalSteps: { rating: 'S', score: 330, steps: 5.5 },
      },
      sessions: {
        good: { levelId: 'good', orientations: [1, 0], used: 1, undoCount: 0, undoStack: [0] },
        notObject: 'discard-me',
      },
      lastLevelId: 42,
      muted: 'louder',
    };
    const loaded = loadStore(memoryBacking({ [STORE_KEY]: JSON.stringify(raw) }));
    expect(loaded.best).toEqual({ good: { rating: 'A', score: 330, steps: 5 } });
    expect(Object.keys(loaded.sessions)).toEqual(['good']);
    expect(loaded.sessions.good).toEqual(raw.sessions.good);
    expect(loaded.lastLevelId).toBeNull();
    expect(loaded.muted).toBe(false);
  });

  it('reports storage failures instead of crashing the game', () => {
    const failingRead = { getItem() { throw new Error('blocked'); } };
    expect(loadStore(failingRead)).toEqual(emptyStore());
    const failingWrite = { setItem() { throw new Error('quota'); } };
    expect(saveStore(failingWrite, emptyStore())).toBe(false);
    expect(saveStore(null, emptyStore())).toBe(false);
  });
});
