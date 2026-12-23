// End-to-end acceptance checks against the built production bundle in Chromium.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { solve } from '../../03-game/src/game/solver.js';

const levels = JSON.parse(fs.readFileSync(path.resolve('03-game/src/data/levels.json'), 'utf8')).levels;
const levelById = Object.fromEntries(levels.map((level) => [level.id, level]));
const SHOTS = path.resolve('06-proof/screenshots');
const STORE_KEY = 'refract-tide:v1';

test.beforeAll(() => { fs.mkdirSync(SHOTS, { recursive: true }); });

async function waitForGame(page) {
  await page.waitForFunction(() => Boolean(window.refractTide) && window.refractTide.status() !== null);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(180);
}

async function snapshot(page) {
  return page.evaluate(() => window.refractTide.snapshot());
}

function formula(level, snap) {
  return 100 * snap.litCount + 20 * (level.tideLimit - snap.used) - 5 * snap.undoCount;
}

async function cellPoint(page, level, c, r) {
  const box = await page.locator('#board').boundingBox();
  if (!box) throw new Error('canvas has no bounding box');
  const width = box.width;
  const margin = Math.max(8, width * 0.026);
  const boardSize = width - margin * 2;
  const pad = boardSize * 0.03;
  const cell = (boardSize - pad * 2) / level.size;
  return {
    x: box.x + margin + pad + (c + 0.5) * cell,
    y: box.y + margin + pad + (r + 0.5) * cell,
  };
}

async function clickOptic(page, level, opticIndex) {
  const optic = level.optics[opticIndex];
  const p = await cellPoint(page, level, optic.c, optic.r);
  await page.mouse.click(p.x, p.y);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));
}

function storeOf(page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORE_KEY);
}

test('cold boot: level 1-1 renders on Canvas and exposes the rules', async ({ page }) => {
  await page.goto('/');
  await waitForGame(page);
  const level = levelById['1-1'];
  await expect(page.locator('#app')).toHaveAttribute('data-level', '1-1');
  await expect(page.locator('#app')).toHaveAttribute('data-state', 'playing');
  await expect(page.locator('#level-name')).toHaveText('初光');
  await expect(page.locator('#tide-count')).toHaveText('7 / 7');
  await expect(page.locator('#steps-count')).toHaveText('0');
  await expect(page.locator('#undo-btn')).toBeDisabled();
  const snap = await snapshot(page);
  expect(snap.used).toBe(0);
  expect(snap.orientations).toEqual(level.optics.map((o) => o.initial));
  expect(snap.score).toBe(formula(level, snap));
  await expect(page.locator('#score-value')).toHaveText(String(snap.score));
  await expect(page.locator('#lit-count')).toHaveText(String(snap.litCount) + ' / ' + String(level.beacons.length));
  const box = await page.locator('#board').boundingBox();
  expect(box.width).toBeGreaterThan(400);
  expect(Math.abs(box.width - box.height)).toBeLessThan(2);
  const desktopOverflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(desktopOverflow.sw).toBeLessThanOrEqual(desktopOverflow.iw + 1);
  // Non-trivial pixels prove the Canvas 2D renderer actually painted, not just an empty surface.
  const pixels = await page.evaluate(() => {
    const c = document.getElementById('board');
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    let opaque = 0;
    for (let i = 0; i < data.length; i += 4 * 37) {
      if (data[i + 3] > 200) opaque += 1;
      seen.add(Math.round(data[i] / 16) + ',' + Math.round(data[i + 1] / 16) + ',' + Math.round(data[i + 2] / 16));
    }
    return { opaque, colors: seen.size };
  });
  expect(pixels.opaque).toBeGreaterThan(1000);
  expect(pixels.colors).toBeGreaterThan(12);
  await page.screenshot({ path: path.join(SHOTS, '01-desktop-start.png'), fullPage: true });
  await page.locator('#rules-btn').click();
  await expect(page.locator('#rules-dialog')).toBeVisible();
  await expect(page.locator('#rules-dialog')).toContainText('主光继续直行');
  await expect(page.locator('#rules-dialog')).toContainText('100×亮灯数');
  await page.locator('#rules-ok').click();
  await expect(page.locator('#rules-dialog')).toBeHidden();
});

test('clicking the par solution wins level 1-1 with an S rank and persists the best', async ({ page }) => {
  await page.goto('/?level=1-1');
  await waitForGame(page);
  const level = levelById['1-1'];
  const sol = solve(level, { withPath: true });
  expect(sol.solvable).toBe(true);
  expect(sol.path).toHaveLength(level.par);
  for (let i = 0; i < sol.path.length; i += 1) {
    await clickOptic(page, level, sol.path[i]);
    const snap = await snapshot(page);
    expect(snap.used).toBe(i + 1);
    if (i < sol.path.length - 1) await expect(page.locator('#app')).toHaveAttribute('data-state', 'playing');
  }
  const won = await snapshot(page);
  expect(won.status).toBe('won');
  expect(won.rating).toBe('S');
  expect(won.used).toBe(level.par);
  expect(won.litCount).toBe(level.beacons.length);
  expect(won.score).toBe(100 * level.beacons.length + 20 * (level.tideLimit - level.par));
  await expect(page.locator('#app')).toHaveAttribute('data-state', 'won');
  await expect(page.locator('#win-modal')).toBeVisible();
  await expect(page.locator('#win-rating')).toHaveText('S');
  await expect(page.locator('#win-steps')).toHaveText(String(level.par));
  await expect(page.locator('#win-score')).toHaveText(String(won.score));
  await expect(page.locator('#win-breakdown')).toContainText('= ' + String(won.score));
  const store = await storeOf(page);
  expect(store.best['1-1']).toEqual({ rating: 'S', steps: level.par, score: won.score });
  expect(store.sessions['1-1']).toBeUndefined();
  await page.screenshot({ path: path.join(SHOTS, '02-win-s-rank.png'), fullPage: false });
  await page.locator('#win-next').click();
  await expect(page.locator('#app')).toHaveAttribute('data-level', '1-2');
  await expect(page.locator('#win-modal')).toBeHidden();
  await expect(page.locator('#steps-count')).toHaveText('0');
  await expect(page.locator('#level-name')).toHaveText('回声浅滩');
  expect((await snapshot(page)).score).toBe(100 * (await snapshot(page)).litCount + 20 * levelById['1-2'].tideLimit);
  // The best result is read back from localStorage after a full reload and shown in the map.
  await page.reload();
  await waitForGame(page);
  await expect(page.locator('#app')).toHaveAttribute('data-level', '1-2');
  await expect(page.locator('#best-rating')).toHaveText('—');
  await page.locator('#levels-btn').click();
  await expect(page.locator('#levels-dialog')).toBeVisible();
  const finished = page.locator('.level-card[data-level-id="1-1"] .level-card-finished');
  await expect(finished).toContainText('最佳 S');
  await expect(finished).toContainText(String(won.score) + ' 分');
  const reloaded = await storeOf(page);
  expect(reloaded.best['1-1']).toEqual({ rating: 'S', steps: level.par, score: won.score });
});

test('exhausting the tide fails, undo returns a turn, and restart clears the attempt', async ({ page }) => {
  await page.goto('/?level=1-1');
  await waitForGame(page);
  const level = levelById['1-1'];
  const initial = await snapshot(page);
  for (let i = 0; i < level.tideLimit; i += 1) {
    await clickOptic(page, level, 0);
    const snap = await snapshot(page);
    expect(snap.used).toBe(i + 1);
    if (i < level.tideLimit - 1) expect(snap.status).toBe('playing');
  }
  const failed = await snapshot(page);
  expect(failed.status).toBe('failed');
  expect(failed.rating).toBeNull();
  expect(failed.used).toBe(level.tideLimit);
  await expect(page.locator('#app')).toHaveAttribute('data-state', 'failed');
  await expect(page.locator('#status-banner')).toBeVisible();
  await expect(page.locator('#status-banner')).toContainText('潮位耗尽');
  await expect(page.locator('#tide-count')).toHaveText('0 / 7');
  // Failed states are frozen: clicking a mirror must not change the session.
  await clickOptic(page, level, 1);
  expect(await snapshot(page)).toEqual(failed);
  await page.locator('#fail-undo-btn').click();
  const undone = await snapshot(page);
  expect(undone.status).toBe('playing');
  expect(undone.used).toBe(level.tideLimit - 1);
  expect(undone.undoCount).toBe(1);
  expect(undone.orientations).toEqual([1, 1, 0]);
  expect(undone.score).toBe(formula(level, undone));
  await expect(page.locator('#status-banner')).toBeHidden();
  await expect(page.locator('#undo-count')).toHaveText('1');
  await page.locator('#restart-btn').click();
  const restarted = await snapshot(page);
  expect(restarted).toMatchObject({ status: 'playing', used: 0, undoCount: 0, orientations: initial.orientations, score: initial.score });
  await expect(page.locator('#tide-count')).toHaveText('7 / 7');
  await expect(page.locator('#steps-count')).toHaveText('0');
  await expect(page.locator('#undo-btn')).toBeDisabled();
  expect((await storeOf(page)).best['1-1']).toBeUndefined();
});

test('an unfinished turn survives reload, and the three-chapter map navigates to 3-4', async ({ page }) => {
  await page.goto('/?level=1-1');
  await waitForGame(page);
  const level = levelById['1-1'];
  await clickOptic(page, level, 0);
  const before = await snapshot(page);
  expect(before).toMatchObject({ status: 'playing', used: 1, orientations: [0, 1, 0] });
  const rawStore = await page.evaluate((key) => localStorage.getItem(key), STORE_KEY);
  expect(rawStore).toContain('"used":1');
  await page.reload();
  await waitForGame(page);
  expect(await snapshot(page)).toEqual(before);
  await expect(page.locator('#steps-count')).toHaveText('1');
  await expect(page.locator('#score-value')).toHaveText(String(before.score));
  await page.locator('#levels-btn').click();
  await expect(page.locator('#levels-dialog')).toBeVisible();
  await expect(page.locator('.chapter-block')).toHaveCount(3);
  await expect(page.locator('.level-card')).toHaveCount(12);
  const meta = await page.locator('.level-card').evaluateAll((cards) => cards.map((c) => ({ id: c.dataset.levelId, text: c.textContent })));
  for (const card of meta) {
    const info = levelById[card.id];
    expect(card.text).toContain(info.size + '×' + info.size);
    expect(card.text).toContain('par ' + info.par);
  }
  await page.screenshot({ path: path.join(SHOTS, '03-level-map.png'), fullPage: false });
  await page.locator('.level-card[data-level-id="3-4"]').click();
  await expect(page.locator('#levels-dialog')).toBeHidden();
  await expect(page.locator('#app')).toHaveAttribute('data-level', '3-4');
  await expect(page.locator('#level-name')).toHaveText('折光潮汐');
  await expect(page.locator('#tide-count')).toHaveText('16 / 16');
  expect((await snapshot(page)).used).toBe(0);
  expect((await storeOf(page)).lastLevelId).toBe('3-4');
  await waitForGame(page);
  await page.screenshot({ path: path.join(SHOTS, '04-chapter-3-finale.png'), fullPage: true });
  await page.goto('/?level=3-4');
  await waitForGame(page);
  await expect(page.locator('#app')).toHaveAttribute('data-level', '3-4');
  const box = await page.locator('#board').boundingBox();
  expect(box.width).toBeGreaterThan(400);
});

test('keyboard cursor rotation, Z undo, non-optic clicks and restart are free of side effects', async ({ page }) => {
  await page.goto('/?level=1-1');
  await waitForGame(page);
  const level = levelById['1-1'];
  const initial = await snapshot(page);
  await page.locator('#board').focus();
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 7; i += 1) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const turned = await snapshot(page);
  expect(turned.used).toBe(1);
  expect(turned.orientations[0]).toBe(0);
  await expect(page.locator('#steps-count')).toHaveText('1');
  await page.keyboard.press('z');
  const undone = await snapshot(page);
  expect(undone.used).toBe(0);
  expect(undone.undoCount).toBe(1);
  expect(undone.orientations).toEqual(initial.orientations);
  expect(undone.score).toBe(initial.score - 5);
  // Cursor is still on (1, 7). Move onto the adjacent non-optic cell and press Enter: no cost.
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  expect(await snapshot(page)).toEqual(undone);
  // Clicking a non-optic grid cell is also free, even after the undo trail is cleared.
  await page.locator('#restart-btn').click();
  expect(await snapshot(page)).toEqual(initial);
  const p = await cellPoint(page, level, 0, 0);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(80);
  expect(await snapshot(page)).toEqual(initial);
});

test.describe('mobile 375x812', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('the game fits a phone viewport, stays playable by pointer, and does not scroll sideways', async ({ page }) => {
    await page.goto('/?level=1-1');
    await waitForGame(page);
    const level = levelById['1-1'];
    const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    expect(overflow.sw).toBeLessThanOrEqual(overflow.iw + 1);
    const box = await page.locator('#board').boundingBox();
    expect(box.width).toBeGreaterThan(280);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375.5);
    await expect(page.locator('#rules-btn')).toBeVisible();
    await expect(page.locator('#undo-btn')).toBeVisible();
    await expect(page.locator('#restart-btn')).toBeVisible();
    await expect(page.locator('#level-name')).toHaveText('初光');
    await page.screenshot({ path: path.join(SHOTS, '05-mobile-375.png'), fullPage: true }); // full page with an opaque dark base color
    const initial = await snapshot(page);
    await clickOptic(page, level, 0);
    const next = await snapshot(page);
    expect(next.used).toBe(1);
    expect(next.orientations[0]).toBe(0);
    expect(initial.score).toBe(formula(level, initial));
    // A turn always costs 20 tide points but may light another beacon (+100), so score is recomputed live.
    expect(next.score).toBe(formula(level, next));
    expect(next.score).toBe(initial.score - 20 + 100 * (next.litCount - initial.litCount));
  });
});
