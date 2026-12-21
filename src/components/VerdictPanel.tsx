/**
 * Scoring a board question. The host says who got what; the question's own
 * value decides the arithmetic, so there is nothing to type.
 *
 * Three shapes, chosen by the engine's scoringPlan:
 *   binary — Right (one team only) and Wrong (any number)
 *   count  — how many of N equal parts each team got, plus Wrong
 *   parts  — which named parts each team got, plus Wrong
 *
 * NOTHING is applied until the host presses Submit. It reuses the scoring
 * sheet's markup, so it looks like the rest of the game.
 */
import { useState } from 'react';
import { awardsFor, formatScore, remainingCount, verdictAmount } from '../engine';
import type { Award, ScoringPlan, Team, Verdict } from '../engine';

interface VerdictPanelProps {
  plan: ScoringPlan;
  value: number;
  teams: Team[];
  context: string;
  /** What was decided last time this question was scored, if it was. */
  initial: Record<string, Verdict>;
  onCancel: () => void;
  onSubmit: (awards: Award[], verdicts: Record<string, Verdict>) => void;
}

function signed(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

export function VerdictPanel({
  plan,
  value,
  teams,
  context,
  initial,
  onCancel,
  onSubmit,
}: VerdictPanelProps) {
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>(() => ({ ...initial }));

  const set = (teamId: string, verdict: Verdict | undefined) =>
    setVerdicts((prev) => {
      const next = { ...prev };
      if (verdict) next[teamId] = verdict;
      else delete next[teamId];
      return next;
    });

  /** Right is exclusive on a binary question: one team can be right. */
  const setRight = (teamId: string) =>
    setVerdicts((prev) => {
      const already = prev[teamId]?.kind === 'right';
      const next: Record<string, Verdict> = {};
      for (const [id, v] of Object.entries(prev)) if (v.kind !== 'right') next[id] = v;
      if (!already) next[teamId] = { kind: 'right' };
      else delete next[teamId];
      return next;
    });

  const toggleWrong = (teamId: string) =>
    set(teamId, verdicts[teamId]?.kind === 'wrong' ? undefined : { kind: 'wrong' });

  const allottedExcept = (teamId: string) => {
    let total = 0;
    for (const [id, v] of Object.entries(verdicts)) {
      if (id !== teamId && v?.kind === 'count') total += v.correct;
    }
    return total;
  };

  /**
   * The matches are one shared pool: a 7-match question hands out 7 matches in
   * total however they are split, so a team can only be raised while matches
   * are still free.
   */
  const setCount = (teamId: string, correct: number) => {
    if (plan.kind !== 'count') return;
    const others = allottedExcept(teamId);
    const clamped = Math.max(0, Math.min(plan.parts - others, correct));
    set(teamId, clamped === 0 ? undefined : { kind: 'count', correct: clamped });
  };

  const togglePart = (teamId: string, label: string) => {
    const current = verdicts[teamId];
    const labels = current?.kind === 'parts' ? [...current.labels] : [];
    const at = labels.indexOf(label);
    if (at >= 0) labels.splice(at, 1);
    else labels.push(label);
    set(teamId, labels.length === 0 ? undefined : { kind: 'parts', labels });
  };

  const countOf = (teamId: string) => {
    const v = verdicts[teamId];
    return v?.kind === 'count' ? v.correct : 0;
  };
  const hasPart = (teamId: string, label: string) => {
    const v = verdicts[teamId];
    return v?.kind === 'parts' && v.labels.includes(label);
  };

  const awards = awardsFor(plan, value, verdicts);
  const scored = awards.length;
  const left = remainingCount(plan, verdicts);
  const scoredLine =
    scored === 0
      ? 'Nobody is scored yet.'
      : `${scored} ${scored === 1 ? 'team' : 'teams'} will change.`;
  const summary =
    plan.kind === 'count'
      ? `${left} of ${plan.parts} ${left === 1 ? 'match' : 'matches'} left to hand out. ${scoredLine} Nothing changes until you press Submit.`
      : `${scoredLine} Nothing changes until you press Submit.`;

  return (
    <section
      className="scoring-panel"
      data-mode={plan.kind}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            Who got it right?
          </h2>
          <span className="scoring-panel__context">{context}</span>
        </header>

        <div className="scoring-panel__rows">
          {teams.map((team) => {
            const verdict = verdicts[team.id];
            const delta = verdict ? verdictAmount(plan, value, verdict) : 0;
            const isWrong = verdict?.kind === 'wrong';
            return (
              <div className="scoring-panel__row" key={team.id} data-selected={verdict ? 'true' : undefined}>
                <span className="scoring-panel__team">
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </span>

                <span className="scoring-panel__verdict">
                  {plan.kind === 'binary' ? (
                    <button
                      type="button"
                      className="scoring-panel__verdict-button"
                      data-verdict="right"
                      data-selected={verdict?.kind === 'right' ? 'true' : undefined}
                      aria-pressed={verdict?.kind === 'right'}
                      onClick={() => setRight(team.id)}
                    >
                      Right
                    </button>
                  ) : null}

                  {plan.kind === 'count' ? (
                    <span className="scoring-panel__count">
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One fewer correct for ${team.name}`}
                        disabled={isWrong || countOf(team.id) === 0}
                        onClick={() => setCount(team.id, countOf(team.id) - 1)}
                      >
                        −
                      </button>
                      <span className="scoring-panel__count-value">
                        {countOf(team.id)} / {plan.parts}
                      </span>
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One more correct for ${team.name}`}
                        disabled={isWrong || left === 0}
                        onClick={() => setCount(team.id, countOf(team.id) + 1)}
                      >
                        +
                      </button>
                    </span>
                  ) : null}

                  {plan.kind === 'parts'
                    ? plan.parts.map((part) => (
                        <button
                          type="button"
                          className="scoring-panel__part"
                          key={part.label}
                          data-selected={hasPart(team.id, part.label) ? 'true' : undefined}
                          aria-pressed={hasPart(team.id, part.label)}
                          disabled={isWrong}
                          onClick={() => togglePart(team.id, part.label)}
                        >
                          {part.label} <span className="scoring-panel__part-points">{part.points}</span>
                        </button>
                      ))
                    : null}

                  <button
                    type="button"
                    className="scoring-panel__verdict-button"
                    data-verdict="wrong"
                    data-selected={isWrong ? 'true' : undefined}
                    aria-pressed={isWrong}
                    onClick={() => toggleWrong(team.id)}
                  >
                    Wrong
                  </button>

                  <span className="scoring-panel__delta" data-negative={delta < 0 ? 'true' : undefined}>
                    {delta === 0 ? '—' : signed(delta)}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <footer className="scoring-panel__footer">
          <span className="scoring-panel__summary">{summary}</span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="scoring-panel__submit" onClick={() => onSubmit(awards, verdicts)}>
            Submit scores
          </button>
        </footer>
      </div>
    </section>
  );
}
