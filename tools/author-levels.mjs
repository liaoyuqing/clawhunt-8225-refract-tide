#!/usr/bin/env node
// Refract Tide level authoring tool.
// Each level is generated from an authored design seed: the script lays out
// three colour paths inside authored constraints, fills reefs, assigns initial
// optics, then proves the board with the breadth-first solver before writing
// levels.json to both 03-game/src/data and 02-materials.
// Usage: node tools/author-levels.mjs [--base 20261223] [--write] [--only 1-1]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIR_LIST, DX, DY, reflectDir, branchDir } from '../03-game/src/game/engine.js';
import { solve } from '../03-game/src/game/solver.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { EMPTY: 0, SOURCE: 1, BEACON: 2, MIRROR: 3, PRISM: 4 };

export const CHAPTERS = [
  { id: 'shallow', name: '浅湾', english: 'THE SHALLOWS', line: '初见潮光 · 镜与水的第一课', accent: '#7fe3c4' },
  { id: 'strait', name: '海峡', english: 'THE STRAITS', line: '分流与暗礁 · 棱镜开始说话', accent: '#ffd58a' },
  { id: 'abyss', name: '深渊', english: 'THE ABYSS', line: '灯阵与潮心 · 在余量耗尽前', accent: '#a9b8ff' },
];

// Authored constraints: size, optics to place, prisms, acceptable par window,
// tide slack, reef fraction, a seed offset and the writing that frames the level.
// A slack of 4 gives reachable tiers: S = par, A = par + 2, B = par + 4 (inside the tide limit).
export const BLUEPRINT = [
  { id: '1-1', chapter: 'shallow', name: '初光', size: 9, mirrors: 3, prisms: 0, parMin: 2, parMax: 4, slack: 4, rocks: 0.10, stop: 0.42, intro: '三束光第一次照进浅湾。把斜镜转到位，让红、绿、蓝各自找到灯标。', seedOffset: 1011 },
  { id: '1-2', chapter: 'shallow', name: '回声浅滩', size: 9, mirrors: 4, prisms: 0, parMin: 2, parMax: 4, slack: 4, rocks: 0.12, stop: 0.42, intro: '潮水退去，镜面留下回声。先看清光要拐几个弯，再落手。', seedOffset: 1023 },
  { id: '1-3', chapter: 'shallow', name: '交汇的水道', size: 9, mirrors: 5, prisms: 0, parMin: 3, parMax: 5, slack: 4, rocks: 0.13, stop: 0.40, intro: '三条光路在窄水道里擦肩而过。它们互不抵消，却共用同一份潮位。', seedOffset: 1037 },
  { id: '1-4', chapter: 'shallow', name: '棱镜初醒', size: 9, mirrors: 3, prisms: 1, parMin: 3, parMax: 6, slack: 4, rocks: 0.12, stop: 0.40, intro: '第一枚分束棱镜醒来：光会继续直行，也会从侧面分出一束同色支光。', seedOffset: 1049 },
  { id: '2-1', chapter: 'strait', name: '分流', size: 10, mirrors: 4, prisms: 1, parMin: 4, parMax: 6, slack: 4, rocks: 0.14, stop: 0.38, intro: '一枚棱镜不够，要让它朝向正确的侧面，才够点亮两座同色灯标。', seedOffset: 2053 },
  { id: '2-2', chapter: 'strait', name: '暗礁回廊', size: 10, mirrors: 5, prisms: 1, parMin: 5, parMax: 8, slack: 4, rocks: 0.20, stop: 0.38, intro: '黑色礁石吞没所有光。绕开它们，别让任何一束光半途熄灭。', seedOffset: 2069 },
  { id: '2-3', chapter: 'strait', name: '双潮闸', size: 10, mirrors: 4, prisms: 2, parMin: 5, parMax: 9, slack: 4, rocks: 0.15, stop: 0.36, intro: '两枚棱镜把海峡分成四道细流。预算只够你试错几步，想好再转。', seedOffset: 2081 },
  { id: '2-4', chapter: 'strait', name: '旋涡之眼', size: 10, mirrors: 6, prisms: 2, parMin: 7, parMax: 10, slack: 4, rocks: 0.18, stop: 0.36, intro: '光在镜阵里打转时，会让它安静停下。别把潮位浪费在循环上。', seedOffset: 2099 },
  { id: '3-1', chapter: 'abyss', name: '深潮之门', size: 11, mirrors: 6, prisms: 2, parMin: 7, parMax: 10, slack: 4, rocks: 0.16, stop: 0.35, intro: '十一格的海面，三色光与两枚棱镜。从这里开始，余量收紧。', seedOffset: 3109 },
  { id: '3-2', chapter: 'abyss', name: '镜廊回响', size: 11, mirrors: 6, prisms: 3, parMin: 8, parMax: 12, slack: 4, rocks: 0.16, stop: 0.35, intro: '镜子多了一面，最短的路却未必更长。先找那条不需要多转的路。', seedOffset: 3121 },
  { id: '3-3', chapter: 'abyss', name: '夜航灯阵', size: 11, mirrors: 6, prisms: 3, parMin: 8, parMax: 12, slack: 4, rocks: 0.18, stop: 0.34, intro: '灯标散落在棋盘各处。同色的灯，要由同一束光分给它们。', seedOffset: 3137 },
  { id: '3-4', chapter: 'abyss', name: '折光潮汐', size: 11, mirrors: 6, prisms: 3, parMin: 9, parMax: 13, slack: 4, rocks: 0.16, stop: 0.34, intro: '最后一夜：让所有灯标亮起，把潮位留在海面上。', seedOffset: 3153 },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toCell(n, idx) { return [idx % n, Math.floor(idx / n)]; }
function toIdx(n, c, r) { return r * n + c; }
function isBoundary(n, c, r) { return c === 0 || r === 0 || c === n - 1 || r === n - 1; }

const COLOR_LIST = ['R', 'G', 'B'];
const INWARD = ['E', 'S', 'W', 'N'];

function pickWeighted(rng, options) {
  const total = options.reduce((s, o) => s + o.w, 0);
  let roll = rng() * total;
  for (const o of options) { roll -= o.w; if (roll <= 0) return o; }
  return options[options.length - 1];
}

function buildAttempt(spec, rng) {
  const n = spec.size;
  const grid = new Int8Array(n * n);
  const used = new Uint8Array(n * n);
  const sources = [];
  const beacons = [];
  const placements = [];
  let failed = false;

  function placeSource(color) {
    for (let t = 0; t < 400; t += 1) {
      const side = Math.floor(rng() * 4);
      const pos = 1 + Math.floor(rng() * (n - 2));
      let c; let r; let dir;
      if (side === 0) { c = pos; r = 0; dir = 'S'; }
      else if (side === 1) { c = n - 1; r = pos; dir = 'W'; }
      else if (side === 2) { c = pos; r = n - 1; dir = 'N'; }
      else { c = 0; r = pos; dir = 'E'; }
      const idx = toIdx(n, c, r);
      if (grid[idx] !== TYPES.EMPTY) continue;
      // Keep sources apart from existing sources and beacons by two cells.
      const [sc, sr] = toCell(n, idx);
      let clear = true;
      for (const s of [...sources, ...beacons]) {
        if (Math.abs(s.c - sc) + Math.abs(s.r - sr) <= 2) { clear = false; break; }
      }
      if (!clear) continue;
      grid[idx] = TYPES.SOURCE;
      used[idx] = 1;
      sources.push({ c, r, color, dir });
      return { idx, dir: DIR_LIST.indexOf(dir) };
    }
    return null;
  }

  function makeBeacon(head, color) {
    if (grid[head.idx] !== TYPES.EMPTY) return false;
    const [c, r] = toCell(n, head.idx);
    // Beacons keep a little breathing room from one another.
    for (const b of beacons) {
      if (Math.abs(b.c - c) + Math.abs(b.r - r) <= 1) return false;
    }
    grid[head.idx] = TYPES.BEACON;
    beacons.push({ c, r, color });
    return true;
  }

  function buildColor(color, mBudget, pBudget) {
    const origin = placeSource(color);
    if (!origin) return false;
    let mirrorsLeft = mBudget;
    let prismsLeft = pBudget;
    const heads = [{ idx: origin.idx, dir: origin.dir }];
    while (heads.length) {
      const h = heads[Math.floor(rng() * heads.length)];
      const remaining = mirrorsLeft + prismsLeft;
      if (grid[h.idx] === TYPES.EMPTY) {
        let stop = false;
        if (remaining === 0) stop = rng() < spec.stop;
        if (stop) {
          if (!makeBeacon(h, color)) return false;
          heads.splice(heads.indexOf(h), 1);
          continue;
        }
      }
      const [c, r] = toCell(n, h.idx);
      const nc = c + DX[h.dir];
      const nr = r + DY[h.dir];
      if (nc < 0 || nr < 0 || nc >= n || nr >= n) {
        if (remaining > 0 || !makeBeacon(h, color)) return false;
        heads.splice(heads.indexOf(h), 1);
        continue;
      }
      const qIdx = toIdx(n, nc, nr);
      if (grid[qIdx] !== TYPES.EMPTY || used[qIdx]) {
        if (remaining > 0 || !makeBeacon(h, color)) return false;
        heads.splice(heads.indexOf(h), 1);
        continue;
      }
      const options = [];
      const canMove = remaining === 0 || !isBoundary(n, nc, nr);
      if (canMove) options.push({ type: 'move', w: remaining > 0 ? 0.55 : 1 });
      if (remaining > 0 && mirrorsLeft > 0 && !isBoundary(n, nc, nr)) {
        options.push({ type: 'mirror', w: 1.25 });
      }
      if (remaining > 0 && prismsLeft > 0 && !isBoundary(n, nc, nr) && heads.length < 3) {
        options.push({ type: 'prism', w: 0.95 });
      }
      if (!options.length) {
        if (remaining > 0 || !makeBeacon(h, color)) return false;
        heads.splice(heads.indexOf(h), 1);
        continue;
      }
      const pick = pickWeighted(rng, options);
      if (pick.type === 'move') {
        used[qIdx] = 1;
        h.idx = qIdx;
      } else if (pick.type === 'mirror') {
        const ori = rng() < 0.5 ? 0 : 1;
        const exit = reflectDir(h.dir, ori);
        const ec = nc + DX[exit]; const er = nr + DY[exit];
        if (ec < 0 || er < 0 || ec >= n || er >= n) return false;
        const eIdx = toIdx(n, ec, er);
        if (grid[eIdx] !== TYPES.EMPTY || used[eIdx]) return false;
        grid[qIdx] = TYPES.MIRROR;
        used[qIdx] = 1;
        placements.push({ c: nc, r: nr, type: 'mirror', required: ori });
        mirrorsLeft -= 1;
        h.idx = qIdx;
        h.dir = exit;
      } else if (pick.type === 'prism') {
        const ori = Math.floor(rng() * 3);
        const branch = branchDir(h.dir, ori);
        const sc = nc + DX[h.dir]; const sr = nr + DY[h.dir];
        const bc = nc + DX[branch]; const br = nr + DY[branch];
        if (sc < 0 || sr < 0 || sc >= n || sr >= n || bc < 0 || br < 0 || bc >= n || br >= n) return false;
        const sIdx = toIdx(n, sc, sr); const bIdx = toIdx(n, bc, br);
        if (sIdx === bIdx) return false;
        if (grid[sIdx] !== TYPES.EMPTY || used[sIdx] || grid[bIdx] !== TYPES.EMPTY || used[bIdx]) return false;
        grid[qIdx] = TYPES.PRISM;
        used[qIdx] = 1;
        placements.push({ c: nc, r: nr, type: 'prism', required: ori });
        prismsLeft -= 1;
        h.idx = qIdx;
        // The original head keeps its straight direction; a second head branches.
        heads.push({ idx: qIdx, dir: branch });
      }
    }
    return mirrorsLeft === 0 && prismsLeft === 0;
  }

  // Split mirrors and prisms across the three colours, every colour at least one optic.
  const totalMirrors = spec.mirrors;
  const mAlloc = [1, 1, 1];
  for (let i = 3; i < totalMirrors; i += 1) mAlloc[Math.floor(rng() * 3)] += 1;
  if (totalMirrors < 3) return { failed: true };
  const pAlloc = [0, 0, 0];
  const prismOrder = [0, 1, 2].sort(() => rng() - 0.5);
  for (let i = 0; i < spec.prisms; i += 1) pAlloc[prismOrder[i % 3]] += 1;
  // A colour receiving two prisms can need four heads; allow it.
  for (let ci = 0; ci < 3; ci += 1) {
    if (!buildColor(COLOR_LIST[ci], mAlloc[ci], pAlloc[ci])) return { failed: true };
  }
  if (failed) return { failed: true };

  // Fill reefs only on cells no planned beam touches.
  const free = [];
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] === TYPES.EMPTY && !used[i]) free.push(i);
  }
  const rockCount = Math.floor(free.length * spec.rocks);
  const rocks = [];
  for (let i = 0; i < rockCount && free.length; i += 1) {
    const pick = Math.floor(rng() * free.length);
    const idx = free.splice(pick, 1)[0];
    grid[idx] = 5;
    const [c, r] = toCell(n, idx);
    rocks.push([c, r]);
  }
  rocks.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return { failed: false, sources, beacons, placements, rocks, grid };
}

function assignInitial(spec, rng, placements) {
  return placements.map((p) => {
    const period = p.type === 'prism' ? 4 : 2;
    if (rng() < 0.16) return p.required;
    const wrong = [];
    for (let v = 0; v < period; v += 1) if (v !== p.required) wrong.push(v);
    return wrong[Math.floor(rng() * wrong.length)];
  });
}

export function authorLevel(spec, baseSeed, log = () => {}) {
  const maxAttempts = spec.maxAttempts || 2500;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const seed = (baseSeed + spec.seedOffset * 100003 + attempt * 7919) >>> 0;
    const rng = mulberry32(seed);
    const built = buildAttempt(spec, rng);
    if (built.failed) continue;
    if (built.optics && built.optics.length !== spec.mirrors + spec.prisms) continue;
    if (built.placements.length !== spec.mirrors + spec.prisms) continue;
    const space = (2 ** spec.mirrors) * (4 ** spec.prisms);
    if (space > 600000) continue;
    for (let initTry = 0; initTry < 12; initTry += 1) {
      const initials = assignInitial(spec, rng, built.placements);
      const level = {
        id: spec.id,
        chapter: spec.chapter,
        name: spec.name,
        size: spec.size,
        intro: spec.intro,
        tideLimit: 0,
        par: 0,
        rating: { sMax: 0, aMax: 0 },
        sources: built.sources,
        beacons: built.beacons,
        rocks: built.rocks,
        optics: built.placements.map((p, i) => ({ c: p.c, r: p.r, type: p.type, initial: initials[i] })),
      };
      const result = solve(level, { maxStates: 400000 });
      if (!result.solvable) continue;
      if (result.par < spec.parMin || result.par > spec.parMax) continue;
      const slack = spec.slack;
      level.par = result.par;
      level.tideLimit = result.par + slack;
      level.rating = { sMax: result.par, aMax: result.par + 2 };
      level.design = { seed, attempt, initTry, mirrors: spec.mirrors, prisms: spec.prisms, slack };
      log(`  ${spec.id} ${spec.name}: attempt=${attempt} par=${result.par} limit=${level.tideLimit} explored=${result.explored} optics=${level.optics.length} beacons=${level.beacons.length}`);
      return level;
    }
  }
  throw new Error(`Could not author ${spec.id} inside constraints`);
}

export function buildPack(baseSeed = 20261223, log = () => {}) {
  const levels = [];
  for (const spec of BLUEPRINT) {
    levels.push(authorLevel(spec, baseSeed, log));
  }
  levels.forEach((lvl, i) => { lvl.index = i + 1; });
  const pack = {
    version: 1,
    title: '折光潮汐',
    subtitle: '三色光、斜镜与分束棱镜的潮位解谜',
    authored: '2026-12-23',
    provenance: 'Original level set designed for this task package. Layouts are produced by tools/author-levels.mjs from authored per-level constraints and frozen here; par and tide limits are proven by the BFS solver in 03-game/src/game/solver.js.',
    chapters: CHAPTERS,
    levels,
  };
  return pack;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2);
  const base = args.includes('--base') ? Number(args[args.indexOf('--base') + 1]) : 20261223;
  const write = args.includes('--write');
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  const log = (line) => console.log(line);
  let pack;
  if (only) {
    const spec = BLUEPRINT.find((s) => s.id === only);
    if (!spec) throw new Error('Unknown level ' + only);
    log('authoring ' + only);
    const level = authorLevel(spec, base, log);
    console.log(JSON.stringify(level, null, 2));
  } else {
    log('authoring 12 levels from base seed ' + base);
    pack = buildPack(base, log);
    const text = JSON.stringify(pack, null, 2) + '\n';
    if (write) {
      for (const rel of ['03-game/src/data/levels.json', '02-materials/levels.json']) {
        fs.writeFileSync(path.join(ROOT, rel), text);
        log('wrote ' + rel);
      }
    } else {
      // Read-only mode: prove the pinned data is exactly what the authored constraints and base seed produce.
      for (const rel of ['03-game/src/data/levels.json', '02-materials/levels.json']) {
        const pinned = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        if (pinned !== text) throw new Error('Pinned level data differs from deterministic authoring at ' + rel + '; run with --write to regenerate and review the diff.');
      }
      log('pinned levels match deterministic authoring');
    }
    const summary = pack.levels.map((l) => `${l.id} ${l.name} size=${l.size} par=${l.par} limit=${l.tideLimit} A<=${l.rating.aMax} optics=${l.optics.length} beacons=${l.beacons.length}`);
    log(summary.join('\n'));
    log('done');
  }
}
