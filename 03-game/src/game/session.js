// Pure game-session transitions: rotation, undo, restart, load validation.
import { compileLevel, createOrientations, periodOf, rotateOne, simulateCompiled } from './engine.js';
import { liveScore, ratingFor } from './scoring.js';

export function createSession(level) {
  const orientations = createOrientations(level);
  const sim = simulateCompiled(compileLevel(level), orientations, { trace: false });
  return {
    levelId: level.id,
    orientations,
    used: 0,
    undoCount: 0,
    undoStack: [],
    status: 'playing',
    rating: null,
    score: liveScore(level, { litCount: sim.litCount, used: 0, undoCount: 0 }),
  };
}

function finish(level, base, compiled) {
  const sim = simulateCompiled(compiled, base.orientations, { trace: false });
  let status = 'playing';
  if (sim.allLit) status = 'won';
  else if (base.used >= level.tideLimit) status = 'failed';
  const rating = status === 'won' ? ratingFor(level, base.used) : null;
  const score = liveScore(level, { litCount: sim.litCount, used: base.used, undoCount: base.undoCount });
  return { session: { ...base, status, rating, score }, sim };
}

export function rotateAt(level, current, opticIndex, compiled = compileLevel(level)) {
  if (current.status !== 'playing') return { changed: false, reason: current.status, session: current };
  if (!Number.isInteger(opticIndex) || opticIndex < 0 || opticIndex >= level.optics.length) {
    return { changed: false, reason: 'not-optic', session: current };
  }
  const base = {
    ...current,
    orientations: rotateOne(level, current.orientations, opticIndex),
    used: current.used + 1,
    undoStack: [...current.undoStack, opticIndex],
  };
  return { changed: true, ...finish(level, base, compiled) };
}

export function undoLast(level, current, compiled = compileLevel(level)) {
  if (current.status === 'won') return { changed: false, reason: 'won', session: current };
  if (!current.undoStack.length) return { changed: false, reason: 'empty', session: current };
  const undoStack = current.undoStack.slice();
  const opticIndex = undoStack.pop();
  const orientations = current.orientations.slice();
  const p = periodOf(level.optics[opticIndex].type);
  orientations[opticIndex] = (orientations[opticIndex] - 1 + p) % p;
  const base = {
    ...current,
    orientations,
    used: current.used - 1,
    undoCount: current.undoCount + 1,
    undoStack,
  };
  return { changed: true, ...finish(level, base, compiled) };
}

export function restartLevel(level) {
  return { changed: true, session: createSession(level), sim: simulateCompiled(compileLevel(level), createOrientations(level), { trace: false }) };
}

/** Validate a stored session and recompute its truthful status, rating and score. */
export function restoreSession(level, raw, compiled = compileLevel(level)) {
  if (!raw || typeof raw !== 'object' || raw.levelId !== level.id) return null;
  if (!Array.isArray(raw.orientations) || raw.orientations.length !== level.optics.length) return null;
  const orientations = [];
  for (let i = 0; i < level.optics.length; i += 1) {
    const p = periodOf(level.optics[i].type);
    const value = raw.orientations[i];
    if (!Number.isInteger(value) || value < 0 || value >= p) return null;
    orientations.push(value);
  }
  const used = raw.used;
  if (!Number.isInteger(used) || used < 0 || used > level.tideLimit) return null;
  const undoCount = raw.undoCount;
  if (!Number.isInteger(undoCount) || undoCount < 0) return null;
  if (!Array.isArray(raw.undoStack) || raw.undoStack.length !== used) return null;
  const undoStack = [];
  for (const index of raw.undoStack) {
    if (!Number.isInteger(index) || index < 0 || index >= level.optics.length) return null;
    undoStack.push(index);
  }
  // Replay the undo trail to make sure the orientation vector is consistent.
  const replayed = createOrientations(level);
  for (const index of undoStack) replayed[index] = (replayed[index] + 1) % periodOf(level.optics[index].type);
  if (replayed.some((value, i) => value !== orientations[i])) return null;
  const base = { levelId: level.id, orientations, used, undoCount, undoStack, status: 'playing', rating: null, score: 0 };
  return finish(level, base, compiled).session;
}