/**
 * The React glue between the engine and the components.
 * All state lives in the engine's reducer; this hook only wires it to React,
 * loads the content, and mirrors state into localStorage.
 */
import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  ContentLoadError,
  createInitialState,
  loadContent,
  loadState,
  reducer,
  saveState,
  clearState,
} from '../engine';
import type { Action, GameContent, GameState, LoadIssue } from '../engine';
import { BASE_URL } from './paths';

export type ContentStatus =
  | { kind: 'loading' }
  | { kind: 'ready'; content: GameContent }
  | { kind: 'error'; issues: LoadIssue[] };

function readSavedState(): GameState {
  const fresh = createInitialState();
  if (typeof window === 'undefined') return fresh;
  return loadState(window.localStorage, fresh);
}

export function useGame(): {
  state: GameState;
  dispatch: (action: Action) => void;
  content: ContentStatus;
} {
  const [state, baseDispatch] = useReducer(reducer, undefined, readSavedState);
  const [content, setContent] = useState<ContentStatus>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    loadContent({ base: BASE_URL })
      .then((loaded) => {
        if (!cancelled) setContent({ kind: 'ready', content: loaded });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const issues =
          err instanceof ContentLoadError
            ? err.issues
            : [{ file: '(unknown)', field: '(file)', problem: (err as Error).message }];
        setContent({ kind: 'error', issues });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist after every change. RESET_GAME clears the save outright so a
  // reload cannot resurrect the old scores.
  const dispatch = useCallback((action: Action) => {
    baseDispatch(action);
    if (action.type === 'RESET_GAME' && typeof window !== 'undefined') {
      clearState(window.localStorage);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    saveState(window.localStorage, state);
  }, [state]);

  return useMemo(() => ({ state, dispatch, content }), [state, dispatch, content]);
}
