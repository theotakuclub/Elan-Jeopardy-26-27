/**
 * Dessert — the Gala's Final Jeopardy. Pure data — no React, no DOM.
 *
 * It is not a pot. Every team bets in secret, the teams who cannot afford the
 * risk may fold, and then each winner takes from each loser the SMALLER of
 * their two bets. Nobody can lose more than they put in, and nobody can win
 * more than they were willing to risk against each opponent.
 *
 * Nothing here moves a score on its own: it only works out what the host's
 * entries are worth, and the reducer applies that when Apply is pressed.
 */
import { DESSERT_BROKE_MAX_BET, DESSERT_OFFER_TEAMS } from './constants';
import { formatScore } from './scoring';
import type { Award } from './scoring';
import type { GameState, Team } from './types';

/* ------------------------------------------------------------------------ *
 * The six steps of Dessert.
 *
 * The host walks them in order — bets, the Offer, the clue, the jester's
 * sealed hand, the counts, the reveal — and the step bar at the top can take
 * them back to any step already walked. The order lives here so the reducer
 * and the step bar read it from the same place.
 * ------------------------------------------------------------------------ */

export const DESSERT_STAGES = ['wager', 'offer', 'clue', 'jester', 'counts', 'results'] as const;

export type DessertStage = (typeof DESSERT_STAGES)[number];

/** Where a step sits in the walk, for comparing one with another. */
export function dessertStageIndex(stage: DessertStage): number {
  return DESSERT_STAGES.indexOf(stage);
}


/**
 * Why this bet cannot stand, in words the host can read out — or null when it
 * can. A team bets what it has; a team with nothing left is allowed a small
 * stake on credit, so that being wiped out before Dessert is not the end.
 */
export function betProblem(team: Team, bet: number): string | null {
  if (!Number.isInteger(bet)) return `${team.name}'s bet must be a whole number`;
  if (bet < 0) return `${team.name} cannot bet less than nothing`;

  if (team.score > 0) {
    if (bet > team.score) return `${team.name} has only ${formatScore(team.score)} to bet`;
    return null;
  }

  // At zero or in the red.
  if (DESSERT_BROKE_MAX_BET === 0) return `${team.name} has nothing left to bet`;
  if (bet > DESSERT_BROKE_MAX_BET) {
    return `${team.name} is out of points and may bet at most ${formatScore(DESSERT_BROKE_MAX_BET)}`;
  }
  return null;
}

/** Every bet's problem, by team id. Empty when they all stand. */
export function betProblems(teams: readonly Team[], bets: Readonly<Record<string, number>>): Record<string, string> {
  const problems: Record<string, string> = {};
  for (const team of teams) {
    const problem = betProblem(team, bets[team.id] ?? 0);
    if (problem) problems[team.id] = problem;
  }
  return problems;
}

/**
 * The teams the jester makes his Offer to: the bottom DESSERT_OFFER_TEAMS by
 * score. Everyone level with the last of them is included — being tied for
 * third-from-bottom and missing the Offer on alphabetical luck would be a
 * nonsense.
 */
export function offerEligible(state: GameState): string[] {
  if (state.teams.length === 0) return [];
  const sorted = [...state.teams].sort((a, b) => a.score - b.score);
  const boundary = sorted[Math.min(DESSERT_OFFER_TEAMS, sorted.length) - 1].score;
  return sorted.filter((t) => t.score <= boundary).map((t) => t.id);
}

export function isFolded(state: GameState, teamId: string): boolean {
  return state.folded.includes(teamId);
}

/** Teams still in the round: everyone who did not take the Offer. */
export function standingTeams(state: GameState): Team[] {
  return state.teams.filter((t) => !isFolded(state, t.id));
}

/** Can the host enter a result yet? */
export function dessertReady(state: GameState): boolean {
  const standing = standingTeams(state);
  if (standing.length === 0) return false;
  return standing.every((t) => Number.isInteger(state.counts[t.id]));
}

/** The highest count among the teams still standing, or null if none is in. */
export function topCount(state: GameState): number | null {
  const counts = standingTeams(state)
    .map((t) => state.counts[t.id])
    .filter((n): n is number => Number.isInteger(n));
  return counts.length === 0 ? null : Math.max(...counts);
}

/** Who won: every standing team on the top count. A tie means several. */
export function dessertWinners(state: GameState): string[] {
  const top = topCount(state);
  if (top === null) return [];
  return standingTeams(state)
    .filter((t) => state.counts[t.id] === top)
    .map((t) => t.id);
}

/**
 * What the round pays.
 *
 * Each winner takes, from each losing team, the smaller of the two bets — so
 * a loser never pays more than it staked, and a winner never collects more
 * than it was prepared to lose. When several teams tie, each of those
 * transfers is split between them, which keeps a loser's total bill the same
 * whether one team won or four did.
 *
 * Every transfer is one rounded figure added to a winner and taken from a
 * loser, so the points balance exactly: nothing is created, nothing vanishes.
 */
export function dessertAwards(state: GameState): Award[] {
  if (!dessertReady(state)) return [];
  const winners = dessertWinners(state);
  if (winners.length === 0) return [];

  const standing = standingTeams(state);
  const losers = standing.filter((t) => !winners.includes(t.id));
  if (losers.length === 0) return [];

  const bet = (teamId: string) => state.wagers[teamId] ?? 0;
  const deltas = new Map<string, number>();
  const add = (teamId: string, amount: number) => deltas.set(teamId, (deltas.get(teamId) ?? 0) + amount);

  for (const loser of losers) {
    for (const winnerId of winners) {
      const transfer = Math.round(Math.min(bet(loser.id), bet(winnerId)) / winners.length);
      if (transfer === 0) continue;
      add(winnerId, transfer);
      add(loser.id, -transfer);
    }
  }

  const awards: Award[] = [];
  for (const team of state.teams) {
    const delta = deltas.get(team.id);
    if (delta) awards.push({ teamId: team.id, amount: delta });
  }
  return awards;
}

/**
 * The order the room finds out: the lowest count first, so the reveal climbs
 * towards the winner. Folded teams are not in it — they are not in the round.
 */
export function revealOrder(state: GameState): string[] {
  return standingTeams(state)
    .filter((t) => Number.isInteger(state.counts[t.id]))
    .sort((a, b) => {
      const byCount = (state.counts[a.id] ?? 0) - (state.counts[b.id] ?? 0);
      return byCount !== 0 ? byCount : a.id.localeCompare(b.id);
    })
    .map((t) => t.id);
}

/* ------------------------------------------------------------------------ *
 * Who wins the Gala.
 *
 * Two different prizes, settled in one place so nothing can disagree about
 * them. `dessertWinners` is THE POT: whoever counted the most anime. This is
 * THE GALA: whoever is in front when the pot has been paid, which may well
 * be somebody who never took a chip. A team can win the pot and still finish
 * last; a team can fold at the Offer and still win the night.
 *
 * Called after the payout, so the scores it reads are final. The Winner
 * screen, the tie layout, the footer line and the Thanks curtain all read it
 * from here.
 * ------------------------------------------------------------------------ */

/** Every team on the highest score, in board order. A tie means several. */
export function selectGalaWinners(state: GameState): string[] {
  if (state.teams.length === 0) return [];
  const top = Math.max(...state.teams.map((t) => t.score));
  return state.teams.filter((t) => t.score === top).map((t) => t.id);
}

/** How many champions will stand on the pedestal before it is crowded out. */
export const GALA_PEDESTAL_MAX = 3;

/**
 * The pedestal, when a whole table ties — eight cards side by side would be
 * unreadable, so three stand up and the rest are counted.
 */
export function galaPedestal(
  winners: readonly string[],
  max: number = GALA_PEDESTAL_MAX,
): { shown: string[]; more: number } {
  if (winners.length <= max) return { shown: [...winners], more: 0 };
  return { shown: winners.slice(0, max), more: winners.length - max };
}
