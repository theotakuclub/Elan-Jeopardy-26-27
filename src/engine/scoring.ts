/**
 * Scoring helpers. Scoring is ALWAYS manual: nothing here is ever called
 * automatically by the engine, only in response to an AWARD_POINTS action the
 * host triggered by pressing Submit.
 */
import type { Team } from './types';

/** One signed adjustment for one team. */
export interface Award {
  teamId: string;
  /** Signed: positive awards, negative deducts. Scores may go negative. */
  amount: number;
}

/**
 * Parse what the host typed into a scoring input.
 * Accepts "400", "+400", "-400", with surrounding spaces. Blank means "no change".
 * Returns null for anything unparseable, so a typo never silently scores.
 */
export function parseAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return 0;
  if (!/^[+-]?\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** Turn the host's typed inputs into the awards an AWARD_POINTS action carries. */
export function awardsFromInputs(inputs: Record<string, string>): Award[] {
  const awards: Award[] = [];
  for (const [teamId, raw] of Object.entries(inputs)) {
    const amount = parseAmount(raw);
    if (amount !== null && amount !== 0) awards.push({ teamId, amount });
  }
  return awards;
}

/** Apply awards to teams, returning a new array. Scores are allowed to go negative. */
export function applyAwards(teams: readonly Team[], awards: readonly Award[]): Team[] {
  if (awards.length === 0) return [...teams];
  const byTeam = new Map<string, number>();
  for (const a of awards) {
    byTeam.set(a.teamId, (byTeam.get(a.teamId) ?? 0) + a.amount);
  }
  return teams.map((t) => {
    const delta = byTeam.get(t.id);
    return delta === undefined ? t : { ...t, score: t.score + delta };
  });
}

/**
 * Final Jeopardy settles on one winner: exactly one team can win the round.
 * Everyone's wagers form a pot. The winner takes the whole pot — every team's
 * wager added up, its own included — and every other team loses the wager it
 * made. A team that wagered nothing loses nothing.
 *
 * This is the one place the game does arithmetic for the host, and it still
 * only runs when the host picks a winner and presses apply.
 */
export function finalAwards(
  teams: readonly Team[],
  wagers: Readonly<Record<string, number>>,
  winnerTeamId: string,
): Award[] {
  const pot = finalPot(teams, wagers);
  const awards: Award[] = [];
  for (const team of teams) {
    if (team.id === winnerTeamId) {
      if (pot !== 0) awards.push({ teamId: team.id, amount: pot });
      continue;
    }
    const wager = wagers[team.id] ?? 0;
    if (wager !== 0) awards.push({ teamId: team.id, amount: -wager });
  }
  return awards;
}

/** The pot the winner takes: every team's wager added up, the winner's included. */
export function finalPot(teams: readonly Team[], wagers: Readonly<Record<string, number>>): number {
  return teams.reduce((sum, team) => sum + (wagers[team.id] ?? 0), 0);
}

/** The exact opposite of a set of awards, used to undo a mis-picked winner. */
export function invertAwards(awards: readonly Award[]): Award[] {
  return awards.map((a) => ({ teamId: a.teamId, amount: -a.amount }));
}

/** Format a score for display. Negative scores keep their minus sign. */
export function formatScore(score: number): string {
  return String(score);
}
