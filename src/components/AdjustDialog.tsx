/**
 * Correcting one team's score by hand, from the board.
 *
 * The question sheets cover scoring a question; this is the escape hatch for
 * everything else — a miscount read out, a bonus the host promised, a fix
 * after the fact. It is a signed adjustment, not a new total, so it reads the
 * same way as every other change to a score.
 *
 * A quick chip FILLS the amount rather than applying it, so the host sees
 * "800 → 1,000" and presses Apply once. Nothing moves before that press, as
 * everywhere else in the game.
 */
import { useState } from 'react';
import { formatScore, parseAmount } from '../engine';
import type { Team } from '../engine';

interface AdjustDialogProps {
  team: Team;
  onCancel: () => void;
  onApply: (amount: number) => void;
}

/** Offered as one press each, for the adjustments a host actually makes. */
const QUICK = [-500, -200, -100, 100, 200, 500];

function withSign(amount: number): string {
  return amount > 0 ? `+${formatScore(amount)}` : formatScore(amount);
}

export function AdjustDialog({ team, onCancel, onApply }: AdjustDialogProps) {
  const [raw, setRaw] = useState('');
  const [showError, setShowError] = useState(false);

  const amount = parseAmount(raw);
  const invalid = amount === null;
  const change = amount ?? 0;
  const after = team.score + change;

  const submit = () => {
    if (amount === null) {
      setShowError(true);
      return;
    }
    if (amount !== 0) onApply(amount);
    else onCancel();
  };

  return (
    <section
      className="confirm-dialog"
      data-dialog="adjust"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjust-heading"
    >
      <div className="confirm-dialog__sheet">
        <div className="confirm-dialog__head">
          <span className="confirm-dialog__eyebrow">Manual correction</span>
          <h2 className="confirm-dialog__title" id="adjust-heading">
            Adjust {team.name}
          </h2>
        </div>
        <p className="confirm-dialog__text">
          Add or take away points by hand. This doesn&rsquo;t change any question&rsquo;s result.
        </p>

        <div className="adjust__band" aria-live="polite">
          <span className="adjust__side" data-side="now">
            <span className="adjust__side-label">Now</span>
            <span className="adjust__score" data-negative={team.score < 0 ? 'true' : undefined}>
              {formatScore(team.score)}
            </span>
          </span>
          <span className="adjust__change" data-negative={change < 0 ? 'true' : undefined}>
            {change === 0 ? '—' : withSign(change)}
          </span>
          <span className="adjust__side" data-side="after">
            <span className="adjust__side-label">After</span>
            <span className="adjust__score" data-negative={after < 0 ? 'true' : undefined}>
              {formatScore(after)}
            </span>
          </span>
        </div>

        <div className="adjust__quick">
          {QUICK.map((value) => (
            <button
              type="button"
              className="adjust__quick-button"
              key={value}
              data-negative={value < 0 ? 'true' : undefined}
              data-selected={amount === value ? 'true' : undefined}
              aria-pressed={amount === value}
              onClick={() => {
                setRaw(withSign(value).replace(/,/g, '').replace('\u2212', '-'));
                setShowError(false);
              }}
            >
              {withSign(value)}
            </button>
          ))}
        </div>

        <label className="adjust__field">
          <span className="adjust__field-label">Or type any amount</span>
          <input
            className="adjust__input"
            type="text"
            inputMode="numeric"
            pattern="[+-]?[0-9]+"
            placeholder="+100 or -100"
            autoComplete="off"
            aria-label={`Amount to adjust ${team.name} by`}
            data-invalid={showError && invalid ? 'true' : undefined}
            aria-invalid={(showError && invalid) || undefined}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
          />
        </label>
        {showError && invalid ? (
          <p className="adjust__error">That is not a whole number. Try something like +100 or -100.</p>
        ) : (
          <p className="adjust__hint">Use a minus sign to take points away, for example −300.</p>
        )}

        <div className="confirm-dialog__actions">
          <button type="button" className="confirm-dialog__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="confirm-dialog__confirm" data-adjust="true" onClick={submit}>
            {change === 0 ? 'Apply' : `Apply ${withSign(change)}`}
          </button>
        </div>
      </div>
    </section>
  );
}
