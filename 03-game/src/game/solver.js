// Breadth-first solver over all orientation states (mixed-radix encoding).
import { compileLevel, createOrientations, simulateCompiled, periodOf } from './engine.js';

export function stateSpaceSize(level) {
  return level.optics.reduce((acc, o) => acc * periodOf(o.type), 1);
}

export function encodeOrientations(level, oris) {
  let state = 0;
  let mult = 1;
  for (let i = 0; i < level.optics.length; i += 1) {
    state += oris[i] * mult;
    mult *= periodOf(level.optics[i].type);
  }
  return state;
}

export function decodeState(level, state) {
  const oris = [];
  for (let i = 0; i < level.optics.length; i += 1) {
    const p = periodOf(level.optics[i].type);
    oris.push(state % p);
    state = Math.floor(state / p);
  }
  return oris;
}

/**
 * Find the minimum number of clockwise quarter-turns that lights every beacon.
 * Returns { solvable, par, explored, truncated, path }. path is a list of optic
 * indices, possibly repeating an index for several clockwise turns.
 */
export function solve(level, opts = {}) {
  const maxStates = opts.maxStates || 600000;
  const compiled = compileLevel(level);
  const periods = compiled.periods;
  const initial = createOrientations(level);
  const mult = [];
  let total = 1;
  for (let i = 0; i < periods.length; i += 1) {
    mult[i] = total;
    total *= periods[i];
  }
  if (total > maxStates) {
    return { solvable: false, par: null, explored: 0, truncated: true, path: null, stateSpace: total };
  }
  const dist = new Int32Array(total).fill(-1);
  const parent = new Int32Array(total).fill(-1);
  const parentMove = new Int16Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  let start = 0;
  for (let i = 0; i < periods.length; i += 1) start += initial[i] * mult[i];
  dist[start] = 0;
  queue[tail] = start;
  tail += 1;
  let explored = 0;
  const oris = new Array(periods.length).fill(0);
  while (head < tail) {
    const state = queue[head];
    head += 1;
    explored += 1;
    let s = state;
    for (let i = 0; i < periods.length; i += 1) {
      oris[i] = s % periods[i];
      s = Math.floor(s / periods[i]);
    }
    const sim = simulateCompiled(compiled, oris, { trace: false });
    if (sim.allLit) {
      let path = null;
      if (opts.withPath) {
        path = [];
        let cursor = state;
        while (cursor !== start) {
          path.push(parentMove[cursor]);
          cursor = parent[cursor];
        }
        path.reverse();
      }
      return { solvable: true, par: dist[state], explored, truncated: false, path, stateSpace: total };
    }
    for (let i = 0; i < periods.length; i += 1) {
      const next = oris[i] + 1 < periods[i] ? state + mult[i] : state - (periods[i] - 1) * mult[i];
      if (dist[next] === -1) {
        dist[next] = dist[state] + 1;
        parent[next] = state;
        parentMove[next] = i;
        queue[tail] = next;
        tail += 1;
      }
    }
  }
  return { solvable: false, par: null, explored, truncated: false, path: null, stateSpace: total };
}
