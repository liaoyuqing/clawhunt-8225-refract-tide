import { describe, it, expect } from 'vitest';
import {
  COLORS, COLOR_NAMES, DIR_LIST, periodOf, reflectDir, branchDir,
  createOrientations, rotateOne, compileLevel, simulate, simulateCompiled, TYPE,
} from '../../03-game/src/game/engine.js';

function tiny(partial) {
  return { id: 'tiny', size: 5, tideLimit: 99, par: 1, rating: { sMax: 1, aMax: 2 }, sources: [], beacons: [], rocks: [], optics: [], ...partial };
}

describe('engine: colour and direction helpers', () => {
  it('reflects every direction with both mirror orientations and is an involution', () => {
    expect([0, 1, 2, 3].map((d) => reflectDir(d, 0))).toEqual([3, 2, 1, 0]);
    expect([0, 1, 2, 3].map((d) => reflectDir(d, 1))).toEqual([1, 0, 3, 2]);
    for (let d = 0; d < 4; d += 1) {
      expect(reflectDir(reflectDir(d, 0), 0)).toBe(d);
      expect(reflectDir(reflectDir(d, 1), 1)).toBe(d);
    }
  });

  it('turns the prism branch right, back, left and straight as its orientation advances', () => {
    for (let d = 0; d < 4; d += 1) {
      expect([0, 1, 2, 3].map((ori) => branchDir(d, ori))).toEqual([1, 2, 3, 0].map((turn) => (d + turn) & 3));
      expect(branchDir(d, 3)).toBe(d);
    }
  });

  it('creates orientations from initials and rotates in place immutably', () => {
    const level = tiny({ optics: [
      { c: 0, r: 0, type: 'mirror', initial: 1 },
      { c: 1, r: 0, type: 'prism', initial: 3 },
    ] });
    expect(periodOf('mirror')).toBe(2);
    expect(periodOf('prism')).toBe(4);
    const oris = createOrientations(level);
    expect(oris).toEqual([1, 3]);
    const afterMirror = rotateOne(level, oris, 0);
    expect(afterMirror).toEqual([0, 3]);
    expect(oris).toEqual([1, 3]);
    const afterPrism = rotateOne(level, oris, 1);
    expect(afterPrism).toEqual([1, 0]);
    let current = oris;
    for (let i = 0; i < 4; i += 1) current = rotateOne(level, current, 1);
    expect(current).toEqual(oris);
    expect(() => rotateOne(level, oris, -1)).toThrow(/Unknown optic/);
    expect(() => rotateOne(level, oris, 2)).toThrow(/Unknown optic/);
  });
});

describe('engine: propagation and absorption', () => {
  it('routes a beam through a / mirror and lights a matching beacon', () => {
    const level = tiny({
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      optics: [{ c: 2, r: 2, type: 'mirror', initial: 0 }],
      beacons: [{ c: 2, r: 0, color: 'R' }],
    });
    const won = simulate(level, [0]);
    expect(won.allLit).toBe(true);
    expect(won.litCount).toBe(1);
    expect(won.lit).toEqual(new Uint8Array([1]));
    expect(won.edges.some((e) => e.c === 2 && e.r === 2 && e.dir === 'N' && e.color === 'R')).toBe(true);
    const lost = simulate(level, [1]);
    expect(lost.allLit).toBe(false);
    expect(lost.litCount).toBe(0);
    expect(lost.edges.some((e) => e.c === 2 && e.r === 2 && e.dir === 'N')).toBe(false);
    expect(rotateOne(level, [1], 0)).toEqual([0]);
  });

  it('never lights a beacon with the wrong colour', () => {
    const level = tiny({
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      optics: [{ c: 2, r: 2, type: 'mirror', initial: 0 }],
      beacons: [{ c: 2, r: 0, color: 'G' }],
    });
    const sim = simulate(level, [0]);
    expect(sim.litCount).toBe(0);
    expect(sim.allLit).toBe(false);
    expect(sim.edges.some((e) => e.c === 2 && e.r === 2 && e.dir === 'N')).toBe(true);
  });

  it('stops a beam at a rock before it can reach a beacon', () => {
    const level = tiny({
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      rocks: [[2, 2]],
      beacons: [{ c: 4, r: 2, color: 'R' }],
    });
    expect(simulate(level, []).litCount).toBe(0);
    expect(level.rocks).toEqual([[2, 2]]);
    const open = tiny({ ...level, rocks: [] });
    expect(simulate(open, []).litCount).toBe(1);
  });

  it('lets a source absorb another beam that runs into it', () => {
    const level = tiny({
      sources: [
        { c: 0, r: 2, color: 'R', dir: 'E' },
        { c: 2, r: 2, color: 'G', dir: 'N' },
      ],
      beacons: [{ c: 4, r: 2, color: 'R' }],
    });
    expect(simulate(level, []).litCount).toBe(0);
    const compiled = compileLevel(level);
    expect(compiled.type[2 * 5 + 2]).toBe(TYPE.SOURCE);
  });
});

describe('engine: prism optics', () => {
  it('sends the prism branch right at orientation 0 and suppresses it at orientation 3', () => {
    const level = tiny({
      size: 7,
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      optics: [{ c: 3, r: 2, type: 'prism', initial: 0 }],
      beacons: [{ c: 6, r: 2, color: 'R' }, { c: 3, r: 5, color: 'R' }],
    });
    const split = simulate(level, [0]);
    expect(split.lit).toEqual(new Uint8Array([1, 1]));
    expect(split.litCount).toBe(2);
    expect(split.edges.filter((e) => e.c === 3 && e.r === 2).map((e) => e.dir).sort()).toEqual(['E', 'S']);
    const straightOnly = simulate(level, [3]);
    expect(straightOnly.lit).toEqual(new Uint8Array([1, 0]));
    expect(straightOnly.edges.filter((e) => e.c === 3 && e.r === 2).map((e) => e.dir)).toEqual(['E']);
  });

  it('sends the branch back at orientation 1 and left at orientation 2 while the main beam continues', () => {
    const level = tiny({
      size: 7,
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      optics: [{ c: 3, r: 2, type: 'prism', initial: 0 }],
      beacons: [{ c: 6, r: 2, color: 'R' }, { c: 3, r: 0, color: 'R' }],
    });
    const left = simulate(level, [2]);
    expect(left.lit).toEqual(new Uint8Array([1, 1]));
    expect(left.litCount).toBe(2);
    expect(left.edges.filter((e) => e.c === 3 && e.r === 2).map((e) => e.dir).sort()).toEqual(['E', 'N']);
    // A back-turned branch retraces the incoming ray and is absorbed by its own source,
    // so only the straight beacon is lit; the trace still shows the W branch edge.
    const back = simulate(level, [1]);
    expect(back.lit).toEqual(new Uint8Array([1, 0]));
    expect(back.litCount).toBe(1);
    expect(back.edges.filter((e) => e.c === 3 && e.r === 2).map((e) => e.dir).sort()).toEqual(['E', 'W']);
    expect(back.edges.some((e) => e.c === 1 && e.r === 2 && e.dir === 'W')).toBe(true);
  });

  it('terminates safely on a closed mirror loop that re-enters a splitting prism', () => {
    const level = tiny({
      sources: [{ c: 0, r: 2, color: 'R', dir: 'E' }],
      optics: [
        { c: 1, r: 2, type: 'prism', initial: 2 },
        { c: 2, r: 2, type: 'mirror', initial: 0 },
        { c: 2, r: 1, type: 'mirror', initial: 1 },
        { c: 1, r: 1, type: 'mirror', initial: 0 },
      ],
      beacons: [{ c: 4, r: 4, color: 'R' }],
    });
    const oris = createOrientations(level);
    const sim = simulate(level, oris);
    expect(sim.litCount).toBe(0);
    expect(sim.allLit).toBe(false);
    expect(sim.edges.length).toBeLessThan(60);
    const compiled = compileLevel(level);
    const silent = simulateCompiled(compiled, oris, { trace: false });
    expect(silent.edges).toBeNull();
    expect(silent.litCount).toBe(0);
  });
});

describe('engine: identity metadata', () => {
  it('keeps the three colours and four directions in a stable order', () => {
    expect(COLORS).toEqual(['R', 'G', 'B']);
    expect(COLOR_NAMES).toEqual({ R: '红', G: '绿', B: '蓝' });
    expect(DIR_LIST).toEqual(['E', 'S', 'W', 'N']);
  });
});
