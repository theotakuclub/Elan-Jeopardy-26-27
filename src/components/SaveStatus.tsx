/**
 * The autosave control on the board: which file the game is being written to,
 * and the one button needed to get there.
 *
 * A page cannot write to disk unasked, so the host picks the file once. After
 * that every change goes to it on its own, and this just says so.
 */
import type { FileAutoSave } from './useFileAutoSave';

interface SaveStatusProps {
  sync: FileAutoSave;
  onProblem: (problem: string) => void;
}

export function SaveStatus({ sync, onProblem }: SaveStatusProps) {
  const run = (action: () => Promise<void>) => () => {
    void action().catch((err: unknown) => onProblem((err as Error).message));
  };

  if (sync.status.kind === 'unsupported') {
    return (
      <span className="save-status" data-state="unsupported">
        This browser cannot write to a file. Use Chrome or Edge to autosave.
      </span>
    );
  }

  if (sync.status.kind === 'paused') {
    return (
      <>
        <span className="save-status" data-state="paused">
          {sync.status.name} is waiting for permission
        </span>
        <button type="button" className="reset-button" onClick={run(sync.resume)}>
          Resume autosave
        </button>
      </>
    );
  }

  if (sync.status.kind === 'on') {
    const { name, writing, lastError } = sync.status;
    return (
      <>
        <span
          className="save-status"
          data-state={lastError ? 'error' : writing ? 'writing' : 'saved'}
          title={lastError ?? `Every change is written to ${name}`}
        >
          {lastError ? `Could not write to ${name}` : writing ? `Saving to ${name}…` : `Saved to ${name}`}
        </span>
        <button type="button" className="reset-button" onClick={run(sync.stop)}>
          Stop autosave
        </button>
      </>
    );
  }

  return (
    <>
      <button type="button" className="reset-button" onClick={run(sync.start)}>
        Autosave to file…
      </button>
      <button type="button" className="reset-button" onClick={run(sync.open)}>
        Open save…
      </button>
    </>
  );
}
