/**
 * Dessert's bet sheet: one typed amount per team, collected in secret before
 * the prompt is shown. NOTHING is applied here — the bets only change hands
 * when the counts are in and the host applies the settlement.
 *
 * What counts as a legal bet is the engine's judgement, not this sheet's:
 * betProblem() words every refusal, so the host is told exactly the same
 * thing the reducer would enforce.
 */
import { useMemo, useState } from 'react';
import type { Team } from '../engine';
import { betProblem, formatScore, parseAmount } from '../engine';

interface ScoringPanelProps {
  teams: Team[];
  /** Shown beside the title, e.g. "Dessert · Fit the Brief". */
  context: string;
  /** Bets already entered, used to prefill the boxes when editing them. */
  wagers?: Record<string, number>;
  onCancel: () => void;
  onSubmitWagers: (wagers: Record<string, number>) => void;
}

export function ScoringPanel({ teams, context, wagers, onCancel, onSubmitWagers }: ScoringPanelProps) {
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(teams.map((t) => [t.id, wagers?.[t.id] !== undefined ? String(wagers[t.id]) : ''])),
  );
  const [showErrors, setShowErrors] = useState(false);

  /** Every refusal, in the engine's own words, by team id. */
  const problems = useMemo(() => {
    const found: Record<string, string> = {};
    for (const team of teams) {
      const parsed = parseAmount(amounts[team.id] ?? '');
      if (parsed === null) {
        found[team.id] = `${team.name}'s bet must be a whole number`;
        continue;
      }
      const problem = betProblem(team, parsed);
      if (problem) found[team.id] = problem;
    }
    return found;
  }, [amounts, teams]);

  const invalid = new Set(Object.keys(problems));
  const firstProblem = teams.map((t) => problems[t.id]).find(Boolean);

  const summary =
    showErrors && firstProblem
      ? firstProblem
      : 'Type each team’s secret bet. A team bets what it has. Nothing changes until the counts are in.';

  const submit = () => {
    if (invalid.size > 0) {
      setShowErrors(true);
      return;
    }
    const parsed: Record<string, number> = {};
    for (const team of teams) parsed[team.id] = parseAmount(amounts[team.id] ?? '') ?? 0;
    onSubmitWagers(parsed);
  };

  return (
    <section
      className="scoring-panel"
      data-mode="wager"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            Enter bets
          </h2>
          <span className="scoring-panel__context">{context}</span>
        </header>

        <div className="scoring-panel__rows">
          {teams.map((team) => {
            const isInvalid = showErrors && invalid.has(team.id);
            return (
              <div className="scoring-panel__row" key={team.id}>
                <label className="scoring-panel__team" htmlFor={`amount-${team.id}`}>
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </label>
                <input
                  className="scoring-panel__custom-input"
                  id={`amount-${team.id}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  placeholder="Bet"
                  autoComplete="off"
                  data-invalid={isInvalid ? 'true' : undefined}
                  aria-invalid={isInvalid || undefined}
                  value={amounts[team.id] ?? ''}
                  onChange={(e) => setAmounts((prev) => ({ ...prev, [team.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submit();
                  }}
                />
              </div>
            );
          })}
        </div>

        <footer className="scoring-panel__footer">
          <span className="scoring-panel__summary" data-invalid={showErrors && Boolean(firstProblem) ? 'true' : undefined}>
            {summary}
          </span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="scoring-panel__submit" onClick={submit}>
            Save bets
          </button>
        </footer>
      </div>
    </section>
  );
}
