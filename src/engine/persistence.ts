/**
 * Saving the game to localStorage so a refresh never wipes a game in progress.
 * Only durable facts are saved: team names, scores, used cells, final wagers
 * and the Final Jeopardy winner. Which overlay happens to be open is
 * deliberately NOT saved.
 */
import { STORAGE_KEY, STORAGE_VERSION } from './constants';
import { createInitialState } from './state';
import type { GameState } from './types';

/** The shape written to storage. Kept narrow so it stays easy to migrate. */
interface PersistedState {
  version: number;
  teams: Array<{ id: string; name: string; score: number }>;
  used: Record<string, true>;
  wagers: Record<string, number>;
  finalResult: string | null;
}

/** Minimal storage surface, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function toPersisted(state: GameState): PersistedState {
  return {
    version: STORAGE_VERSION,
    teams: state.teams.map((t) => ({ id: t.id, name: t.name, score: t.score })),
    used: state.used,
    wagers: state.wagers,
    finalResult: state.finalResult,
  };
}

function isPersisted(value: unknown): value is PersistedState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<PersistedState>;
  return (
    v.version === STORAGE_VERSION &&
    Array.isArray(v.teams) &&
    v.teams.every((t) => typeof t?.id === 'string' && typeof t?.name === 'string' && typeof t?.score === 'number') &&
    typeof v.used === 'object' &&
    v.used !== null
  );
}

/** Read a saved game, or fall back to a fresh one. Never throws. */
export function loadState(storage: StorageLike, fallback: GameState = createInitialState()): GameState {
  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return fallback;
  }
  if (!raw) return fallback;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPersisted(parsed)) return fallback;
    return {
      ...fallback,
      version: STORAGE_VERSION,
      teams: parsed.teams.map((t) => ({ ...t })),
      used: { ...parsed.used },
      wagers: { ...(parsed.wagers ?? {}) },
      finalResult: parsed.finalResult ?? null,
      open: null,
      resetConfirmOpen: false,
    };
  } catch {
    return fallback;
  }
}

/** Write the game out. Never throws (private browsing can refuse to store). */
export function saveState(storage: StorageLike, state: GameState): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(toPersisted(state)));
  } catch {
    /* storage unavailable or full — the game carries on in memory */
  }
}

export function clearState(storage: StorageLike): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
