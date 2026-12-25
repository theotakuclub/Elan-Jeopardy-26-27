/**
 * Writing the game to a file on disk as it is played.
 *
 * Once the host has chosen a file, every change is written to it — scores,
 * names, used cells, the lot — a moment after it settles. Writes are
 * debounced so a run of clicks is one write, and queued so two writes never
 * overlap on the same file.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { deserializeSave, saveFileName, serializeSave } from '../engine';
import type { GameState } from '../engine';
import {
  ensureWritable,
  forgetHandle,
  pickOpenFile,
  pickSaveFile,
  readHandle,
  recallHandle,
  rememberHandle,
  supportsFileSync,
  writeHandle,
} from './fileSync';
import type { WritableHandle } from './fileSync';

/** The stamp a save file carries, when the file is one of ours. */
function savedAtOf(text: string): string | null {
  try {
    const at = (JSON.parse(text) as { savedAt?: unknown }).savedAt;
    return typeof at === 'string' ? at : null;
  } catch {
    return null;
  }
}

/** How long to let changes settle before writing. */
const WRITE_DELAY_MS = 400;

export type SyncStatus =
  /** No file chosen; the game is only in the browser. */
  | { kind: 'off' }
  /** A file is chosen and being kept up to date. */
  | { kind: 'on'; name: string; writing: boolean; lastError: string | null }
  /** A file from last time is remembered, but the browser wants a click first. */
  | { kind: 'paused'; name: string }
  /** This browser cannot write to a file the host picks. */
  | { kind: 'unsupported' };

/** A save the host has picked but not yet loaded. */
export interface PickedSave {
  handle: WritableHandle;
  name: string;
  state: GameState;
  /** When the file says it was written, if it says. */
  savedAt: string | null;
}

export interface FileAutoSave {
  status: SyncStatus;
  /** Choose a file and start keeping it up to date. */
  start: () => Promise<void>;
  /**
   * Pick an existing save and read it, without touching the game on screen.
   * Null means the host closed the picker.
   */
  pickSave: () => Promise<PickedSave | null>;
  /** Load a picked save and keep writing to the file it came from. */
  adoptSave: (picked: PickedSave) => Promise<void>;
  /** Give the remembered file permission again after a refresh. */
  resume: () => Promise<void>;
  /** Stop writing. The file on disk is left as it is. */
  stop: () => Promise<void>;
}

export function useFileAutoSave(state: GameState, onLoad: (state: GameState) => void): FileAutoSave {
  const [status, setStatus] = useState<SyncStatus>(() =>
    supportsFileSync() ? { kind: 'off' } : { kind: 'unsupported' },
  );
  const handle = useRef<WritableHandle | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The newest text waiting to be written, and whether a write is in flight. */
  const pending = useRef<string | null>(null);
  const writing = useRef(false);

  const flush = useCallback(async () => {
    if (writing.current || pending.current === null || !handle.current) return;
    writing.current = true;
    setStatus((s) => (s.kind === 'on' ? { ...s, writing: true } : s));
    while (pending.current !== null && handle.current) {
      const text = pending.current;
      pending.current = null;
      try {
        await writeHandle(handle.current, text);
        setStatus((s) => (s.kind === 'on' ? { ...s, writing: false, lastError: null } : s));
      } catch (err) {
        setStatus((s) => (s.kind === 'on' ? { ...s, writing: false, lastError: (err as Error).message } : s));
        break;
      }
    }
    writing.current = false;
  }, []);

  /** Queue the current game for writing, once things settle. */
  useEffect(() => {
    if (!handle.current) return;
    pending.current = serializeSave(state);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), WRITE_DELAY_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state, flush]);

  /** A file chosen last time is offered back, but cannot be written to unasked. */
  useEffect(() => {
    if (!supportsFileSync()) return;
    let cancelled = false;
    void (async () => {
      const remembered = await recallHandle();
      if (cancelled || !remembered) return;
      if (await ensureWritable(remembered, false)) {
        handle.current = remembered;
        setStatus({ kind: 'on', name: remembered.name, writing: false, lastError: null });
      } else {
        setStatus({ kind: 'paused', name: remembered.name });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Write once, now, without waiting for the debounce. */
  const writeNow = useCallback(
    async (next: GameState) => {
      pending.current = serializeSave(next);
      await flush();
    },
    [flush],
  );

  const adopt = useCallback(
    async (picked: WritableHandle, current: GameState) => {
      handle.current = picked;
      await rememberHandle(picked);
      setStatus({ kind: 'on', name: picked.name, writing: false, lastError: null });
      await writeNow(current);
    },
    [writeNow],
  );

  const start = useCallback(async () => {
    const picked = await pickSaveFile(saveFileName());
    if (picked) await adopt(picked, state);
  }, [adopt, state]);

  const pickSave = useCallback(async (): Promise<PickedSave | null> => {
    const picked = await pickOpenFile();
    if (!picked) return null;
    if (!(await ensureWritable(picked, true))) return null;
    const text = await readHandle(picked);
    const result = deserializeSave(text);
    if (!result.ok) throw new Error(result.problem);
    return { handle: picked, name: picked.name, state: result.state, savedAt: savedAtOf(text) };
  }, []);

  const adoptSave = useCallback(
    async (picked: PickedSave) => {
      onLoad(picked.state);
      // Keep writing to the file that was just opened, starting from what it held.
      handle.current = picked.handle;
      await rememberHandle(picked.handle);
      setStatus({ kind: 'on', name: picked.name, writing: false, lastError: null });
    },
    [onLoad],
  );

  const resume = useCallback(async () => {
    const remembered = handle.current ?? (await recallHandle());
    if (!remembered) return;
    if (!(await ensureWritable(remembered, true))) return;
    await adopt(remembered, state);
  }, [adopt, state]);

  const stop = useCallback(async () => {
    handle.current = null;
    pending.current = null;
    if (timer.current) clearTimeout(timer.current);
    await forgetHandle();
    setStatus({ kind: 'off' });
  }, []);

  return { status, start, pickSave, adoptSave, resume, stop };
}
