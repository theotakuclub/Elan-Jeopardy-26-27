/**
 * Correcting one team's score by hand, from the board.
 *
 * The question sheets cover scoring a question; this is the escape hatch for
 * everything else — a miscount read out, a bonus the host promised, a fix
 * after the fact. It is a signed adjustment, not a new total, so it reads the
 * same way as every other change to a score.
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

export function AdjustDialog({ team, onCancel, onApply }: AdjustDialogProps) {
  const [raw, setRaw] = useState('');
  const [showError, setShowError] = useState(false);

  const amount = parseAmount(raw);
  const invalid = amount === null;

  const apply = (value: number) => {
    if (value !== 0) onApply(value);
    else onCancel();
  };

  const submit = () => {
    if (amount === null) {
      setShowError(true);
      return;
    }
    apply(amount);
  };

  return (
    <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="adjust-heading">
      <div className="confirm-dialog__sheet">
        <h2 className="confirm-dialog__title" id="adjust-heading">
          Adjust {team.name}
        </h2>
        <p className="confirm-dialog__text">
          Now on{' '}
          <strong className="adjust__score" data-negative={team.score < 0 ? 'true' : undefined}>
            {formatScore(team.score)}
          </strong>
          . Type an amount to add or take away, or pick one below.
        </p>

        <div className="adjust__quick">
          {QUICK.map((value) => (
            <button
              type="button"
              className="adjust__quick-button"
              key={value}
              data-negative={value < 0 ? 'true' : undefined}
              onClick={() => apply(value)}
            >
              {value > 0 ? `+${value}` : value}
            </button>
          ))}
        </div>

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
        {showError && invalid ? (
          <p className="adjust__error">That is not a whole number. Try something like +100 or -100.</p>
        ) : null}

        <div className="confirm-dialog__actions">
          <button type="button" className="confirm-dialog__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="confirm-dialog__confirm" data-adjust="true" onClick={submit}>
            Apply
          </button>
        </div>
      </div>
    </section>
  );
}
