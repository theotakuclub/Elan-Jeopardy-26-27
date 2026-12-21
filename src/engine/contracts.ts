/**
 * Deal with the Devil contracts. Pure data — no React, no DOM.
 *
 * Before a question is shown, teams may sign. A signature doubles whatever
 * that team goes on to win or lose on that question, and is spent by the act
 * of signing: a team that signs and then says nothing has simply burned it.
 *
 * Only the signatures themselves are stored. How many contracts a team has
 * left is DERIVED from them, so the two can never drift apart.
 */
import { CONTRACTS_PER_TEAM } from './constants';
import type { Award } from './scoring';
import type { GameState } from './types';

/** Who signed on one cell. Always an array, never undefined. */
export function signaturesFor(state: GameState, key: string | null): readonly string[] {
  return (key && state.signatures[key]) || [];
}

export function hasSigned(state: GameState, key: string | null, teamId: string): boolean {
  return signaturesFor(state, key).includes(teamId);
}

/** How many contracts a team has spent: one per cell it signed on. */
export function contractsUsed(state: GameState, teamId: string): number {
  let used = 0;
  for (const signers of Object.values(state.signatures)) {
    if (signers.includes(teamId)) used += 1;
  }
  return used;
}

/** How many contracts a team has left. Never negative. */
export function contractsLeft(state: GameState, teamId: string): number {
  return Math.max(0, CONTRACTS_PER_TEAM - contractsUsed(state, teamId));
}

/**
 * May this team be toggled on for this cell? A team out of contracts cannot
 * sign a new one — but it can always be toggled back OFF, which is how a
 * mis-click is undone.
 */
export function canSign(state: GameState, key: string | null, teamId: string): boolean {
  return hasSigned(state, key, teamId) || contractsLeft(state, teamId) > 0;
}

/**
 * Double what the signed teams won or lost.
 *
 * The AWARD, not the question's value, is what doubles — so one rule covers
 * every scoring shape: a right answer pays twice, a wrong one costs twice, and
 * a partial award (three matches out of seven, two parts out of four) is
 * doubled exactly as it was earned. A team with no award has nothing to
 * double, which is precisely what a burned contract looks like.
 */
export function doubleAwards(awards: readonly Award[], signed: readonly string[]): Award[] {
  if (signed.length === 0) return [...awards];
  const signers = new Set(signed);
  return awards.map((a) => (signers.has(a.teamId) ? { ...a, amount: a.amount * 2 } : { ...a }));
}
