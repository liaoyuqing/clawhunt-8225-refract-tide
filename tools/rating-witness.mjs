#!/usr/bin/env node
// Emit legal first-win move sequences for every level's S, A and B ratings.
// Usage: node tools/rating-witness.mjs [--json out.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { solve } from '../03-game/src/game/solver.js';
import { ratingWitnesses } from '../03-game/src/game/witness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, '03-game/src/data/levels.json'), 'utf8'));
const out = [];
let ok = true;
for (const level of data.levels) {
  const shortest = solve(level, { withPath: true, maxStates: 400000 });
  const tiers = ratingWitnesses(level);
  const row = { id: level.id, name: level.name, size: level.size, par: level.par, tideLimit: level.tideLimit, rating: level.rating, solverPar: shortest.par, shortestPath: shortest.path, witnesses: {} };
  for (const [tier, witness] of Object.entries(tiers)) {
    if (!witness) { ok = false; row.witnesses[tier] = null; continue; }
    const steps = witness.path.length;
    const expectedRating = tier === 'sMax' ? 'S' : tier === 'aMax' ? 'A' : 'B';
    row.witnesses[tier] = { steps, rating: expectedRating, path: witness.path, optics: witness.path.map((i) => ({ id: i, type: level.optics[i].type, c: level.optics[i].c, r: level.optics[i].r })) };
  }
  out.push(row);
  console.log(`${level.id} ${level.name}: S=${tiers.sMax && tiers.sMax.path.length} A=${tiers.aMax && tiers.aMax.path.length} B=${tiers.tideLimit && tiers.tideLimit.path.length} par=${shortest.par}`);
}
const jsonAt = process.argv.indexOf('--json');
if (jsonAt >= 0) {
  const target = path.resolve(ROOT, process.argv[jsonAt + 1]);
  fs.writeFileSync(target, JSON.stringify({ generatedBy: 'tools/rating-witness.mjs', levels: out }, null, 2) + '\n');
  console.log('wrote ' + path.relative(ROOT, target));
}
if (!ok) { console.error('Missing witness: some tier is unreachable'); process.exit(1); }
console.log('all rating tiers reachable');
