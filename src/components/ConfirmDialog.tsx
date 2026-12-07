/** A small confirmation step, used by "Reset game". */
interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ title, text, confirmLabel, onCancel, onConfirm }: ConfirmDialogProps) {
  return (
    <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-heading">
      <div className="confirm-dialog__sheet">
        <h2 className="confirm-dialog__title" id="confirm-heading">
          {title}
        </h2>
        <p className="confirm-dialog__text">{text}</p>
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
