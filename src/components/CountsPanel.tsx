/**
 * Dessert's count sheet: how many each team ended up with, after the guides
 * have struck off the jester's obvious answers.
 *
 * A count may be NEGATIVE — the penalties can take a team below zero — so
 * this does not reject a minus sign the way the bet sheet does. Folded teams
 * are not asked: they are out of the round.
 *
 * Nothing is applied until the host presses Apply.
 */
import { useState } from 'react';
import { formatScore, parseAmount } from '../engine';
import type { Team } from '../engine';

interface CountsPanelProps {
  teams: Team[];
  folded: readonly string[];
  counts: Readonly<Record<string, number>>;
  context: string;
  onCancel: () => void;
  onSubmit: (counts: Record<string, number>) => void;
}

export function CountsPanel({ teams, folded, counts, context, onCancel, onSubmit }: CountsPanelProps) {
  const standing = teams.filter((t) => !folded.includes(t.id));
  const [entered, setEntered] = useState<Record<string, string>>(() =>
    Object.fromEntries(standing.map((t) => [t.id, counts[t.id] !== undefined ? String(counts[t.id]) : ''])),
  );
  const [showErrors, setShowErrors] = useState(false);

  const bad = new Set(standing.filter((t) => parseAmount(entered[t.id] ?? '') === null).map((t) => t.id));
  const blank = standing.filter((t) => (entered[t.id] ?? '').trim() === '').length;

  const summary =
    showErrors && bad.size > 0
      ? 'A count must be a whole number. It may be negative — the penalties can take a team below zero.'
      : blank > 0
        ? `${blank} still to enter. Nothing changes until you press Apply.`
        : 'Every count is in. Nothing changes until you press Apply.';

  const submit = () => {
    if (bad.size > 0) {
      setShowErrors(true);
      return;
    }
    const parsed: Record<string, number> = {};
    for (const team of standing) {
      const value = parseAmount(entered[team.id] ?? '');
      if (value !== null && (entered[team.id] ?? '').trim() !== '') parsed[team.id] = value;
    }
    onSubmit(parsed);
  };

  return (
    <section
      className="scoring-panel"
      data-mode="counts"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counts-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="counts-heading">
            Final counts
          </h2>
          <span className="scoring-panel__context">{context}</span>
        </header>

        <div className="scoring-panel__rows">
          {standing.map((team) => {
            const isInvalid = showErrors && bad.has(team.id);
            return (
              <div className="scoring-panel__row" key={team.id}>
                <label className="scoring-panel__team" htmlFor={`count-${team.id}`}>
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </label>
                <input
                  className="scoring-panel__custom-input"
                  id={`count-${team.id}`}
                  type="text"
                  inputMode="numeric"
                  placeholder="Count"
                  autoComplete="off"
                  data-invalid={isInvalid ? 'true' : undefined}
                  aria-invalid={isInvalid || undefined}
                  value={entered[team.id] ?? ''}
                  onChange={(e) => setEntered((prev) => ({ ...prev, [team.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submit();
                  }}
                />
              </div>
            );
          })}
          {standing.length === 0 ? (
            <p className="scoring-panel__summary">Every team folded. There is nothing to count.</p>
          ) : null}
        </div>

        <footer className="scoring-panel__footer">
          <span className="scoring-panel__summary" data-invalid={showErrors && bad.size > 0 ? 'true' : undefined}>
            {summary}
          </span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="scoring-panel__submit" onClick={submit}>
            Save counts
          </button>
        </footer>
      </div>
    </section>
  );
}
