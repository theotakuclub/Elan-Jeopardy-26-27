/**
 * How to play, driven in a real browser.
 *
 * The engine tests already prove the Banquet cannot be touched by the
 * practice. What they cannot see is the screen: that the way in is there
 * while the Appetizers are on, that one tile of every kind opens and plays,
 * that the band says something different once the answer is up, and that
 * leaving puts the host back on a board that has not moved.
 */
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const STORAGE_KEY = 'elan-jeopardy:game-state';

/** A game under way: names changed, one tile played, scores on the board. */
const SAVE = {
  version: 1,
  teams: [400, 0, 0, -200, 0, 0, 0, 0].map((score, i) => ({
    id: `team-${i + 1}`,
    name: i === 0 ? 'The Gluttons' : `Team ${i + 1}`,
    score,
  })),
  opened: true,
  used: { 'pee-pee-poo-poo-hard:pp-1': true },
  wagers: {},
  folded: [],
  counts: {},
  dessertResult: null,
  dessertRevealed: 0,
  results: {},
  signatures: { 'pee-pee-poo-poo-hard:pp-1': ['team-1'] },
  holdings: {},
  auctionIndex: 0,
  chalice: null,
  saturnCell: null,
  dance: null,
  auctionClosed: false,
};

async function open(page: Page, save: unknown = SAVE): Promise<void> {
  await page.addInitScript(
    ([key, state]) => window.localStorage.setItem(key as string, JSON.stringify(state)),
    [STORAGE_KEY, save] as const,
  );
  await page.goto('/');
  await expect(page.locator('.board')).toBeVisible();
}

/** The scores on whichever board is showing, in team order. */
async function scores(page: Page): Promise<string[]> {
  return page.locator('.team-card__score').allInnerTexts();
}

test('the way in is on the Appetizers board, and it leads to the practice', async ({ page }) => {
  await open(page);
  const button = page.getByRole('button', { name: 'How to play' });
  await expect(button).toBeVisible();

  await button.click();
  await expect(page.getByRole('heading', { name: 'How to Play' })).toBeVisible();
  await expect(page.getByText('Practice round · nothing counts')).toBeVisible();
  await expect(page.locator('.practice__tile')).toHaveCount(10);
  await expect(page.locator('.practice__progress')).toHaveText('0 of 10 tried');
});

test('every tile opens, coaches, and is counted once it is tried', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'How to play' }).click();

  const tiles = await page.locator('.practice__tile').evaluateAll((els) =>
    els.map((el) => el.getAttribute('aria-label') ?? ''),
  );
  expect(tiles).toHaveLength(10);

  for (const [i, label] of tiles.entries()) {
    await page.getByRole('button', { name: label, exact: true }).click();

    // Every tile starts at the Deal, and the band says so.
    await expect(page.locator('.coach')).toHaveAttribute('data-coach-stage', 'deal');
    await expect(page.locator('.coach__label')).toHaveText('Every question starts here');
    await page.getByRole('button', { name: 'Show question' }).click();

    // The clue: the band names the kind, which is what the tile said too.
    await expect(page.locator('.coach')).toHaveAttribute('data-coach-stage', 'clue');
    const kind = (await page.locator('.coach__label').innerText()).trim();
    expect(label.toUpperCase()).toContain(kind.toUpperCase());
    const asked = await page.locator('.coach__text').innerText();

    // The answer: the band changes to the sums, and says something else.
    await page.getByRole('button', { name: 'Show answer' }).click();
    await expect(page.locator('.coach')).toHaveAttribute('data-coach-stage', 'answer');
    await expect(page.locator('.coach__label')).toHaveText('How it is scored');
    expect(await page.locator('.coach__text').innerText()).not.toBe(asked);

    // The last untried tile finishes the practice and says so.
    const done = page.getByRole('button', { name: i === 9 ? 'Finish practice ✓' : 'Done · next tile →' });
    await done.click();
    await expect(page.locator('.practice__progress')).toHaveText(`${i + 1} of 10 tried`);
  }

  await expect(page.getByText('You are ready for the feast.')).toBeVisible();
});

test('a practice tile scores like the real thing, and a contract doubles it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Starter Course, 200, Words', exact: true }).click();

  await page.getByRole('button', { name: /^The Gluttons: sign the contract/ }).click();
  await page.getByRole('button', { name: 'Show question' }).click();
  await page.getByRole('button', { name: 'Award points' }).click();

  await page.getByRole('button', { name: /^Right/ }).first().click();
  await page.getByRole('button', { name: /Submit/ }).click();
  await page.getByRole('button', { name: 'Home' }).click();

  // 200, doubled by the contract — and on the practice's own zeroed scores,
  // not on the 400 this team is carrying in the real game.
  expect((await scores(page))[0]).toBe('400');
});

test('leaving throws the practice away and puts the Banquet back untouched', async ({ page }) => {
  await open(page);
  const before = await scores(page);
  const saved = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);

  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Starter Course, 200, Words', exact: true }).click();
  await page.getByRole('button', { name: 'Show question' }).click();
  await page.getByRole('button', { name: 'Award points' }).click();
  await page.getByRole('button', { name: /^Right/ }).first().click();
  await page.getByRole('button', { name: /Submit/ }).click();
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.locator('.practice__progress')).toHaveText('1 of 10 tried');

  await page.getByRole('button', { name: 'Back to the Banquet' }).first().click();
  await expect(page.locator('.board')).toBeVisible();
  expect(await scores(page)).toEqual(before);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)).toBe(saved);

  // And going back in starts the lesson over.
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.locator('.practice__progress')).toHaveText('0 of 10 tried');
});

test('restart practice starts the lesson over without leaving it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Starter Course, 200, Words', exact: true }).click();
  await page.getByRole('button', { name: 'Show question' }).click();
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.locator('.practice__progress')).toHaveText('1 of 10 tried');

  await page.getByRole('button', { name: 'Restart practice' }).click();
  await expect(page.locator('.practice__progress')).toHaveText('0 of 10 tried');
  await expect(page.getByRole('heading', { name: 'How to Play' })).toBeVisible();
});

test('a clip nobody has added yet says so, and the question still works', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Starter Course, 400, Song', exact: true }).click();
  await page.getByRole('button', { name: 'Show question' }).click();

  await expect(page.locator('.gramophone__missing')).toHaveText(
    'Clip not added yet: public/media/tutorial/practice-opening.mp3',
  );
  await page.getByRole('button', { name: 'Show answer' }).click();
  await expect(page.locator('.question-view__answer-text')).toContainText('Demon Slayer');
});

test('the way in is gone once Midnight has come', async ({ page }) => {
  // Past the auction: the room has played by now, and the button goes.
  await open(page, { ...SAVE, auctionClosed: true, auctionIndex: 6 });
  await expect(page.locator('.board')).toBeVisible();
  await expect(page.getByRole('button', { name: 'How to play' })).toHaveCount(0);
});
