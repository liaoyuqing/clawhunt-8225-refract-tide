import { describe, it, expect } from 'vitest';
import { compileLevel, simulateCompiled } from '../../03-game/src/game/engine.js';
import { createSession, rotateAt, undoLast, restartLevel, restoreSession } from '../../03-game/src/game/session.js';

function winLevel() {
  return {
    id: 'win', size: 3, tideLimit: 3, par: 1, rating: { sMax: 1, aMax: 2 },
    sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
    beacons: [{ c: 1, r: 0, color: 'R' }],
    rocks: [],
    optics: [{ c: 1, r: 2, type: 'mirror', initial: 1 }],
  };
}

function failLevel() {
  return {
    id: 'fail', size: 3, tideLimit: 2, par: 1, rating: { sMax: 1, aMax: 2 },
    sources: [{ c: 0, r: 0, color: 'R', dir: 'E' }],
    beacons: [{ c: 2, r: 2, color: 'R' }],
    rocks: [[0, 1]],
    optics: [{ c: 1, r: 1, type: 'mirror', initial: 1 }],
  };
}

describe('session: start, rotate and finish', () => {
  it('creates an independent playing session with an honest starting score', () => {
    const level = winLevel();
    const a = createSession(level);
    const b = createSession(level);
    expect(a).toEqual({ levelId: 'win', orientations: [1], used: 0, undoCount: 0, undoStack: [], status: 'playing', rating: null, score: 60 });
    expect(a.orientations).not.toBe(b.orientations);
    expect(a.undoStack).not.toBe(b.undoStack);
    a.orientations[0] = 0;
    a.undoStack.push(0);
    expect(b.orientations).toEqual([1]);
    expect(b.undoStack).toEqual([]);
  });

  it('rotates an optic, spends tide, wins with the correct rating and never mutates the old session', () => {
    const level = winLevel();
    const start = createSession(level);
    const turn = rotateAt(level, start, 0);
    expect(turn.changed).toBe(true);
    expect(start).toEqual({ levelId: 'win', orientations: [1], used: 0, undoCount: 0, undoStack: [], status: 'playing', rating: null, score: 60 });
    expect(turn.session.orientations).toEqual([0]);
    expect(turn.session.used).toBe(1);
    expect(turn.session.undoStack).toEqual([0]);
    expect(turn.session.status).toBe('won');
    expect(turn.session.rating).toBe('S');
    expect(turn.session.score).toBe(140);
    expect(turn.sim.allLit).toBe(true);
    expect(Array.from(turn.sim.lit)).toEqual([1]);
    const afterWin = rotateAt(level, turn.session, 0);
    expect(afterWin.changed).toBe(false);
    expect(afterWin.reason).toBe('won');
    expect(afterWin.session).toBe(turn.session);
    const undoAfterWin = undoLast(level, turn.session);
    expect(undoAfterWin.changed).toBe(false);
    expect(undoAfterWin.reason).toBe('won');
    expect(undoLast(level, start)).toMatchObject({ changed: false, reason: 'empty' });
  });

  it('ignores non-optic or fractional targets without spending tide', () => {
    const level = winLevel();
    const start = createSession(level);
    for (const bad of [-1, 1, 0.5, '0', null]) {
      const res = rotateAt(level, start, bad);
      expect(res.changed).toBe(false);
      expect(res.reason).toBe('not-optic');
      expect(res.session).toBe(start);
    }
  });
});

describe('session: failure, undo and restart', () => {
  it('fails when tide is exhausted, then undo restores the turn and adds the undo penalty', () => {
    const level = failLevel();
    const start = createSession(level);
    expect(start.score).toBe(40);
    const first = rotateAt(level, start, 0);
    expect(first.session.status).toBe('playing');
    expect(first.session.used).toBe(1);
    expect(first.session.score).toBe(20);
    const second = rotateAt(level, first.session, 0);
    expect(second.session.status).toBe('failed');
    expect(second.session.rating).toBeNull();
    expect(second.session.used).toBe(2);
    expect(second.session.orientations).toEqual([1]);
    expect(second.session.score).toBe(0);
    expect(second.sim.litCount).toBe(0);
    const blocked = rotateAt(level, second.session, 0);
    expect(blocked.changed).toBe(false);
    expect(blocked.reason).toBe('failed');
    const undone = undoLast(level, second.session);
    expect(undone.changed).toBe(true);
    expect(undone.session.status).toBe('playing');
    expect(undone.session.used).toBe(1);
    expect(undone.session.undoCount).toBe(1);
    expect(undone.session.undoStack).toEqual([0]);
    expect(undone.session.orientations).toEqual([0]);
    expect(undone.session.score).toBe(20 - 5);
    const allBack = undoLast(level, undone.session);
    expect(allBack.changed).toBe(true);
    expect(allBack.session.used).toBe(0);
    expect(allBack.session.undoCount).toBe(2);
    expect(allBack.session.orientations).toEqual([1]);
    expect(allBack.session.undoStack).toEqual([]);
    expect(allBack.session.score).toBe(40 - 10);
    expect(undoLast(level, allBack.session).changed).toBe(false);
  });

  it('restarts to a pristine session regardless of previous failure or undo history', () => {
    const level = failLevel();
    const failed = rotateAt(level, rotateAt(level, createSession(level), 0).session, 0).session;
    const reset = restartLevel(level);
    expect(reset.changed).toBe(true);
    expect(reset.session).toEqual(createSession(level));
    expect(reset.sim.litCount).toBe(0);
    expect(reset.session).not.toBe(failed);
    expect(undoLast(level, reset.session).changed).toBe(false);
  });
});

describe('session: validating stored snapshots', () => {
  it('restores an in-progress snapshot and a failed snapshot faithfully', () => {
    const fail = failLevel();
    const first = rotateAt(fail, createSession(fail), 0).session;
    expect(first).toMatchObject({ status: 'playing', used: 1, undoCount: 0, orientations: [0], score: 20 });
    const restoredPlaying = restoreSession(fail, JSON.parse(JSON.stringify(first)));
    expect(restoredPlaying).toEqual(first);
    const failed = rotateAt(fail, first, 0).session;
    expect(failed.status).toBe('failed');
    const restoredFailed = restoreSession(fail, JSON.parse(JSON.stringify(failed)));
    expect(restoredFailed).toEqual(failed);
    expect(restoredFailed.rating).toBeNull();
    const undone = undoLast(fail, failed).session;
    expect(undone).toMatchObject({ status: 'playing', used: 1, undoCount: 1, orientations: [0], score: 15 });
    expect(restoreSession(fail, JSON.parse(JSON.stringify(undone)))).toEqual(undone);
  });

  it('recomputes a winning snapshot even when the stored status and score are missing or stale', () => {
    const level = winLevel();
    const won = rotateAt(level, createSession(level), 0).session;
    const raw = { levelId: 'win', orientations: [0], used: 1, undoCount: 0, undoStack: [0], status: 'playing', rating: null, score: 999999 };
    const restored = restoreSession(level, raw);
    expect(restored).toEqual(won);
    expect(restored.status).toBe('won');
    expect(restored.rating).toBe('S');
    expect(restored.score).toBe(140);
    const notActuallyWon = restoreSession(level, { levelId: 'win', orientations: [1], used: 0, undoCount: 0, undoStack: [], status: 'won', rating: 'S', score: 999 });
    expect(notActuallyWon.status).toBe('playing');
    expect(notActuallyWon.rating).toBeNull();
    expect(notActuallyWon.score).toBe(60);
  });

  it('rejects malformed, out-of-range, inconsistent or foreign snapshots without throwing', () => {
    const level = winLevel();
    // After two turns the single mirror is back in its starting (non-winning) orientation.
    const good = { levelId: 'win', orientations: [1], used: 2, undoCount: 0, undoStack: [0, 0] };
    const cases = [
      null, undefined, 'text', [], {},
      { ...good, levelId: 'other' },
      { ...good, orientations: undefined },
      { ...good, orientations: [1, 0] },
      { ...good, orientations: [0.5] },
      { ...good, orientations: [2] },
      { ...good, orientations: [-1] },
      { ...good, orientations: [0] },
      { ...good, used: 1.5 },
      { ...good, used: -1 },
      { ...good, used: 4 },
      { ...good, undoCount: -1 },
      { ...good, undoCount: 0.5 },
      { ...good, undoStack: 'bad' },
      { ...good, undoStack: [] },
      { ...good, undoStack: [0] },
      { ...good, undoStack: [0, 1] },
      { ...good, undoStack: [0, 0, 0] },
      { ...good, undoStack: [0, 0.5] },
    ];
    for (const raw of cases) {
      expect(() => restoreSession(level, raw)).not.toThrow();
      expect(restoreSession(level, raw)).toBeNull();
    }
    const compiled = compileLevel(level);
    const restored = restoreSession(level, { ...good, undoCount: 1 }, compiled);
    expect(restored).not.toBeNull();
    expect(restored.status).toBe('playing');
    expect(restored.undoCount).toBe(1);
    expect(restored.score).toBe(20 - 5);
    expect(simulateCompiled(compiled, restored.orientations, { trace: false }).allLit).toBe(false);
  });
});
