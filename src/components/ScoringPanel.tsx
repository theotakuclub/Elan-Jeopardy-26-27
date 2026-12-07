/**
 * The shared scoring sheet. One typed amount per team; NOTHING is applied
 * until the host presses Submit. Used in two modes:
 *   mode="score"  — signed point adjustments (AWARD_POINTS)
 *   mode="wager"  — Final Jeopardy wagers collected before the clue (SET_WAGERS)
 */
import { useMemo, useState } from 'react';
import type { Team } from '../engine';
import { formatScore, parseAmount } from '../engine';

export type ScoringMode = 'score' | 'wager';

interface ScoringPanelProps {
  mode: ScoringMode;
  teams: Team[];
  /** Shown beside the title, e.g. "World Capitals · 400". */
  context: string;
  /** The question's value; drives the placeholder in score mode. */
  value?: number;
  /** Final wagers, used to suggest each team's amount when scoring the final. */
  wagers?: Record<string, number>;
  onCancel: () => void;
  onSubmitScores?: (amounts: Record<string, string>) => void;
  onSubmitWagers?: (wagers: Record<string, number>) => void;
}

export function ScoringPanel({
  mode,
  teams,
  context,
  value,
  wagers,
  onCancel,
  onSubmitScores,
  onSubmitWagers,
}: ScoringPanelProps) {
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      teams.map((t) => [t.id, mode === 'wager' && wagers?.[t.id] !== undefined ? String(wagers[t.id]) : '']),
    ),
  );
  const [showErrors, setShowErrors] = useState(false);

  const invalid = useMemo(() => {
    const bad = new Set<string>();
    for (const team of teams) {
      const raw = amounts[team.id] ?? '';
      const parsed = parseAmount(raw);
      if (parsed === null) bad.add(team.id);
      else if (mode === 'wager' && parsed < 0) bad.add(team.id);
    }
    return bad;
  }, [amounts, teams, mode]);

  const isWager = mode === 'wager';
  const title = isWager ? 'Enter wagers' : 'Award points';
  const submitLabel = isWager ? 'Save wagers' : 'Submit scores';

  const placeholderFor = (teamId: string): string => {
    if (isWager) return 'Wager';
    const suggested = wagers?.[teamId];
    if (suggested !== undefined) return `+${suggested} or -${suggested}`;
    return value !== undefined ? `+${value} or -${value}` : '+100 or -100';
  };

  const summary = (() => {
    if (showErrors && invalid.size > 0) {
      return isWager
        ? 'A wager must be a whole number of 0 or more. Fix the highlighted boxes.'
        : 'Amounts must look like +400 or -400. Fix the highlighted boxes.';
    }
    if (isWager) return 'Type each team’s wager. Nothing is scored yet — wagers are applied when you award points.';
    if (value !== undefined) return `Type +${value} or -${value} per team. Nothing changes until you press Submit.`;
    return 'Type each team’s amount as +amount or -amount. Nothing changes until you press Submit.';
  })();

  const submit = () => {
    if (invalid.size > 0) {
      setShowErrors(true);
      return;
    }
    if (isWager) {
      const parsed: Record<string, number> = {};
      for (const team of teams) parsed[team.id] = parseAmount(amounts[team.id] ?? '') ?? 0;
      onSubmitWagers?.(parsed);
      return;
    }
    onSubmitScores?.(amounts);
  };

  return (
    <section
      className="scoring-panel"
      data-mode={mode}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            {title}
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
                  pattern={isWager ? '[0-9]+' : '[+-]?[0-9]+'}
                  placeholder={placeholderFor(team.id)}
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
            {submitLabel}
          </button>
        </footer>
      </div>
    </section>
  );
}
