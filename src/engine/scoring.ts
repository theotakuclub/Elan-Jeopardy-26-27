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

/** Format a score for display. Negative scores keep their minus sign. */
export function formatScore(score: number): string {
  return String(score);
}
