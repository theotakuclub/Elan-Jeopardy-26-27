/**
 * How far through the game the board is. Pure data — no React, no DOM.
 *
 * This is a leaf on purpose: the phase is read from it, and the reducer is
 * read from the phase, so it must not depend on either.
 */
import { FINAL_CELL_KEY, cellKey } from './cellKey';
import { DANCE_KEY_PREFIX } from './constants';
import type { GameState } from './types';

export function isUsed(state: GameState, categoryId: string, questionId: string): boolean {
  return state.used[cellKey(categoryId, questionId)] === true;
}

export function isFinalUsed(state: GameState): boolean {
  return state.used[FINAL_CELL_KEY] === true;
}

/**
 * How many BOARD questions have been played. Final Jeopardy is not one of
 * them, and neither is a Last Dance: that is played off the board, so it must
 * not drag the game towards midnight.
 */
export function completedCount(state: GameState): number {
  return Object.keys(state.used).filter(
    (key) => key !== FINAL_CELL_KEY && !key.startsWith(DANCE_KEY_PREFIX),
  ).length;
}
