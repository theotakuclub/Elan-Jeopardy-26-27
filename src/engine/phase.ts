/**
 * Which phase of the Gala the game is in. Pure data — no React, no DOM.
 *
 * The phase is DERIVED, never stored: it is a reading of the game rather than
 * a thing the host sets, so it can never disagree with the board. The one
 * stored fact it rests on is `auctionClosed`, because "the auction is over" is
 * a decision, not something the used cells can tell us.
 */
import { MIDNIGHT_AFTER_TILES } from './constants';
import { completedCount, isFinalUsed } from './progress';
import type { GameState } from './types';

export type GamePhase = 'appetizers' | 'midnight' | 'main' | 'dessert';

/**
 * The phase, read from the game:
 *
 * - `appetizers` — fewer than MIDNIGHT_AFTER_TILES tiles played.
 * - `midnight`   — the threshold is reached and the auction has not been closed.
 * - `main`       — the auction is closed. Unplaying tiles cannot go back:
 *                  the auction happened.
 * - `dessert`    — Final Jeopardy is open, or has been played.
 *
 * Checked most-advanced first, so the tile count only decides the
 * appetizers/midnight boundary and never pulls a later phase backwards.
 */
export function gamePhase(state: GameState): GamePhase {
  if (state.open?.kind === 'final' || isFinalUsed(state)) return 'dessert';
  if (state.auctionClosed) return 'main';
  if (completedCount(state) >= MIDNIGHT_AFTER_TILES) return 'midnight';
  return 'appetizers';
}
