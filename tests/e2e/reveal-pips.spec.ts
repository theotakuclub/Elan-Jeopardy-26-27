/**
 * The reveal card's pips must turn WITH the card.
 *
 * They used to be drawn by `.dessert-results__row` — the grid cell — so the
 * seat number and the two suits stood still, pinned to the page, while the
 * card rotated behind them: at every angle in between, a face-down back with
 * a corner pip floating over it. They are drawn by the card's front face now.
 *
 * This check stops the flip half way through and measures. A pseudo-element
 * has no DOM node to call getBoundingClientRect on, so the boxes come from
 * the Chrome DevTools Protocol, which models them like any other box.
 */
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import type { CDPSession } from '@playwright/test';

const STORAGE_KEY = 'elan-jeopardy:game-state';
const DATA = new URL('../../public/data/', import.meta.url);

/** `category:question` for every cell on the board. */
function allCellsPlayed(): Record<string, true> {
  const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, DATA), 'utf8'));
  const board = read('board.json') as { categories: string[] };
  const used: Record<string, true> = {};
  for (const file of board.categories) {
    const cat = read(`categories/${file}`) as { id: string; questions: Array<{ id: string }> };
    for (const q of cat.questions) used[`${cat.id}:${q.id}`] = true;
  }
  return used;
}

/** The design's example table, far enough along to reach the reveal. */
const SAVE = {
  version: 1,
  teams: [3400, 2200, 5100, 900, -600, 4200, 2800, 1500].map((score, i) => ({
    id: `team-${i + 1}`,
    name: `Team ${i + 1}`,
    score,
  })),
  opened: true,
  // Every plate played, so the Dessert is what the board offers. Read off the
  // real board rather than written out, so new content cannot stale this.
  used: allCellsPlayed(),
  wagers: {
    'team-1': 1500, 'team-2': 1000, 'team-3': 800, 'team-4': 500,
    'team-5': 1000, 'team-6': 2000, 'team-7': 2800, 'team-8': 1000,
  },
  folded: ['team-4', 'team-8'],
  counts: { 'team-1': 9, 'team-2': 6, 'team-3': 11, 'team-5': 13, 'team-6': 4, 'team-7': 10 },
  dessertResult: null,
  dessertRevealed: 0,
  results: {},
  signatures: {},
  holdings: {},
  auctionIndex: 6,
  chalice: null,
  saturnCell: null,
  dance: null,
  auctionClosed: true,
};

interface Box { left: number; top: number; right: number; bottom: number }

/** The axis-aligned box of a node, pseudo-elements included. */
async function boxOf(client: CDPSession, backendNodeId: number): Promise<Box | null> {
  const { model } = await client.send('DOM.getBoxModel', { backendNodeId }).catch(() => ({ model: null }));
  if (!model) return null;
  const xs = model.border.filter((_, i) => i % 2 === 0);
  const ys = model.border.filter((_, i) => i % 2 === 1);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

test('every pip turns inside its card', async ({ page }) => {
  await page.addInitScript(
    ([key, save]) => window.localStorage.setItem(key as string, JSON.stringify(save)),
    [STORAGE_KEY, SAVE] as const,
  );
  await page.goto('/');

  // Every plate is played, so the board offers the Dessert straight away.
  await page.locator('.dessert-ready__serve').click();
  // Counts are already in, so the Dessert opens on them: settle and reveal.
  await page.locator('.scoring-panel__settle').click();
  await expect(page.locator('.dessert-results__row').first()).toBeVisible();

  await page.locator('.dessert-results__next').click();
  // Half way through the turn, and held there.
  await page.evaluate(() => {
    for (const a of document.getAnimations()) {
      const name = (a as unknown as { animationName?: string }).animationName;
      a.pause();
      if (name === 'dessert-turn') {
        const timing = a.effect?.getComputedTiming();
        a.currentTime = (timing?.activeDuration as number) / 2;
      }
    }
  });

  // The pips are printed by the face, and nothing is left on the grid cell.
  const drawn = await page.evaluate(() => {
    const row = document.querySelector('.dessert-results__row')!;
    const face = row.querySelector('.dessert-results__face[data-face="front"]')!;
    const read = (el: Element, pseudo: string) => getComputedStyle(el, pseudo).content;
    return {
      rowBefore: read(row, '::before'),
      rowAfter: read(row, '::after'),
      faceBefore: read(face, '::before'),
      faceAfter: read(face, '::after'),
    };
  });
  expect(drawn.rowBefore).toBe('none');
  expect(drawn.rowAfter).toBe('none');
  expect(drawn.faceBefore).not.toBe('none');
  expect(drawn.faceAfter).not.toBe('none');

  const client = await page.context().newCDPSession(page);
  const { root } = await client.send('DOM.getDocument', { depth: -1 });
  const { nodeIds } = await client.send('DOM.querySelectorAll', {
    nodeId: root.nodeId,
    selector: '.dessert-results__face[data-face="front"]',
  });
  expect(nodeIds.length).toBeGreaterThan(0);

  let measured = 0;
  for (const nodeId of nodeIds) {
    const { node } = await client.send('DOM.describeNode', { nodeId });
    const card = await boxOf(client, node.backendNodeId);
    if (!card) continue; // a card still face down has nothing to measure
    for (const pseudo of node.pseudoElements ?? []) {
      const pip = await boxOf(client, pseudo.backendNodeId);
      if (!pip) continue;
      measured += 1;
      // One pixel of slack: the card is mid-rotation, so both boxes are the
      // flattened shadow of a turning plane.
      expect(pip.left).toBeGreaterThanOrEqual(card.left - 1);
      expect(pip.top).toBeGreaterThanOrEqual(card.top - 1);
      expect(pip.right).toBeLessThanOrEqual(card.right + 1);
      expect(pip.bottom).toBeLessThanOrEqual(card.bottom + 1);
    }
  }
  // Six teams are in, two corners each.
  expect(measured).toBe(12);
});
