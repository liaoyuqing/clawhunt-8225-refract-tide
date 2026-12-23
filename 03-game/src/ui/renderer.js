// Canvas 2D renderer. All visuals are drawn procedurally, no external images.
import { COLORS, DX, DY, TYPE, DIR_LIST } from '../game/engine.js';

export const PALETTE = {
  R: { main: '#ff7d7d', core: '#ffe2d8', soft: 'rgba(255,125,125,' },
  G: { main: '#5fe4ab', core: '#ddffed', soft: 'rgba(95,228,171,' },
  B: { main: '#6fc0ff', core: '#e2f3ff', soft: 'rgba(111,192,255,' },
  gold: '#f4d29a',
  cream: '#f8f1e4',
};

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function hash2(c, r) {
  const v = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawGlyph(ctx, color, x, y, size, mode = 'fill') {
  ctx.beginPath();
  if (color === 'R') {
    ctx.arc(x, y, size, 0, Math.PI * 2);
  } else if (color === 'G') {
    ctx.moveTo(x, y - size * 1.16);
    ctx.lineTo(x + size * 1.02, y + size * 0.78);
    ctx.lineTo(x - size * 1.02, y + size * 0.78);
    ctx.closePath();
  } else {
    ctx.moveTo(x, y - size * 1.18);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size * 1.18);
    ctx.lineTo(x - size, y);
    ctx.closePath();
  }
  if (mode === 'fill') ctx.fill();
  else ctx.stroke();
}

export function geometry(width, level) {
  const n = level.size;
  const margin = Math.max(8, width * 0.026);
  const bx = margin;
  const by = margin;
  const bs = width - margin * 2;
  const pad = bs * 0.03;
  const cell = (bs - pad * 2) / n;
  const gx = bx + pad;
  const gy = by + pad;
  return {
    n, margin, bx, by, bs, cell, gx, gy,
    radius: bs * 0.055,
    center(c, r) { return [gx + (c + 0.5) * cell, gy + (r + 0.5) * cell]; },
  };
}

export function cellFromPoint(width, level, px, py) {
  const g = geometry(width, level);
  const c = Math.floor((px - g.gx) / g.cell);
  const r = Math.floor((py - g.gy) / g.cell);
  if (c < 0 || r < 0 || c >= g.n || r >= g.n) return null;
  return { c, r, index: r * g.n + c };
}

export function drawBoard(ctx, view) {
  const { level, compiled, session, sim, width, time = 0, hover = null, cursor = null, reducedMotion = false } = view;
  const g = geometry(width, level);
  const { cell, n } = g;
  const t = reducedMotion ? 0 : time;
  const breathe = 0.5 + 0.5 * Math.sin(t * 0.0021);
  ctx.clearRect(0, 0, width, width);

  // --- Sea slab ---------------------------------------------------------
  ctx.save();
  rr(ctx, g.bx, g.by, g.bs, g.bs, g.radius);
  const bg = ctx.createLinearGradient(g.bx, g.by, g.bx + g.bs, g.by + g.bs);
  bg.addColorStop(0, '#0e3344');
  bg.addColorStop(0.48, '#08202c');
  bg.addColorStop(1, '#04121a');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();
  const halo = ctx.createRadialGradient(g.bx + g.bs * 0.24, g.by + g.bs * 0.1, 0, g.bx + g.bs * 0.24, g.by + g.bs * 0.1, g.bs * 0.8);
  halo.addColorStop(0, 'rgba(70,180,170,0.20)');
  halo.addColorStop(0.5, 'rgba(70,180,170,0.04)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(g.bx, g.by, g.bs, g.bs);
  // Tidal contour rings drifting from the light-well.
  ctx.save();
  ctx.translate(g.bx + g.bs * 0.79, g.by + g.bs * 0.2);
  for (let i = 0; i < 9; i += 1) {
    const rad = g.bs * (0.08 + i * 0.075) + Math.sin(t * 0.0006 + i) * 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad, rad * 0.72, 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(170,232,224,${0.055 - i * 0.004})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  // Faint depth chart lines.
  ctx.strokeStyle = 'rgba(180,235,230,0.035)';
  ctx.lineWidth = 1;
  for (let i = 1; i < n; i += 2) {
    const yy = g.gy + i * cell;
    ctx.beginPath();
    ctx.moveTo(g.gx, yy);
    for (let x = 0; x <= n * cell; x += cell * 0.5) {
      ctx.lineTo(g.gx + x, yy + Math.sin(x * 0.045 + i) * cell * 0.055);
    }
    ctx.stroke();
  }
  ctx.restore();

  // --- Raised tiles -----------------------------------------------------
  const gap = cell * 0.065;
  const tile = cell - gap * 2;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const [cx, cy] = g.center(c, r);
      const idx = r * n + c;
      const ty = compiled.type[idx];
      rr(ctx, cx - tile / 2, cy - tile / 2, tile, tile, cell * 0.17);
      if (ty === TYPE.ROCK) {
        ctx.fillStyle = 'rgba(2,11,17,0.72)';
      } else if ((c + r) % 2 === 0) {
        ctx.fillStyle = 'rgba(198,242,236,0.052)';
      } else {
        ctx.fillStyle = 'rgba(198,242,236,0.032)';
      }
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.055)';
      ctx.stroke();
      if (ty === TYPE.EMPTY) {
        ctx.beginPath();
        ctx.arc(cx, cy, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(205,245,240,0.16)';
        ctx.fill();
      }
    }
  }

  // --- Beams: additive glow, then bright core --------------------------
  ctx.save();
  rr(ctx, g.bx, g.by, g.bs, g.bs, g.radius);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const edges = sim.edges || [];
  // For each prism, remember the direction of the first beam that enters it.
  // The prism token uses it to draw a truthful relative split cue.
  const incoming = new Array(compiled.optics.length).fill(-1);
  for (const e of edges) {
    const d = DIR_LIST.indexOf(e.dir);
    const nc = e.c + DX[d];
    const nr = e.r + DY[d];
    if (nc < 0 || nr < 0 || nc >= n || nr >= n) continue;
    const ni = nr * n + nc;
    if (compiled.type[ni] === TYPE.PRISM) {
      const oi = compiled.opticAt[ni];
      if (incoming[oi] < 0) incoming[oi] = d;
    }
  }
  for (const color of COLORS) {
    const p = PALETTE[color];
    const list = edges.filter((e) => e.color === color);
    if (!list.length) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    for (const e of list) {
      const [x0, y0] = g.center(e.c, e.r);
      const x1 = x0 + DX[DIR_LIST.indexOf(e.dir)] * cell;
      const y1 = y0 + DY[DIR_LIST.indexOf(e.dir)] * cell;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
    }
    ctx.strokeStyle = p.soft + (0.20 + 0.05 * breathe) + ')';
    ctx.lineWidth = cell * 0.23;
    ctx.shadowColor = p.main;
    ctx.shadowBlur = cell * 0.42;
    ctx.stroke();
    ctx.shadowBlur = cell * 0.18;
    ctx.strokeStyle = p.soft + '0.42)';
    ctx.lineWidth = cell * 0.105;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    for (const e of list) {
      const [x0, y0] = g.center(e.c, e.r);
      const x1 = x0 + DX[DIR_LIST.indexOf(e.dir)] * cell;
      const y1 = y0 + DY[DIR_LIST.indexOf(e.dir)] * cell;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
    }
    ctx.strokeStyle = p.core;
    ctx.globalAlpha = 0.94;
    ctx.lineWidth = Math.max(1.8, cell * 0.05);
    ctx.shadowColor = p.main;
    ctx.shadowBlur = cell * 0.12;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // --- Tokens -----------------------------------------------------------
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const idx = r * n + c;
      const ty = compiled.type[idx];
      const [cx, cy] = g.center(c, r);
      if (ty === TYPE.ROCK) drawRock(ctx, cx, cy, cell, c, r);
      else if (ty === TYPE.SOURCE) {
        const s = level.sources.find((item) => item.r === r && item.c === c);
        drawSource(ctx, cx, cy, cell, s.color, s.dir, breathe);
      } else if (ty === TYPE.BEACON) {
        const bi = compiled.beaconAt[idx];
        drawBeacon(ctx, cx, cy, cell, compiled.beacons[bi].color, Boolean(sim.lit[bi]), breathe, t);
      } else if (ty === TYPE.MIRROR || ty === TYPE.PRISM) {
        const oi = compiled.opticAt[idx];
        const ori = session.orientations[oi];
        const active = hover && hover.index === idx;
        drawOptic(ctx, cx, cy, cell, ty === TYPE.PRISM ? 'prism' : 'mirror', ori, active, incoming[oi] >= 0 ? incoming[oi] : 0);
      }
    }
  }

  // --- Hover + keyboard cursor -----------------------------------------
  if (hover && session.status === 'playing') {
    const [hx, hy] = g.center(hover.c, hover.r);
    ctx.save();
    rr(ctx, hx - tile / 2 - 1, hy - tile / 2 - 1, tile + 2, tile + 2, cell * 0.19);
    ctx.strokeStyle = 'rgba(244,210,154,0.86)';
    ctx.lineWidth = Math.max(1.4, cell * 0.028);
    ctx.shadowColor = 'rgba(244,210,154,0.65)';
    ctx.shadowBlur = cell * 0.18;
    ctx.stroke();
    ctx.restore();
  }
  if (cursor) {
    const [kx, ky] = g.center(cursor.c, cursor.r);
    ctx.save();
    const pad = cell * 0.04;
    rr(ctx, kx - tile / 2 - pad, ky - tile / 2 - pad, tile + pad * 2, tile + pad * 2, cell * 0.2);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = Math.max(1.8, cell * 0.04);
    ctx.shadowColor = 'rgba(244,210,154,0.8)';
    ctx.shadowBlur = cell * 0.22;
    ctx.setLineDash([cell * 0.18, cell * 0.11]);
    ctx.stroke();
    ctx.restore();
  }

  // --- Slab rim ---------------------------------------------------------
  ctx.save();
  rr(ctx, g.bx + 0.5, g.by + 0.5, g.bs - 1, g.bs - 1, g.radius);
  const rim = ctx.createLinearGradient(g.bx, g.by, g.bx + g.bs, g.by + g.bs);
  rim.addColorStop(0, 'rgba(244,210,154,0.42)');
  rim.addColorStop(0.4, 'rgba(244,210,154,0.10)');
  rim.addColorStop(1, 'rgba(118,205,205,0.26)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawRock(ctx, cx, cy, cell, c, r) {
  ctx.save();
  const pts = 8;
  ctx.beginPath();
  for (let i = 0; i < pts; i += 1) {
    const ang = (i / pts) * Math.PI * 2 + hash2(c, r) * 0.8;
    const rad = cell * (0.23 + hash2(c * 3 + i, r * 5 + i) * 0.11);
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad * 0.86;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const rg = ctx.createLinearGradient(cx, cy - cell * 0.3, cx, cy + cell * 0.3);
  rg.addColorStop(0, '#16313c');
  rg.addColorStop(0.5, '#0a1c25');
  rg.addColorStop(1, '#030d13');
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,232,230,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.14, cy + cell * 0.02);
  ctx.lineTo(cx - cell * 0.02, cy - cell * 0.15);
  ctx.lineTo(cx + cell * 0.11, cy - cell * 0.04);
  ctx.strokeStyle = 'rgba(180,232,230,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawSource(ctx, cx, cy, cell, color, dir, breathe) {
  const p = PALETTE[color];
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 0.58);
  halo.addColorStop(0, p.soft + (0.42 + 0.12 * breathe) + ')');
  halo.addColorStop(1, p.soft + '0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - cell * 0.6, cy - cell * 0.6, cell * 1.2, cell * 1.2);
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.31, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4,16,24,0.86)';
  ctx.fill();
  ctx.strokeStyle = p.main;
  ctx.lineWidth = Math.max(1.4, cell * 0.035);
  ctx.stroke();
  ctx.fillStyle = p.main;
  ctx.shadowColor = p.main;
  ctx.shadowBlur = cell * 0.2;
  drawGlyph(ctx, color, cx, cy, cell * 0.165, 'fill');
  ctx.shadowBlur = 0;
  // Emission arrow, pointing out of the source cell.
  const d = DIR_LIST.indexOf(dir);
  const ax = cx + DX[d] * cell * 0.385;
  const ay = cy + DY[d] * cell * 0.385;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2(DY[d], DX[d]));
  ctx.beginPath();
  ctx.moveTo(cell * 0.075, 0);
  ctx.lineTo(-cell * 0.055, -cell * 0.062);
  ctx.lineTo(-cell * 0.055, cell * 0.062);
  ctx.closePath();
  ctx.fillStyle = p.core;
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawBeacon(ctx, cx, cy, cell, color, lit, breathe, t) {
  const p = PALETTE[color];
  ctx.save();
  if (lit) {
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 0.56);
    halo.addColorStop(0, p.soft + (0.46 + 0.10 * breathe) + ')');
    halo.addColorStop(1, p.soft + '0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - cell * 0.6, cy - cell * 0.6, cell * 1.2, cell * 1.2);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.285, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5,18,26,0.62)';
    ctx.fill();
    ctx.strokeStyle = p.main;
    ctx.lineWidth = Math.max(1.6, cell * 0.045);
    ctx.shadowColor = p.main;
    ctx.shadowBlur = cell * 0.24;
    ctx.stroke();
    ctx.fillStyle = p.core;
    drawGlyph(ctx, color, cx, cy, cell * 0.155, 'fill');
    ctx.shadowBlur = 0;
    ctx.strokeStyle = p.soft + '0.55)';
    ctx.lineWidth = Math.max(1, cell * 0.022);
    for (let i = 0; i < 8; i += 1) {
      const ang = i * Math.PI / 4 + 0.2;
      const r0 = cell * 0.33;
      const r1 = cell * (0.385 + 0.025 * breathe);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.285, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(204,235,238,0.04)';
    ctx.fill();
    ctx.strokeStyle = p.soft + '0.42)';
    ctx.lineWidth = Math.max(1.2, cell * 0.03);
    ctx.setLineDash([cell * 0.07, cell * 0.06]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.soft + '0.36)';
    drawGlyph(ctx, color, cx, cy, cell * 0.15, 'fill');
    ctx.strokeStyle = p.soft + '0.80)';
    ctx.lineWidth = Math.max(1, cell * 0.022);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOptic(ctx, cx, cy, cell, type, ori, active, incomingDir = 0) {
  ctx.save();
  const s = cell * 0.72;
  rr(ctx, cx - s / 2, cy - s / 2, s, s, cell * 0.15);
  const glass = ctx.createLinearGradient(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2);
  glass.addColorStop(0, 'rgba(206,241,247,0.16)');
  glass.addColorStop(0.5, 'rgba(44,95,112,0.22)');
  glass.addColorStop(1, 'rgba(5,22,32,0.60)');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,247,252,0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (type === 'mirror') {
    const dx = cell * 0.25; const dy = cell * 0.265;
    const sx = ori === 0 ? -dx : -dx;
    const sy = ori === 0 ? dy : -dy;
    const ex = dx;
    const ey = ori === 0 ? -dy : dy;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(5,18,27,0.85)';
    ctx.lineWidth = cell * 0.105;
    ctx.beginPath(); ctx.moveTo(cx + sx, cy + sy); ctx.lineTo(cx + ex, cy + ey); ctx.stroke();
    const mg = ctx.createLinearGradient(cx + sx, cy + sy, cx + ex, cy + ey);
    mg.addColorStop(0, '#9bc5d2');
    mg.addColorStop(0.45, '#ffffff');
    mg.addColorStop(1, '#dbeeff');
    ctx.strokeStyle = mg;
    ctx.lineWidth = Math.max(1.8, cell * 0.068);
    ctx.shadowColor = 'rgba(170,236,255,0.75)';
    ctx.shadowBlur = cell * 0.12;
    ctx.beginPath(); ctx.moveTo(cx + sx, cy + sy); ctx.lineTo(cx + ex, cy + ey); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f6fbff';
    ctx.beginPath(); ctx.arc(cx + ex, cy + ey, cell * 0.036, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + sx, cy + sy, cell * 0.028, 0, Math.PI * 2); ctx.fill();
  } else {
    // Prism cue, drawn in the frame of the first beam entering the cell.
    // Local +x is the beam's travel direction. A clockwise prism step turns the
    // same-colour branch: right (+y) → back (−x) → left (−y) → none (straight).
    const d = ((incomingDir % 4) + 4) % 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(d * Math.PI / 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const a = cell * 0.205;
    const arrow = (x, y, dx, dy, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.moveTo(cell * 0.062, 0);
      ctx.lineTo(-cell * 0.03, -cell * 0.047);
      ctx.lineTo(-cell * 0.03, cell * 0.047);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };
    ctx.strokeStyle = '#c8f3ff';
    ctx.lineWidth = Math.max(1.6, cell * 0.044);
    ctx.shadowColor = 'rgba(130,228,255,0.7)';
    ctx.shadowBlur = cell * 0.09;
    ctx.beginPath(); ctx.moveTo(-a, 0); ctx.lineTo(a, 0); ctx.stroke();
    ctx.shadowBlur = 0;
    arrow(a, 0, 1, 0, '#c8f3ff');
    const turn = ori & 3;
    if (turn !== 3) {
      const bx = turn === 1 ? -a : 0;
      const by = turn === 0 ? a : turn === 2 ? -a : 0;
      ctx.strokeStyle = '#ffd98a';
      ctx.shadowColor = 'rgba(255,217,138,0.75)';
      ctx.shadowBlur = cell * 0.09;
      ctx.lineWidth = Math.max(1.4, cell * 0.036);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx, by); ctx.stroke();
      ctx.shadowBlur = 0;
      arrow(bx, by, bx === 0 ? 0 : Math.sign(bx), by === 0 ? 0 : Math.sign(by), '#ffd98a');
    }
    ctx.beginPath(); ctx.arc(0, 0, cell * 0.042, 0, Math.PI * 2); ctx.fillStyle = '#f2fbff'; ctx.fill();
    ctx.restore();
  }
  if (active) {
    // subtle sheen for hovered rotatable tiles
    rr(ctx, cx - s / 2, cy - s / 2, s, s, cell * 0.15);
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}
