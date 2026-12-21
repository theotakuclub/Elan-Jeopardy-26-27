/**
 * Final Jeopardy's wager sheet: one typed amount per team, collected before
 * the clue. NOTHING is applied until the host presses Submit — the wagers are
 * only spent when a winner is picked.
 *
 * Board questions are not scored here. The host picks who got them right in
 * VerdictPanel, and Final Jeopardy itself is settled in FinalResultPanel.
 */
import { useMemo, useState } from 'react';
import type { Team } from '../engine';
import { formatScore, parseAmount } from '../engine';

interface ScoringPanelProps {
  teams: Team[];
  /** Shown beside the title, e.g. "Final Jeopardy · Famous Authors". */
  context: string;
  /** Wagers already entered, used to prefill the boxes when editing them. */
  wagers?: Record<string, number>;
  onCancel: () => void;
  onSubmitWagers: (wagers: Record<string, number>) => void;
}

export function ScoringPanel({ teams, context, wagers, onCancel, onSubmitWagers }: ScoringPanelProps) {
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(teams.map((t) => [t.id, wagers?.[t.id] !== undefined ? String(wagers[t.id]) : ''])),
  );
  const [showErrors, setShowErrors] = useState(false);

  const invalid = useMemo(() => {
    const bad = new Set<string>();
    for (const team of teams) {
      const parsed = parseAmount(amounts[team.id] ?? '');
      if (parsed === null || parsed < 0) bad.add(team.id);
    }
    return bad;
  }, [amounts, teams]);

  const summary =
    showErrors && invalid.size > 0
      ? 'A wager must be a whole number of 0 or more. Fix the highlighted boxes.'
      : 'Type each team’s wager. Nothing is scored yet — wagers are applied when you pick the winner.';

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
            Enter wagers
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
                  placeholder="Wager"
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
          <span className="scoring-panel__summary" data-invalid={showErrors && invalid.size > 0 ? 'true' : undefined}>
            {summary}
          </span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="scoring-panel__submit" onClick={submit}>
            Save wagers
          </button>
        </footer>
      </div>
    </section>
  );
}
