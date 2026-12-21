/**
 * The Midnight Auction. Pure data — no React, no DOM.
 *
 * Bidding itself happens out loud: guides raise hands and the room settles on
 * a price. The app records the outcome, so everything here is about one
 * question — may this team buy this curio at this price? — and about keeping
 * the refund exact if the host got it wrong.
 */
import type { Award } from './scoring';
import type { CurioData } from './schema';
import type { GameState, Team } from './types';

/** What one team paid for one curio, and whether it has been spent. */
export interface Holding {
  teamId: string;
  price: number;
  used: boolean;
  /**
   * The curio's name as it read at the sale. Stored so the engine can say
   * what it is talking about — "Took back the sale of the Jester's Mask" —
   * without reaching for the content files, which it must not do.
   */
  name?: string;
  /**
   * The points this curio moved when it was used, as signed changes. Only the
   * Soul Chain sets this: it is how using it can be undone exactly, however
   * many questions have been scored since.
   */
  awards?: Award[];
}

/** The curio a team holds, or null. One per team is the rule. */
export function curioHeldBy(state: GameState, teamId: string): string | null {
  for (const [curioId, holding] of Object.entries(state.holdings)) {
    if (holding.teamId === teamId) return curioId;
  }
  return null;
}

export function holdingOf(state: GameState, curioId: string): Holding | null {
  return state.holdings[curioId] ?? null;
}

export function isSold(state: GameState, curioId: string): boolean {
  return curioId in state.holdings;
}

function teamOf(state: GameState, teamId: string): Team | undefined {
  return state.teams.find((t) => t.id === teamId);
}

/**
 * Why this sale cannot go through, in words the host can read out — or null
 * when it can. This is the ONE gate: the reducer runs it before recording a
 * sale, and the auction sheet runs it to explain itself, so the two can never
 * disagree about what is allowed.
 */
export function saleProblem(
  state: GameState,
  curio: CurioData,
  teamId: string,
  price: number,
): string | null {
  const team = teamOf(state, teamId);
  if (!team) return 'that team is not in this game';

  if (isSold(state, curio.id)) {
    const holder = teamOf(state, state.holdings[curio.id].teamId);
    return `the ${curio.name} has already gone to ${holder?.name ?? 'another team'} — undo that sale first`;
  }

  const held = curioHeldBy(state, teamId);
  if (held) return `${team.name} already holds a curio — one each`;

  // Points are real money here: a team with nothing cannot bid at all.
  if (team.score <= 0) return `${team.name} has no points to spend`;

  if (!Number.isInteger(price)) return 'the price must be a whole number of points';
  if (price < curio.startingBid) {
    return `${price} is below the starting bid of ${curio.startingBid}`;
  }
  if (price > team.score) {
    return `${team.name} only has ${team.score} points`;
  }
  return null;
}

/** How many curios are still unsold. */
export function unsoldCount(curios: readonly CurioData[], state: GameState): number {
  return curios.reduce((n, curio) => (isSold(state, curio.id) ? n : n + 1), 0);
}
