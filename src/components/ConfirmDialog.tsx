/** One tick box inside a confirmation, for a choice the host makes with it. */
interface ConfirmChoice {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A small confirmation step, used by "Reset game". */
interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel: string;
  /** Shown above the buttons when the confirmation carries a choice. */
  choice?: ConfirmChoice;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ title, text, confirmLabel, choice, onCancel, onConfirm }: ConfirmDialogProps) {
  return (
    <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-heading">
      <div className="confirm-dialog__sheet">
        <h2 className="confirm-dialog__title" id="confirm-heading">
          {title}
        </h2>
        <p className="confirm-dialog__text">{text}</p>
        {choice ? (
          <label className="confirm-dialog__choice" data-checked={choice.checked || undefined}>
            <input
              type="checkbox"
              className="confirm-dialog__choice-input"
              checked={choice.checked}
              onChange={(e) => choice.onChange(e.target.checked)}
            />
            <span className="confirm-dialog__choice-label">{choice.label}</span>
          </label>
        ) : null}
        <div className="confirm-dialog__actions">
          <button type="button" className="confirm-dialog__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="confirm-dialog__confirm" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
