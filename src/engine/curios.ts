/**
 * The curios that move points around on their own, rather than changing what
 * a question pays. Pure data — no React, no DOM.
 *
 * settleAwards() in effects.ts covers the three that bend a question's payout.
 * These two do not touch a question at all:
 *
 *   Soul Chain    levels two teams' scores, there and then
 *   Last Dance    takes two teams off the board for a question of their own
 *
 * Everything here returns AWARDS rather than new scores, so undoing one is
 * the same exact arithmetic as undoing anything else in the game — and it
 * stays exact even when a dozen questions have been scored in between.
 */
import { DANCE_KEY_PREFIX, LAST_DANCE_VALUE } from './constants';
import { gamePhase } from './phase';
import type { Award } from './scoring';
import type { QuestionData } from './schema';
import type { GameState } from './types';

/** No curio may be used once the Dessert is served. */
export function curiosLocked(state: GameState): boolean {
  return gamePhase(state) === 'dessert';
}

/** Where a dance result is filed. Deliberately not a board cell key. */
export function danceKey(questionId: string): string {
  return `${DANCE_KEY_PREFIX}${questionId}`;
}

/**
 * The Soul Chain: two teams end on the same score, the average of the two.
 *
 * Returned as the signed change to each, not as the final figures, so undoing
 * it later subtracts exactly what it added however much has happened since.
 * An odd total rounds, so both still land on a whole point.
 */
export function soulChainAwards(state: GameState, holderId: string, targetId: string): Award[] {
  const holder = state.teams.find((t) => t.id === holderId);
  const target = state.teams.find((t) => t.id === targetId);
  if (!holder || !target || holder.id === target.id) return [];

  const levelled = Math.round((holder.score + target.score) / 2);
  const awards: Award[] = [];
  if (levelled !== holder.score) awards.push({ teamId: holder.id, amount: levelled - holder.score });
  if (levelled !== target.score) awards.push({ teamId: target.id, amount: levelled - target.score });
  return awards;
}

/** The next dance question nobody has danced yet, or null when they are all gone. */
export function nextDanceQuestion(
  questions: readonly QuestionData[],
  state: GameState,
): QuestionData | null {
  return questions.find((q) => !state.dancesPlayed.includes(q.id)) ?? null;
}

/**
 * What a dance pays. Both teams rise or fall together — that is the whole
 * point of it — and a pair that says nothing is left alone.
 *
 * This never goes near settleAwards: a dance is off the board, so no contract,
 * Life Orb, Chalice or Saturn touches it.
 */
export function danceAwards(
  holderId: string,
  partnerId: string,
  verdict: 'right' | 'wrong' | 'none',
): Award[] {
  if (verdict === 'none') return [];
  const amount = verdict === 'right' ? LAST_DANCE_VALUE : -LAST_DANCE_VALUE;
  return [
    { teamId: holderId, amount },
    { teamId: partnerId, amount },
  ];
}
