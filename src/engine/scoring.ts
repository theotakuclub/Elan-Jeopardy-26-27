/**
 * Scoring helpers. The host decides every outcome; these only turn that
 * decision into points. Nothing here is ever called on its own — only from an
 * AWARD_POINTS or AWARD_FINAL action the host triggered by pressing Submit.
 */
import type { AnswerCountData, AnswerPartData } from './schema';
import type { Team } from './types';

/** One signed adjustment for one team. */
export interface Award {
  teamId: string;
  /** Signed: positive awards, negative deducts. Scores may go negative. */
  amount: number;
}

/**
 * Parse what the host typed into a Dessert bet box.
 * Accepts "400", "+400", "-400", with surrounding spaces. Blank means zero.
 * Returns null for anything unparseable, so a typo never silently scores.
 */
export function parseAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return 0;
  if (!/^[+-]?\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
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

/** The exact opposite of a set of awards, used to take a settlement back. */
export function invertAwards(awards: readonly Award[]): Award[] {
  return awards.map((a) => ({ teamId: a.teamId, amount: -a.amount }));
}

/**
 * Format a score for display: thousands grouped, and a real minus sign
 * (U+2212) rather than a hyphen, which is too small to read across a hall.
 */
export function formatScore(score: number): string {
  const digits = Math.abs(score).toLocaleString('en-US');
  return score < 0 ? `\u2212${digits}` : digits;
}

/* ------------------------------------------------------------------------ *
 * Scoring a question from the host's verdicts.
 *
 * The host says who got what; the engine turns that into awards using the
 * question's own value. Nothing here runs on its own — it is only ever reached
 * from an AWARD_POINTS action the host triggered by pressing Submit.
 * ------------------------------------------------------------------------ */

/**
 * How a question is scored.
 *   binary — one team can be right, any number can be marked wrong
 *   count  — N equal parts (a matching question); the host enters how many
 *            each team got right
 *   parts  — named parts worth different amounts; the host ticks the ones
 *            each team got
 *   tally  — a fixed figure for each distinct right thing named, up to a
 *            ceiling; the host enters a number per team
 *
 * `count` and `tally` both take a number from the host and are otherwise
 * opposites, which is why they are two plans and not one:
 *
 *   |        | count (matching)        | tally                        |
 *   |--------|-------------------------|------------------------------|
 *   | worth  | value x correct / parts | points x correct             |
 *   | top    | the question's value    | may be ABOVE it, deliberately|
 *
 * Both share their ceiling across the table: there are only so many matches
 * to make and so many bullets to name.
 */
export type ScoringPlan =
  | { kind: 'binary' }
  | { kind: 'count'; parts: number }
  | { kind: 'parts'; parts: readonly AnswerPartData[] }
  | { kind: 'tally'; points: number; max: number };

/** Just enough of a question to decide how it is scored. */
export interface ScorableQuestion {
  value: number;
  answer: {
    pairs?: ReadonlyArray<readonly [string, string]> | undefined;
    parts?: readonly AnswerPartData[] | undefined;
    count?: AnswerCountData | undefined;
  };
}

export function scoringPlan(question: ScorableQuestion): ScoringPlan {
  const tally = question.answer.count;
  if (tally) return { kind: 'tally', points: tally.points, max: tally.max };
  const parts = question.answer.parts;
  if (parts?.length) return { kind: 'parts', parts };
  const pairs = question.answer.pairs;
  if (pairs?.length) return { kind: 'count', parts: pairs.length };
  return { kind: 'binary' };
}

/** What the host decided about one team. Absent means "did not answer". */
export type Verdict =
  | { kind: 'right' }
  | { kind: 'wrong' }
  /** count plans: how many of the parts this team got right. */
  | { kind: 'count'; correct: number }
  /** tally plans: how many distinct right things this team named. */
  | { kind: 'tally'; correct: number }
  /** parts plans: the labels of the parts this team got right. */
  | { kind: 'parts'; labels: readonly string[] };

/**
 * What one verdict is worth. A wrong answer costs the question's full value
 * whatever the plan, so the penalty does not shrink on a split question.
 * A count is scaled from the total rather than from a rounded per-part figure,
 * so every part is worth its fair share and a full house lands exactly on the
 * value (1000 over 7 gives 143, 286, … 1000).
 */
export function verdictAmount(plan: ScoringPlan, value: number, verdict: Verdict): number {
  switch (verdict.kind) {
    case 'right':
      return value;
    case 'wrong':
      return -value;
    case 'count': {
      if (plan.kind !== 'count' || plan.parts <= 0) return 0;
      const correct = Math.max(0, Math.min(plan.parts, Math.trunc(verdict.correct)));
      return Math.round((value * correct) / plan.parts);
    }
    case 'parts': {
      if (plan.kind !== 'parts') return 0;
      const wanted = new Set(verdict.labels);
      return plan.parts.reduce((sum, part) => (wanted.has(part.label) ? sum + part.points : sum), 0);
    }
    case 'tally': {
      if (plan.kind !== 'tally') return 0;
      // Not scaled from the value and not capped by it: the ceiling is the
      // question's own, and it may be above what the cell is worth.
      const correct = Math.max(0, Math.min(plan.max, Math.trunc(verdict.correct)));
      return plan.points * correct;
    }
  }
}

/**
 * Turn the host's verdicts into awards. A team with no verdict, or one worth
 * nothing, produces no award and is left alone.
 */
export function awardsFor(
  plan: ScoringPlan,
  value: number,
  verdicts: Readonly<Record<string, Verdict | undefined>>,
): Award[] {
  const awards: Award[] = [];
  for (const [teamId, verdict] of Object.entries(verdicts)) {
    if (!verdict) continue;
    const amount = verdictAmount(plan, value, verdict);
    if (amount !== 0) awards.push({ teamId, amount });
  }
  return awards;
}

/**
 * How many of a question's answers the host has handed out so far.
 *
 * Both plans that take a number share one pool, and for the same reason:
 * the things being counted exist once. A 7-match question can pay out 7
 * matches in total however they are split, and Zafkiel has twelve bullets
 * however many teams are at the table — give one team all twelve and there
 * is nothing left for anybody else. (The tally used to be per team. The
 * host's ruling on seeing the sheet: there has to be a check.)
 */
export function allottedCount(verdicts: Readonly<Record<string, Verdict | undefined>>): number {
  let total = 0;
  for (const verdict of Object.values(verdicts)) {
    if (verdict?.kind === 'count' || verdict?.kind === 'tally') {
      total += Math.max(0, Math.trunc(verdict.correct));
    }
  }
  return total;
}

/** How many answers are still free to hand out. Never negative. */
export function remainingCount(
  plan: ScoringPlan,
  verdicts: Readonly<Record<string, Verdict | undefined>>,
): number {
  const pool = plan.kind === 'count' ? plan.parts : plan.kind === 'tally' ? plan.max : null;
  if (pool === null) return 0;
  return Math.max(0, pool - allottedCount(verdicts));
}
