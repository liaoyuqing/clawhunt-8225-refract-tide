// Exact-step witness search used by audits and tests to prove that each rating tier
// (S, A, B) can really be reached in play, with no earlier win in the sequence.
import { compileLevel, createOrientations, rotateOne, simulateCompiled, periodOf } from './engine.js';

function encode(level, oris) {
  let code = 0;
  for (let i = 0; i < oris.length; i += 1) code = code * periodOf(level.optics[i].type) + oris[i];
  return code;
}

/**
 * Layered breadth-first search that refuses to continue past an all-lit board.
 * Returns the first legal move path of exactly `steps` turns whose final state wins,
 * or null when no such first win exists. `path` holds optic indices.
 */
export function findWinAtExactSteps(level, steps) {
  if (!Number.isInteger(steps) || steps < 1) return null;
  const compiled = compileLevel(level);
  const startOris = createOrientations(level);
  if (simulateCompiled(compiled, startOris, { trace: false }).allLit) return null;
  let layer = new Map([[encode(level, startOris), { oris: startOris, path: [] }]]);
  for (let depth = 1; depth <= steps; depth += 1) {
    const next = new Map();
    for (const node of layer.values()) {
      for (let i = 0; i < level.optics.length; i += 1) {
        const oris = rotateOne(level, node.oris, i);
        const key = encode(level, oris);
        if (next.has(key)) continue;
        const path = [...node.path, i];
        const sim = simulateCompiled(compiled, oris, { trace: false });
        if (sim.allLit) {
          if (depth === steps) return { steps, path, oris, litCount: sim.litCount, total: sim.total };
          continue; // the game stops at the first win; do not search past it
        }
        next.set(key, { oris, path });
      }
    }
    layer = next;
    if (layer.size === 0) return null;
  }
  return null;
}

/** One legal first-win sequence for each of the three rating tiers, in S, A, B order. */
export function ratingWitnesses(level) {
  return {
    sMax: findWinAtExactSteps(level, level.rating.sMax),
    aMax: findWinAtExactSteps(level, level.rating.aMax),
    tideLimit: findWinAtExactSteps(level, level.tideLimit),
  };
}
