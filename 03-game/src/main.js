// Refract Tide — game controller: state, canvas input, HUD, dialogs and persistence.
import './styles.css';
import levelsData from './data/levels.json';
import { compileLevel, simulateCompiled } from './game/engine.js';
import { createSession, rotateAt, undoLast, restartLevel, restoreSession } from './game/session.js';
import { RATING_ORDER, betterRating } from './game/scoring.js';
import { loadStore, saveStore, memoryBacking } from './game/storage.js';
import { drawBoard, cellFromPoint } from './ui/renderer.js';
import { createAudio } from './ui/audio.js';

const levels = [...levelsData.levels].sort((a, b) => a.index - b.index);
const chapters = levelsData.chapters;
const totalLevels = levels.length;
const $ = (id) => document.getElementById(id);

const els = {
  app: $('app'),
  canvas: $('board'),
  chapterName: $('chapter-name'),
  chapterEn: $('chapter-en'),
  levelIndex: $('level-index'),
  levelName: $('level-name'),
  levelIntro: $('level-intro'),
  hudEyebrow: $('hud-eyebrow'),
  tideCard: $('tide-card'),
  tideCount: $('tide-count'),
  tidePips: $('tide-pips'),
  tideNote: $('tide-note'),
  litCount: $('lit-count'),
  litDots: $('lit-dots'),
  stepsCount: $('steps-count'),
  parLine: $('par-line'),
  scoreValue: $('score-value'),
  bestLine: $('best-line'),
  bestBadge: $('best-rating'),
  undoBtn: $('undo-btn'),
  undoCount: $('undo-count'),
  restartBtn: $('restart-btn'),
  failBanner: $('status-banner'),
  failDetail: $('fail-detail'),
  failUndoBtn: $('fail-undo-btn'),
  failRestartBtn: $('fail-restart-btn'),
  soundBtn: $('sound-btn'),
  rulesBtn: $('rules-btn'),
  levelsBtn: $('levels-btn'),
  rulesDialog: $('rules-dialog'),
  rulesClose: $('rules-close'),
  rulesOk: $('rules-ok'),
  levelsDialog: $('levels-dialog'),
  levelsClose: $('levels-close'),
  levelsDone: $('levels-done'),
  levelGrid: $('level-grid'),
  winDialog: $('win-modal'),
  winRating: $('win-rating'),
  winTitle: $('win-title'),
  winSub: $('win-sub'),
  winScore: $('win-score'),
  winBreakdown: $('win-breakdown'),
  winSteps: $('win-steps'),
  winPar: $('win-par'),
  winUndo: $('win-undo'),
  winBest: $('win-best'),
  winNext: $('win-next'),
  winReplay: $('win-replay'),
  winLevels: $('win-levels'),
  live: $('live-region'),
};

const ctx = els.canvas.getContext('2d');
const audio = createAudio();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function pickBacking() {
  try {
    const storage = window.localStorage;
    const probe = 'refract-tide:probe';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return memoryBacking();
  }
}

const backing = pickBacking();
const store = loadStore(backing);
audio.setMuted(store.muted);

const state = {
  level: null,
  chapter: null,
  compiled: null,
  session: null,
  sim: null,
  hover: null,
  cursor: null,
  width: 0,
  dpr: 1,
};

let resizeQueued = false;

function resizeCanvas() {
  resizeQueued = false;
  const rect = els.canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  if (state.width === width && state.dpr === dpr) return;
  state.width = width;
  state.dpr = dpr;
  els.canvas.width = Math.round(width * dpr);
  els.canvas.height = Math.round(width * dpr);
}

function queueResize() {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(resizeCanvas);
}

function persist() {
  if (!state.level || !state.session) return;
  store.lastLevelId = state.level.id;
  const s = state.session;
  if (s.status === 'won') {
    delete store.sessions[state.level.id];
  } else {
    store.sessions[state.level.id] = {
      levelId: state.level.id,
      orientations: s.orientations.slice(),
      used: s.used,
      undoCount: s.undoCount,
      undoStack: s.undoStack.slice(),
    };
  }
  saveStore(backing, store);
}

function announce(text) {
  els.live.textContent = '';
  window.setTimeout(() => { els.live.textContent = text; }, 30);
}

function pad2(n) { return String(n).padStart(2, '0'); }

function buildTidePips(limit) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < limit; i += 1) {
    const pip = document.createElement('span');
    pip.className = 'tide-pip';
    frag.appendChild(pip);
  }
  els.tidePips.replaceChildren(frag);
}

function buildLitDots(beacons) {
  const frag = document.createDocumentFragment();
  for (const beacon of beacons) {
    const dot = document.createElement('span');
    dot.className = 'lit-dot';
    dot.dataset.color = beacon.color;
    frag.appendChild(dot);
  }
  els.litDots.replaceChildren(frag);
}

function currentBest(levelId) {
  return store.best[levelId] || null;
}

function refreshBest(level) {
  const best = currentBest(level.id);
  els.bestBadge.dataset.rating = best ? best.rating : 'none';
  els.bestBadge.textContent = best ? best.rating : '—';
  els.bestBadge.setAttribute('aria-label', best ? `最佳评级 ${best.rating}` : '尚无过关记录');
  els.bestLine.textContent = best
    ? `${best.rating} 级 · 最高 ${best.score} 分 · ${best.steps} 步`
    : '尚未点亮这座棋盘';
}

function updateUI() {
  const { level, chapter, session, sim } = state;
  if (!level || !session || !sim) return;
  const remaining = Math.max(0, level.tideLimit - session.used);
  const roman = ['I', 'II', 'III', 'IV', 'V'][chapters.indexOf(chapter)] || 'I';
  els.app.dataset.level = level.id;
  els.app.dataset.chapter = chapter.id;
  els.app.dataset.state = session.status;
  document.title = `${level.name} · 第 ${level.id} 关 — 折光潮汐 Refract Tide`;
  els.chapterName.textContent = chapter.name;
  els.chapterEn.textContent = chapter.english;
  els.levelIndex.textContent = pad2(level.index);
  els.hudEyebrow.textContent = `CHAPTER ${roman} · ${chapter.name} · LEVEL ${pad2(level.index)}`;
  els.levelName.textContent = level.name;
  els.levelIntro.textContent = level.intro;
  els.tideCount.textContent = `${remaining} / ${level.tideLimit}`;
  els.tidePips.setAttribute('aria-label', `潮位剩余 ${remaining}，共 ${level.tideLimit}`);
  els.tideCard.classList.toggle('is-low', remaining > 0 && remaining <= 2 && session.status !== 'won');
  els.tideCard.classList.toggle('is-empty', remaining === 0);
  els.tideNote.textContent = remaining === 0 ? '潮位已尽 · 撤销或重开' : '耗尽即失败 · 撤销可退回';
  Array.from(els.tidePips.children).forEach((pip, i) => {
    pip.classList.toggle('used', i >= remaining);
  });
  els.litCount.textContent = `${sim.litCount} / ${sim.total}`;
  Array.from(els.litDots.children).forEach((dot, i) => {
    dot.classList.toggle('on', Boolean(sim.lit[i]));
  });
  els.litDots.setAttribute('aria-label', `已点亮 ${sim.litCount} 盏，共 ${sim.total} 盏`);
  els.stepsCount.textContent = String(session.used);
  els.parLine.textContent = `par ${level.par} · A ≤ ${level.rating.aMax}`;
  els.scoreValue.textContent = String(session.score);
  refreshBest(level);
  els.undoCount.textContent = String(session.undoCount);
  els.undoBtn.disabled = session.status === 'won' || session.undoStack.length === 0;
  els.failBanner.hidden = session.status !== 'failed';
  els.failUndoBtn.disabled = session.undoStack.length === 0;
  els.failDetail.textContent = session.status === 'failed'
    ? `已转 ${session.used} 次，点亮 ${sim.litCount}/${sim.total} 盏灯，还差 ${sim.total - sim.litCount} 盏。撤销上一步可退回潮位。`
    : '';
  els.canvas.classList.toggle('can-rotate', session.status === 'playing');
  els.canvas.setAttribute('aria-label', `折光潮汐棋盘，第 ${level.id} 关「${level.name}」，${level.size} 乘 ${level.size}。方向键选格，Enter 或空格转动镜片，Z 撤销。`);
  els.soundBtn.setAttribute('aria-pressed', audio.isMuted() ? 'false' : 'true');
  els.soundBtn.textContent = audio.isMuted() ? '声音 · 关' : '声音 · 开';
}

function recordWin() {
  const { level, session } = state;
  const candidate = { rating: session.rating, score: session.score, steps: session.used };
  const previous = currentBest(level.id);
  const better = !previous
    || betterRating(candidate.rating, previous.rating) !== previous.rating
    || (RATING_ORDER[candidate.rating] === RATING_ORDER[previous.rating] && candidate.score > previous.score);
  if (better) store.best[level.id] = candidate;
}

const WIN_COPY = {
  S: { title: '潮汐与你同频', sub: '以 par 的步数，把最后一盏灯也点亮了。' },
  A: { title: '灯阵已然苏醒', sub: '还有一点余量，下一次可以更快。' },
  B: { title: '穿过这一夜潮', sub: '灯都亮了。记住这条路，再来争取 A 或 S。' },
};

function showWin() {
  const { level, session, sim } = state;
  const rating = session.rating || 'B';
  const best = currentBest(level.id);
  const remaining = Math.max(0, level.tideLimit - session.used);
  els.winRating.dataset.rating = rating;
  els.winRating.textContent = rating;
  const allDone = levels.every((item) => Boolean(currentBest(item.id)));
  els.winTitle.textContent = level.index === totalLevels
    ? (allDone ? '十二盏灯，全部点亮' : '折光潮汐 · 抵达终章')
    : WIN_COPY[rating].title;
  els.winSub.textContent = `${level.id}「${level.name}」——所有 ${sim.total} 盏灯都亮了。${WIN_COPY[rating].sub}`;
  els.winScore.textContent = String(session.score);
  els.winBreakdown.textContent = `100×${sim.litCount} + 20×${remaining} − 5×${session.undoCount} = ${session.score}`;
  els.winSteps.textContent = String(session.used);
  els.winPar.textContent = String(level.par);
  els.winUndo.textContent = String(session.undoCount);
  els.winBest.textContent = best ? best.rating : rating;
  const next = levels[level.index % totalLevels];
  els.winNext.textContent = level.index === totalLevels ? `回到第一关 · ${next.name}` : `下一关 · ${next.name}`;
  if (!els.winDialog.open) els.winDialog.showModal();
}

function closeWin() {
  if (els.winDialog.open) els.winDialog.close();
}

function loadLevel(levelId) {
  const level = levels.find((item) => item.id === levelId);
  if (!level) return false;
  const chapter = chapters.find((item) => item.id === level.chapter) || chapters[0];
  const compiled = compileLevel(level);
  let restored = null;
  if (store.sessions[level.id]) restored = restoreSession(level, store.sessions[level.id], compiled);
  if (!restored || restored.status === 'won') restored = createSession(level);
  state.level = level;
  state.chapter = chapter;
  state.compiled = compiled;
  state.session = restored;
  state.hover = null;
  state.cursor = null;
  state.sim = simulateCompiled(compiled, restored.orientations);
  closeWin();
  buildTidePips(level.tideLimit);
  buildLitDots(compiled.beacons);
  updateUI();
  persist();
  const url = new URL(window.location.href);
  url.searchParams.set('level', level.id);
  window.history.replaceState(null, '', url);
  announce(`进入第 ${level.id} 关「${level.name}」。${restored.status === 'failed' ? '上次潮位已耗尽，可撤销或重开。' : '潮位 ' + level.tideLimit + '，已点亮 ' + state.sim.litCount + ' 盏。'}`);
  return true;
}


function rotateAtCell(c, r) {
  if (!state.level || state.session.status !== 'playing') return false;
  const level = state.level;
  const index = state.compiled.opticAt[r * level.size + c];
  if (index < 0) {
    audio.click();
    announce('这里没有可转动的镜片，潮位不变。');
    return false;
  }
  const before = state.session.status;
  const optic = level.optics[index];
  const result = rotateAt(level, state.session, index, state.compiled);
  if (!result.changed) return false;
  state.session = result.session;
  state.sim = result.sim;
  audio.rotate(optic.type, index % 3);
  state.cursor = { c, r };
  if (state.session.status === 'won' && before !== 'won') recordWin();
  updateUI();
  persist();
  if (state.session.status === 'won') {
    audio.win(state.session.rating);
    showWin();
    announce(`过关，评级 ${state.session.rating}，得分 ${state.session.score}，${state.session.used} 步。`);
  } else if (state.session.status === 'failed') {
    audio.fail();
    announce(`潮位耗尽，点亮 ${state.sim.litCount}/${state.sim.total}。请撤销或重开。`);
  } else {
    const remaining = Math.max(0, level.tideLimit - state.session.used);
    announce(`已转${optic.type === 'prism' ? '分束棱镜' : '平镜'}，亮灯 ${state.sim.litCount}/${state.sim.total}，潮位剩余 ${remaining}。`);
  }
  return true;
}

function doUndo() {
  if (!state.level || state.session.status === 'won') return;
  const result = undoLast(state.level, state.session, state.compiled);
  if (!result.changed) return;
  state.session = result.session;
  state.sim = result.sim;
  audio.undo();
  updateUI();
  persist();
  announce(`已撤销，潮位剩余 ${Math.max(0, state.level.tideLimit - state.session.used)}，累计撤销 ${state.session.undoCount} 次。`);
}

function doRestart() {
  if (!state.level) return;
  const result = restartLevel(state.level);
  state.session = result.session;
  state.sim = result.sim;
  state.hover = null;
  state.cursor = null;
  closeWin();
  audio.click();
  updateUI();
  persist();
  announce(`已重开第 ${state.level.id} 关「${state.level.name}」。`);
  els.canvas.focus({ preventScroll: true });
}

function goNext() {
  if (!state.level) return;
  const next = levels[state.level.index % totalLevels];
  closeWin();
  loadLevel(next.id);
  els.canvas.focus({ preventScroll: true });
}

function buildLevelGrid() {
  const root = document.createDocumentFragment();
  chapters.forEach((chapter, chapterPos) => {
    const block = document.createElement('section');
    block.className = 'chapter-block';
    block.setAttribute('aria-label', `第 ${chapterPos + 1} 章 ${chapter.name}`);
    const head = document.createElement('div');
    head.className = 'chapter-head';
    const index = document.createElement('span');
    index.className = 'chapter-index';
    index.textContent = `第 ${['I', 'II', 'III', 'IV', 'V'][chapterPos] || chapterPos + 1} 章`;
    const title = document.createElement('span');
    title.className = 'chapter-title';
    title.textContent = chapter.name;
    const english = document.createElement('span');
    english.className = 'chapter-en';
    english.textContent = chapter.english;
    const line = document.createElement('span');
    line.className = 'chapter-line';
    line.textContent = chapter.line;
    head.append(index, title, english, line);
    const cards = document.createElement('div');
    cards.className = 'level-cards';
    for (const level of levels.filter((item) => item.chapter === chapter.id)) {
      const best = currentBest(level.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card' + (state.level && state.level.id === level.id ? ' is-current' : '');
      card.dataset.levelId = level.id;
      card.setAttribute('aria-label', `第 ${level.id} 关 ${level.name}，${level.size}×${level.size}` + (best ? `，最佳评级 ${best.rating}` : '，未完成'));
      const top = document.createElement('span');
      top.className = 'level-card-top';
      const id = document.createElement('span');
      id.className = 'level-card-id';
      id.textContent = `关卡 ${level.id}`;
      const badge = document.createElement('span');
      badge.className = 'level-card-best';
      badge.dataset.rating = best ? best.rating : 'none';
      badge.textContent = best ? best.rating : '·';
      top.append(id, badge);
      const name = document.createElement('span');
      name.className = 'level-card-name';
      name.textContent = level.name;
      const meta = document.createElement('span');
      meta.className = 'level-card-meta';
      meta.textContent = `${level.size}×${level.size} · par ${level.par} · 潮位 ${level.tideLimit}`;
      card.append(top, name, meta);
      if (best) {
        const done = document.createElement('span');
        done.className = 'level-card-meta level-card-finished';
        done.textContent = `最佳 ${best.rating} · ${best.score} 分 · ${best.steps} 步`;
        card.append(done);
      }
      card.addEventListener('click', () => {
        els.levelsDialog.close();
        loadLevel(level.id);
        els.canvas.focus({ preventScroll: true });
      });
      cards.appendChild(card);
    }
    block.append(head, cards);
    root.appendChild(block);
  });
  els.levelGrid.replaceChildren(root);
}

function openLevels() {
  closeWin();
  buildLevelGrid();
  if (!els.levelsDialog.open) els.levelsDialog.showModal();
}

// ---------------------------------------------------------------- events
els.restartBtn.addEventListener('click', doRestart);
els.failRestartBtn.addEventListener('click', doRestart);
els.undoBtn.addEventListener('click', doUndo);
els.failUndoBtn.addEventListener('click', doUndo);
els.winReplay.addEventListener('click', () => { closeWin(); doRestart(); });
els.winNext.addEventListener('click', goNext);
els.winLevels.addEventListener('click', openLevels);
els.levelsBtn.addEventListener('click', openLevels);
els.levelsClose.addEventListener('click', () => els.levelsDialog.close());
els.levelsDone.addEventListener('click', () => els.levelsDialog.close());
els.rulesBtn.addEventListener('click', () => { if (!els.rulesDialog.open) els.rulesDialog.showModal(); });
els.rulesClose.addEventListener('click', () => els.rulesDialog.close());
els.rulesOk.addEventListener('click', () => els.rulesDialog.close());
els.soundBtn.addEventListener('click', () => {
  const muted = !audio.isMuted();
  audio.setMuted(muted);
  store.muted = muted;
  if (!muted) { audio.unlock(); audio.click(); }
  updateUI();
  saveStore(backing, store);
  announce(muted ? '声音已关闭。' : '声音已开启。');
});
for (const dialog of [els.rulesDialog, els.levelsDialog, els.winDialog]) {
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) {
      if (dialog === els.winDialog) announce('过关弹窗已关闭，可从关卡地图进入下一关或重玩本关。');
      els.canvas.focus({ preventScroll: true });
    }
  });
}
window.addEventListener('pointerdown', () => audio.unlock(), { once: true, capture: true });

els.canvas.addEventListener('pointermove', (event) => {
  if (!state.level || state.session.status !== 'playing') { state.hover = null; return; }
  const rect = els.canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (state.width / rect.width);
  const py = (event.clientY - rect.top) * (state.width / rect.height);
  const cell = cellFromPoint(state.width, state.level, px, py);
  if (cell && state.compiled.opticAt[cell.index] >= 0) {
    state.hover = { c: cell.c, r: cell.r };
    state.cursor = null;
  } else {
    state.hover = null;
  }
});
els.canvas.addEventListener('pointerleave', () => { state.hover = null; });
els.canvas.addEventListener('click', (event) => {
  if (!state.level || state.session.status !== 'playing') return;
  const rect = els.canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (state.width / rect.width);
  const py = (event.clientY - rect.top) * (state.width / rect.height);
  const cell = cellFromPoint(state.width, state.level, px, py);
  state.cursor = null;
  if (!cell) return;
  rotateAtCell(cell.c, cell.r);
});
els.canvas.addEventListener('keydown', (event) => {
  if (!state.level || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  const n = state.level.size;
  if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
    event.preventDefault();
    const at = state.cursor || { c: 0, r: 0 };
    let c = at.c; let r = at.r;
    if (key === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (key === 'ArrowRight') c = Math.min(n - 1, c + 1);
    else if (key === 'ArrowUp') r = Math.max(0, r - 1);
    else r = Math.min(n - 1, r + 1);
    state.cursor = { c, r };
    state.hover = null;
    const idx = state.compiled.opticAt[r * n + c];
    announce(idx >= 0 ? `光标在第 ${c + 1} 列第 ${r + 1} 行，${state.level.optics[idx].type === 'prism' ? '分束棱镜' : '平镜'}，按空格转动。` : `光标在第 ${c + 1} 列第 ${r + 1} 行，空位或障碍。`);
    return;
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    if (state.session.status !== 'playing') return;
    const at = state.cursor;
    if (!at) { announce('请先用方向键选择一块镜片。'); return; }
    rotateAtCell(at.c, at.r);
  }
});
window.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key !== 'z' && event.key !== 'Z') return;
  const target = event.target;
  if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (!state.level || state.session.status === 'won') return;
  event.preventDefault();
  doUndo();
});

// Canvas sizing and animation loop.
const observer = new ResizeObserver(queueResize);
observer.observe(els.canvas);
window.addEventListener('resize', queueResize);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueResize).catch(() => {});

function frame(now) {
  if (state.level && state.session && state.sim && state.width > 0) {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawBoard(ctx, {
      level: state.level,
      compiled: state.compiled,
      session: state.session,
      sim: state.sim,
      width: state.width,
      time: reducedMotion.matches ? 0 : now,
      hover: state.hover,
      cursor: state.cursor,
      reducedMotion: reducedMotion.matches,
    });
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- boot
resizeCanvas();
const params = new URLSearchParams(window.location.search);
const wanted = params.get('level');
const initial = levels.find((item) => item.id === wanted)
  || levels.find((item) => item.id === store.lastLevelId)
  || levels[0];
loadLevel(initial.id);
requestAnimationFrame(frame);
window.addEventListener('pageshow', () => { if (state.level) persist(); });

// A tiny read-only inspection hook for automated acceptance tests and documentation.
window.refractTide = Object.freeze({
  level: () => state.level && state.level.id,
  status: () => state.session && state.session.status,
  snapshot: () => state.session ? JSON.parse(JSON.stringify({
    levelId: state.session.levelId,
    orientations: state.session.orientations,
    used: state.session.used,
    undoCount: state.session.undoCount,
    status: state.session.status,
    rating: state.session.rating,
    score: state.session.score,
    litCount: state.sim ? state.sim.litCount : 0,
  })) : null,
});

