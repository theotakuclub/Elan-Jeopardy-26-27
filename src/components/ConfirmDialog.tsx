/** One tick box inside a confirmation, for a choice the host makes with it. */
interface ConfirmChoice {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A small confirmation step, used by "Reset game". */
interface ConfirmDialogProps {
  /** The small line above the title, naming what this is. */
  eyebrow?: string;
  title: string;
  text: string;
  /** The one thing that cannot be taken back, called out on its own. */
  warning?: string;
  /** "danger" paints the confirming button red: it cannot be undone. */
  tone?: 'default' | 'danger';
  confirmLabel: string;
  /** Shown above the buttons when the confirmation carries a choice. */
  choice?: ConfirmChoice;
  /**
   * One more thing the host can do here instead of confirming — downloading a
   * backup before a reset, say. It does not close the dialog.
   */
  aside?: { label: string; onClick: () => void };
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  eyebrow,
  title,
  text,
  warning,
  tone = 'default',
  confirmLabel,
  choice,
  aside,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <section className="confirm-dialog" data-tone={tone} role="dialog" aria-modal="true" aria-labelledby="confirm-heading">
      <div className="confirm-dialog__sheet">
        <div className="confirm-dialog__head">
          {eyebrow ? <span className="confirm-dialog__eyebrow">{eyebrow}</span> : null}
          <h2 className="confirm-dialog__title" id="confirm-heading">
            {title}
          </h2>
        </div>
        <p className="confirm-dialog__text">{text}</p>
        {warning ? (
          <p className="confirm-dialog__warning">
            <span className="confirm-dialog__warning-icon" aria-hidden="true" />
            <span className="confirm-dialog__warning-text">{warning}</span>
          </p>
        ) : null}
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
          {aside ? (
            <button type="button" className="confirm-dialog__aside" onClick={aside.onClick}>
              {aside.label}
            </button>
          ) : null}
          <button type="button" className="confirm-dialog__confirm" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
