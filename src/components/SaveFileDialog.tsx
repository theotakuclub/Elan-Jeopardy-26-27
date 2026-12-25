/**
 * What is in a save file, shown before it is used.
 *
 * Two moments need it. Opening a save replaces the game on screen, so the
 * host sees the scores in the file first. And after a refresh the browser
 * will not write to the remembered file until someone clicks, so the game
 * waiting in the browser is shown with the file it belongs to.
 */
interface PreviewTeam {
  id: string;
  name: string;
  /** Already formatted, so the dialog never does arithmetic. */
  score: string;
  negative: boolean;
}

export interface SavePreview {
  fileName: string;
  /** When the file says it was written. Absent for a game still in the browser. */
  savedAt: string | null;
  /** "Appetizers" or "Main course". */
  course: string;
  /** "25 of 50 plates". */
  plates: string;
  teams: PreviewTeam[];
}

interface SaveFileDialogProps {
  mode: 'open' | 'resume';
  preview: SavePreview;
  /** Cancel, or "not now" — closes and changes nothing. */
  onCancel: () => void;
  /** Pick a different file. Only on the open flow. */
  onPickAnother?: () => void;
  onConfirm: () => void;
}

/** "Thu 24 Dec, 21:42" — the clock a host reads at a glance. */
function whenSaved(iso: string): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return iso;
  const day = at.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}

const COPY = {
  open: {
    eyebrow: 'Open save',
    title: 'Load this save?',
    text: 'This is what’s in the file you picked. Loading it replaces the game on screen and clears the Undo history.',
    cancel: 'Cancel',
    confirm: 'Load this save',
  },
  resume: {
    eyebrow: 'Welcome back',
    title: 'Pick up where you left off?',
    text: 'The page was refreshed while this game was autosaving to a file. Your browser needs one click to reconnect to it.',
    cancel: 'Not now',
    confirm: 'Resume autosave',
  },
} as const;

export function SaveFileDialog({ mode, preview, onCancel, onPickAnother, onConfirm }: SaveFileDialogProps) {
  const copy = COPY[mode];
  return (
    <section
      className="save-dialog"
      data-mode={mode}
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-dialog-heading"
    >
      <div className="save-dialog__sheet">
        <div className="save-dialog__head">
          <span className="save-dialog__eyebrow">{copy.eyebrow}</span>
          <h2 className="save-dialog__title" id="save-dialog-heading">
            {copy.title}
          </h2>
        </div>
        <p className="save-dialog__text">{copy.text}</p>

        <div className="save-dialog__file">
          <div className="save-dialog__file-head">
            <span className="save-dialog__file-icon" aria-hidden="true" />
            <span className="save-dialog__file-names">
              <span className="save-dialog__file-name">{preview.fileName}</span>
              <span className="save-dialog__file-when">
                {preview.savedAt
                  ? `Saved ${whenSaved(preview.savedAt)}`
                  : 'The game waiting in this browser, ready to write back'}
              </span>
            </span>
            <span className="save-dialog__badge">
              {preview.course} · {preview.plates}
            </span>
          </div>
          <ul className="save-dialog__teams">
            {preview.teams.map((team) => (
              <li className="save-dialog__team" key={team.id}>
                <span className="save-dialog__team-name">{team.name}</span>
                <span className="save-dialog__team-score" data-negative={team.negative ? 'true' : undefined}>
                  {team.score}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="save-dialog__actions">
          <button type="button" className="save-dialog__cancel" onClick={onCancel}>
            {copy.cancel}
          </button>
          {onPickAnother ? (
            <button type="button" className="save-dialog__other" onClick={onPickAnother}>
              Pick another file
            </button>
          ) : null}
          <button type="button" className="save-dialog__confirm" onClick={onConfirm}>
            {copy.confirm}
          </button>
        </div>
      </div>
    </section>
  );
}
