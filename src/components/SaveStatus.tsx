/**
 * The autosave control on the board: which file the game is being written to,
 * and the one button needed to get there.
 *
 * A page cannot write to disk unasked, so the host picks the file once. After
 * that every change goes to it on its own, and the chip just says so — it is
 * also the way to stop, so the header keeps to the few controls it was drawn
 * with.
 */
import type { FileAutoSave } from './useFileAutoSave';

interface SaveStatusProps {
  sync: FileAutoSave;
  onProblem: (problem: string) => void;
  /** Open a save file: the host picks it, then confirms what is in it. */
  onOpenSave: () => void;
}

export function SaveStatus({ sync, onProblem, onOpenSave }: SaveStatusProps) {
  const run = (action: () => Promise<void>) => () => {
    void action().catch((err: unknown) => onProblem((err as Error).message));
  };

  const openSave = (
    <button type="button" className="save-status__button" onClick={onOpenSave}>
      Open save…
    </button>
  );

  if (sync.status.kind === 'unsupported') {
    return (
      <>
        <span className="save-chip" data-state="unsupported" role="status">
          <span className="save-chip__dot" aria-hidden="true" />
          No autosave in this browser
        </span>
        {openSave}
      </>
    );
  }

  if (sync.status.kind === 'paused') {
    return (
      <>
        <button
          type="button"
          className="save-chip"
          data-state="paused"
          title={`${sync.status.name} is waiting for permission — press to reconnect`}
          onClick={run(sync.resume)}
        >
          <span className="save-chip__dot" aria-hidden="true" />
          Autosave paused · reconnect
        </button>
        {openSave}
      </>
    );
  }

  if (sync.status.kind === 'on') {
    const { name, writing, lastError } = sync.status;
    return (
      <>
        <button
          type="button"
          className="save-chip"
          data-state={lastError ? 'error' : writing ? 'writing' : 'saved'}
          title={
            lastError
              ? `Could not write to ${name}: ${lastError}. Press to stop autosaving.`
              : `Autosaving to ${name} — press to stop`
          }
          onClick={run(sync.stop)}
        >
          <span className="save-chip__dot" aria-hidden="true" />
          {lastError ? `Autosave failed · ${name}` : writing ? 'Autosaving · saving…' : 'Autosaving · saved'}
        </button>
        {openSave}
      </>
    );
  }

  return (
    <>
      <button type="button" className="save-status__button" onClick={run(sync.start)}>
        Autosave to file…
      </button>
      {openSave}
    </>
  );
}
