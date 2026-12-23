import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { solve } from '../../03-game/src/game/solver.js';
import { ratingWitnesses } from '../../03-game/src/game/witness.js';
import { ratingFor, isRating } from '../../03-game/src/game/scoring.js';
import { compileLevel, createOrientations, periodOf, rotateOne, simulateCompiled, COLORS, DIR_LIST } from '../../03-game/src/game/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const pack = readJson('03-game/src/data/levels.json');
const materialsPack = readJson('02-materials/levels.json');
const EXPECTED_IDS = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '3-4'];
const SIZE_BY_CHAPTER = { shallow: 9, strait: 10, abyss: 11 };

function replay(level, path) {
  const compiled = compileLevel(level);
  let oris = createOrientations(level);
  const initial = simulateCompiled(compiled, oris, { trace: false });
  let sim = initial;
  let wonEarlier = false;
  for (const index of path) {
    oris = rotateOne(level, oris, index);
    sim = simulateCompiled(compiled, oris, { trace: false });
  }
  // Intermediate wins are checked separately because the caller may need snapshots.
  return { oris, sim, initial };
}

describe('level pack: authored content', () => {
  it('has three chapters, twelve ordered levels, the 9/10/11 sizes and complete cell data', () => {
    expect(pack.version).toBe(1);
    expect(pack.title).toBe('折光潮汐');
    expect(pack.chapters.map((c) => c.id)).toEqual(['shallow', 'strait', 'abyss']);
    expect(pack.chapters.map((c) => c.name)).toEqual(['浅湾', '海峡', '深渊']);
    expect(pack.levels).toHaveLength(12);
    expect(pack.levels.map((l) => l.id)).toEqual(EXPECTED_IDS);
    expect(pack.levels.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const level of pack.levels) {
      expect(SIZE_BY_CHAPTER[level.chapter]).toBe(level.size);
      expect(pack.chapters.map((c) => c.id)).toContain(level.chapter);
      expect(level.sources.map((s) => s.color).sort()).toEqual([...COLORS].sort());
      for (const s of level.sources) expect(DIR_LIST).toContain(s.dir);
      expect(level.beacons.length).toBeGreaterThanOrEqual(3);
      expect(level.beacons.length).toBeLessThanOrEqual(6);
      expect(level.beacons.length).toBeGreaterThanOrEqual(level.sources.length);
      expect(level.optics.length).toBeGreaterThanOrEqual(3);
      expect(level.sMax).toBeUndefined();
      expect(level.rating).toEqual({ sMax: level.par, aMax: level.par + 2 });
      expect(level.tideLimit).toBe(level.par + 4);
      expect(level.par).toBeGreaterThanOrEqual(1);
      const occupied = new Set();
      const claim = (c, r) => {
        expect(Number.isInteger(c)).toBe(true);
        expect(Number.isInteger(r)).toBe(true);
        expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(level.size);
        expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(level.size);
        expect(occupied.has(`${c},${r}`)).toBe(false);
        occupied.add(`${c},${r}`);
      };
      level.sources.forEach((s) => claim(s.c, s.r));
      level.beacons.forEach((b) => { claim(b.c, b.r); expect(COLORS).toContain(b.color); });
      (level.rocks || []).forEach(([c, r]) => claim(c, r));
      (level.optics || []).forEach((o) => {
        claim(o.c, o.r);
        expect(['mirror', 'prism']).toContain(o.type);
        expect(Number.isInteger(o.initial)).toBe(true);
        expect(o.initial).toBeGreaterThanOrEqual(0);
        expect(o.initial).toBeLessThan(periodOf(o.type));
      });
      expect(level.design.mirrors).toBe(level.optics.filter((o) => o.type === 'mirror').length);
      expect(level.design.prisms).toBe(level.optics.filter((o) => o.type === 'prism').length);
      expect(level.design.mirrors + level.design.prisms).toBe(level.optics.length);
      expect(level.intro.length).toBeGreaterThan(8);
      expect(level.name.length).toBeGreaterThan(1);
      expect(pack.levels.filter((l) => l.chapter === level.chapter)).toHaveLength(4);
    }
    expect(pack.levels.slice(0, 3).every((l) => l.optics.every((o) => o.type === 'mirror'))).toBe(true);
    expect(pack.levels[3].optics.some((o) => o.type === 'prism')).toBe(true);
  });

  it('keeps every board layout unique across the twelve levels', () => {
    const signatures = pack.levels.map((l) => JSON.stringify({ size: l.size, sources: l.sources, beacons: l.beacons, rocks: l.rocks, optics: l.optics.map((o) => [o.c, o.r, o.type]) }));
    expect(new Set(signatures).size).toBe(12);
  });

  it('ships identical level data to the game and to the materials folder', () => {
    expect(materialsPack).toEqual(pack);
    const rawGame = fs.readFileSync(path.join(ROOT, '03-game/src/data/levels.json'), 'utf8');
    const rawMaterials = fs.readFileSync(path.join(ROOT, '02-materials/levels.json'), 'utf8');
    expect(rawGame).toBe(rawMaterials);
  });

  it('pins the BFS par and path for every level and the replayed path wins at the final step', () => {
    for (const level of pack.levels) {
      const result = solve(level, { withPath: true, maxStates: 400000 });
      expect(result.solvable, level.id).toBe(true);
      expect(result.truncated, level.id).toBe(false);
      expect(result.par, level.id).toBe(level.par);
      expect(result.path, level.id).toHaveLength(level.par);
      expect(result.explored, level.id).toBeGreaterThan(0);
      const compiled = compileLevel(level);
      let oris = createOrientations(level);
      expect(simulateCompiled(compiled, oris, { trace: false }).allLit, level.id + ' initial').toBe(false);
      result.path.forEach((index, step) => {
        oris = rotateOne(level, oris, index);
        const sim = simulateCompiled(compiled, oris, { trace: false });
        if (step < result.path.length - 1) expect(sim.allLit, `${level.id} step ${step + 1}`).toBe(false);
        else expect(sim.allLit, level.id + ' final').toBe(true);
      });
      expect(ratingFor(level, result.path.length), level.id).toBe('S');
    }
  });

  it('is corroborated by independent brute-force enumeration of the shortest possible win', () => {
    for (const level of pack.levels) {
      const compiled = compileLevel(level);
      const initial = createOrientations(level);
      const periods = level.optics.map((o) => periodOf(o.type));
      let best = Infinity;
      const oris = new Array(periods.length).fill(0);
      function walk(pos, cost) {
        if (cost >= best) return;
        if (pos === periods.length) {
          if (simulateCompiled(compiled, oris, { trace: false }).allLit) best = cost;
          return;
        }
        for (let v = 0; v < periods[pos]; v += 1) {
          oris[pos] = v;
          const turns = (v - initial[pos] + periods[pos]) % periods[pos];
          walk(pos + 1, cost + turns);
        }
      }
      walk(0, 0);
      expect(best, level.id).toBe(level.par);
    }
  });

  it('proves that a legal first win exists at each of the S, A and B thresholds', () => {
    for (const level of pack.levels) {
      const tiers = ratingWitnesses(level);
      const compiled = compileLevel(level);
      const expected = [
        ['sMax', level.rating.sMax, 'S'],
        ['aMax', level.rating.aMax, 'A'],
        ['tideLimit', level.tideLimit, 'B'],
      ];
      for (const [key, steps, letter] of expected) {
        const witness = tiers[key];
        expect(witness, `${level.id} ${key}`).not.toBeNull();
        expect(witness.path, `${level.id} ${key}`).toHaveLength(steps);
        expect(steps, `${level.id} ${key}`).toBeLessThanOrEqual(level.tideLimit);
        let oris = createOrientations(level);
        witness.path.forEach((index, step) => {
          oris = rotateOne(level, oris, index);
          const sim = simulateCompiled(compiled, oris, { trace: false });
          if (step < witness.path.length - 1) expect(sim.allLit, `${level.id} ${key} step ${step + 1}`).toBe(false);
          else expect(sim.allLit, `${level.id} ${key} final`).toBe(true);
        });
        expect(ratingFor(level, steps), `${level.id} ${key}`).toBe(letter);
        expect(isRating(letter)).toBe(true);
      }
    }
  });
});
