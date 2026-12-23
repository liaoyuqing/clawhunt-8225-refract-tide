// Refract Tide - deterministic light engine (pure ES module, no DOM).
export const COLORS = ['R', 'G', 'B'];
export const COLOR_NAMES = { R: '红', G: '绿', B: '蓝' };
export const DIR_LIST = ['E', 'S', 'W', 'N'];
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];
export const TYPE = { EMPTY: 0, ROCK: 1, SOURCE: 2, BEACON: 3, MIRROR: 4, PRISM: 5 };

export function periodOf(type) {
  return type === 'prism' ? 4 : 2;
}

/** Mirror: orientation 0 is '/', orientation 1 is '\\'. Prism: 0..3 clockwise steps. */
export function reflectDir(dirIndex, ori) {
  return ori === 0 ? (3 - dirIndex + 4) & 3 : (1 - dirIndex + 4) & 3;
}

export function branchDir(dirIndex, ori) {
  return (dirIndex + 1 + (ori & 3)) & 3;
}

export function createOrientations(level) {
  return level.optics.map((o) => o.initial % periodOf(o.type));
}

export function rotateOne(level, oris, opticIndex) {
  const next = oris.slice();
  const optic = level.optics[opticIndex];
  if (!optic) throw new Error('Unknown optic index: ' + opticIndex);
  next[opticIndex] = (next[opticIndex] + 1) % periodOf(optic.type);
  return next;
}

export function compileLevel(level) {
  const n = level.size;
  const total = n * n;
  const type = new Uint8Array(total);
  const colorCode = new Uint8Array(total);
  const opticAt = new Int16Array(total).fill(-1);
  const beaconAt = new Int16Array(total).fill(-1);
  const code = { R: 1, G: 2, B: 3 };
  const at = (c, r) => r * n + c;
  for (const [c, r] of level.rocks || []) {
    type[at(c, r)] = TYPE.ROCK;
  }
  const sources = [];
  for (const s of level.sources) {
    const i = at(s.c, s.r);
    type[i] = TYPE.SOURCE;
    colorCode[i] = code[s.color];
    sources.push({ idx: i, dir: DIR_LIST.indexOf(s.dir), ci: colorIndex(s.color) });
  }
  const beacons = [];
  for (const b of level.beacons) {
    const i = at(b.c, b.r);
    type[i] = TYPE.BEACON;
    colorCode[i] = code[b.color];
    beaconAt[i] = beacons.length;
    beacons.push({ ...b, index: i });
  }
  const optics = [];
  for (const o of level.optics) {
    const i = at(o.c, o.r);
    type[i] = o.type === 'prism' ? TYPE.PRISM : TYPE.MIRROR;
    opticAt[i] = optics.length;
    optics.push({ ...o, index: i });
  }
  return { size: n, type, colorCode, opticAt, beaconAt, beacons, optics, sources, periods: optics.map((o) => periodOf(o.type)) };
}

function colorIndex(color) {
  return color === 'R' ? 0 : color === 'G' ? 1 : 2;
}

/**
 * Trace every beam. Beacons absorb light: they light up only when the arriving
 * colour matches, otherwise the beam dies there. Rocks and sources absorb beams.
 * A prism lets the beam continue straight and emits one extra same-colour branch.
 * Loop protection: an edge state (cell, direction, colour) is processed once.
 * @returns {{lit: Uint8Array, litCells: number[], litCount: number, total: number, allLit: boolean, edges: Array|null}}
 */
export function simulateCompiled(compiled, oris, opts = {}) {
  const trace = opts.trace !== false;
  const { size: n, type, colorCode, opticAt, beaconAt, beacons, sources } = compiled;
  const lit = new Uint8Array(beacons.length);
  const edges = trace ? [] : null;
  const visited = new Set();
  const stack = [];
  for (const s of sources) stack.push(s);
  while (stack.length) {
    let { idx: startIdx, dir: startDir, ci: startCi } = stack.pop();
    let idx = startIdx;
    let dir = startDir;
    const ci = startCi;
    for (;;) {
      const key = (idx << 4) | (dir << 2) | ci;
      if (visited.has(key)) break;
      visited.add(key);
      const cc = idx % n;
      const rr = (idx - cc) / n;
      const nc = cc + DX[dir];
      const nr = rr + DY[dir];
      const outside = nc < 0 || nr < 0 || nc >= n || nr >= n;
      if (trace) edges.push({ c: cc, r: rr, dir: DIR_LIST[dir], color: COLORS[ci], out: outside });
      if (outside) break;
      const ni = nr * n + nc;
      const t = type[ni];
      if (t === TYPE.ROCK || t === TYPE.SOURCE) break;
      if (t === TYPE.BEACON) {
        const bi = beaconAt[ni];
        if (colorCode[ni] === ci + 1) lit[bi] = 1;
        break;
      }
      if (t === TYPE.MIRROR) {
        const oi = opticAt[ni];
        const ori = oris[oi] & 1;
        dir = reflectDir(dir, ori);
        idx = ni;
        continue;
      }
      if (t === TYPE.PRISM) {
        const oi = opticAt[ni];
        const ori = oris[oi] & 3;
        const br = branchDir(dir, ori);
        if (br !== dir && !(visited.has((ni << 4) | (br << 2) | ci))) {
          stack.push({ idx: ni, dir: br, ci });
        }
        idx = ni;
        continue;
      }
      idx = ni;
    }
  }
  let litCount = 0;
  const litCells = [];
  for (let i = 0; i < beacons.length; i += 1) {
    if (lit[i]) { litCount += 1; litCells.push(beacons[i].index); }
  }
  return { lit, litCells, litCount, total: beacons.length, allLit: litCount === beacons.length, edges };
}

export function simulate(level, oris, opts = {}) {
  const compiled = compileLevel(level);
  return simulateCompiled(compiled, oris, opts);
}
