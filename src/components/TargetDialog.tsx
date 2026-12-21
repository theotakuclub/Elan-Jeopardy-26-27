/**
 * Choosing who the Poisoned Chalice is aimed at. The holder cannot poison
 * itself, so it is left out of the list.
 *
 * Structure only: it reuses the confirmation dialog's markup, so it inherits
 * whatever that is skinned with.
 */
import { formatScore } from '../engine';
import type { Team } from '../engine';

interface TargetDialogProps {
  title: string;
  text: string;
  teams: Team[];
  /** The team doing the aiming, which cannot be the target. */
  excludeTeamId: string;
  selected: string | null;
  /** What the confirm button says. */
  confirmLabel: string;
  onSelect: (teamId: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function TargetDialog({
  title,
  text,
  teams,
  excludeTeamId,
  selected,
  confirmLabel,
  onSelect,
  onCancel,
  onConfirm,
}: TargetDialogProps) {
  return (
    <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="target-heading">
      <div className="confirm-dialog__sheet">
        <h2 className="confirm-dialog__title" id="target-heading">
          {title}
        </h2>
        <p className="confirm-dialog__text">{text}</p>

        <div className="target__teams">
          {teams
            .filter((team) => team.id !== excludeTeamId)
            .map((team) => (
              <button
                type="button"
                className="target__team"
                key={team.id}
                data-selected={selected === team.id ? 'true' : undefined}
                aria-pressed={selected === team.id}
                onClick={() => onSelect(team.id)}
              >
                <span className="target__name">{team.name}</span>
                <span className="target__score" data-negative={team.score < 0 ? 'true' : undefined}>
                  {formatScore(team.score)}
                </span>
              </button>
            ))}
        </div>

        <div className="confirm-dialog__actions">
          <button type="button" className="confirm-dialog__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="confirm-dialog__confirm"
            data-adjust="true"
            disabled={selected === null}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
