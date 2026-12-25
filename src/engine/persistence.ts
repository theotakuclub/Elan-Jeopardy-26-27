/**
 * Saving the game: to localStorage so a refresh never wipes a game in progress,
 * and to a file the host keeps.
 * Only durable facts are saved: team names, scores, used cells, final wagers,
 * how Dessert was bet, folded, counted and settled, what each cell has paid out, who signed a
 * contract on which cell, which curios were sold at the Midnight Auction and
 * whether that auction has been closed. Which overlay happens to be open is
 * deliberately NOT saved.
 */
import { STORAGE_KEY, STORAGE_VERSION } from './constants';
import { completedCount, isFinalUsed } from './progress';
import { createInitialState } from './state';
import type { GameState } from './types';

/** The shape written to storage. Kept narrow so it stays easy to migrate. */
interface PersistedState {
  version: number;
  teams: Array<{ id: string; name: string; score: number }>;
  /** Absent on saves written before the castle gate existed. */
  opened?: boolean;
  used: Record<string, true>;
  wagers: Record<string, number>;
  folded: string[];
  counts: Record<string, number>;
  dessertResult: GameState['dessertResult'];
  dessertRevealed: number;
  results: GameState['results'];
  signatures: GameState['signatures'];
  holdings: GameState['holdings'];
  auctionIndex: number;
  chalice: GameState['chalice'];
  saturnCell: string | null;
  dance: GameState['dance'];
  auctionClosed: boolean;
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
    opened: state.opened,
    used: state.used,
    wagers: state.wagers,
    folded: state.folded,
    counts: state.counts,
    dessertResult: state.dessertResult,
    dessertRevealed: state.dessertRevealed,
    results: state.results,
    signatures: state.signatures,
    holdings: state.holdings,
    auctionIndex: state.auctionIndex,
    chalice: state.chalice,
    saturnCell: state.saturnCell,
    dance: state.dance,
    auctionClosed: state.auctionClosed,
  };
}

/**
 * A dance read back from a file. Before the Last Dance became four questions
 * it was stored as { partnerTeamId, questionId, verdict }; that cannot be
 * stepped through, and half a dance on screen would be worse than none, so
 * such a save loads with the floor empty and the curio simply not in play.
 */
function readDance(dance: unknown): GameState['dance'] {
  if (typeof dance !== 'object' || dance === null) return null;
  const d = dance as Partial<NonNullable<GameState['dance']>>;
  if (typeof d.partnerTeamId !== 'string') return null;
  if (!Array.isArray(d.questionIds) || !d.questionIds.every((id) => typeof id === 'string')) return null;
  if (typeof d.step !== 'number' || d.step < 0 || d.step >= d.questionIds.length) return null;
  if (!Array.isArray(d.results) || !d.results.every((r) => r === 'right' || r === 'wrong')) return null;
  return { partnerTeamId: d.partnerTeamId, questionIds: [...d.questionIds], step: d.step, results: [...d.results] };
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
      // No flag means the save predates the castle gate, and a game already
      // in progress must never be dropped back onto the ceremony.
      opened: parsed.opened ?? true,
      used: { ...parsed.used },
      wagers: { ...(parsed.wagers ?? {}) },
      folded: [...(parsed.folded ?? [])],
      counts: { ...(parsed.counts ?? {}) },
      dessertResult: parsed.dessertResult ?? null,
      dessertRevealed: parsed.dessertRevealed ?? 0,
      results: { ...(parsed.results ?? {}) },
      signatures: { ...(parsed.signatures ?? {}) },
      holdings: { ...(parsed.holdings ?? {}) },
      auctionIndex: parsed.auctionIndex ?? 0,
      chalice: parsed.chalice ?? null,
      saturnCell: parsed.saturnCell ?? null,
      dance: readDance(parsed.dance),
      // Saves written before the Gala phases carry no flag; they predate the
      // auction, so it has not happened.
      auctionClosed: parsed.auctionClosed ?? false,
      open: null,
      resetConfirmOpen: false,
      // Undo history is deliberately not persisted.
      history: [],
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

/* ------------------------------------------------------------------------ *
 * Saving the game to a file.
 *
 * localStorage survives a refresh but not a different machine, a cleared
 * browser or a laptop that dies mid-game. A save file is the copy the host
 * controls: one JSON file, written and read back by the same shape that goes
 * into storage.
 * ------------------------------------------------------------------------ */

/**
 * What a save file holds: the persisted game, when it was written, and how
 * far through the board the game is. The progress fields are written for the
 * host reading the file — they are derived from `used`, so loading recomputes
 * them rather than trusting what is in the file.
 */
export interface SaveFile extends PersistedState {
  savedAt: string;
  questionsCompleted: number;
  finalPlayed: boolean;
}

/** The game as a save file's text. Pretty-printed so it can be read and edited. */
export function serializeSave(state: GameState, now: Date = new Date()): string {
  const save: SaveFile = {
    ...toPersisted(state),
    savedAt: now.toISOString(),
    questionsCompleted: completedCount(state),
    finalPlayed: isFinalUsed(state),
  };
  return `${JSON.stringify(save, null, 2)}\n`;
}

/** A name that sorts by when it was saved. */
export function saveFileName(now: Date = new Date()): string {
  const stamp = now.toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return `jeopardy-save-${stamp}.json`;
}

/**
 * Read a save file back. Returns the restored game, or a readable reason it
 * could not be used — a half-read file must never quietly wipe a live game.
 */
export function deserializeSave(
  text: string,
  fallback: GameState = createInitialState(),
): { ok: true; state: GameState } | { ok: false; problem: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    return { ok: false, problem: `that file is not valid JSON — ${(err as Error).message}` };
  }
  if (!isPersisted(parsed)) {
    const version = (parsed as { version?: unknown } | null)?.version;
    return {
      ok: false,
      problem:
        typeof version === 'number' && version !== STORAGE_VERSION
          ? `that save was written by version ${version}; this game reads version ${STORAGE_VERSION}`
          : 'that file is not a Jeopardy save — it is missing the teams, scores or used cells',
    };
  }
  return {
    ok: true,
    state: {
      ...fallback,
      version: STORAGE_VERSION,
      teams: parsed.teams.map((t) => ({ ...t })),
      // No flag means the save predates the castle gate, and a game already
      // in progress must never be dropped back onto the ceremony.
      opened: parsed.opened ?? true,
      used: { ...parsed.used },
      wagers: { ...(parsed.wagers ?? {}) },
      folded: [...(parsed.folded ?? [])],
      counts: { ...(parsed.counts ?? {}) },
      dessertResult: parsed.dessertResult ?? null,
      dessertRevealed: parsed.dessertRevealed ?? 0,
      results: { ...(parsed.results ?? {}) },
      signatures: { ...(parsed.signatures ?? {}) },
      holdings: { ...(parsed.holdings ?? {}) },
      auctionIndex: parsed.auctionIndex ?? 0,
      chalice: parsed.chalice ?? null,
      saturnCell: parsed.saturnCell ?? null,
      dance: readDance(parsed.dance),
      auctionClosed: parsed.auctionClosed ?? false,
      open: null,
      resetConfirmOpen: false,
      // Undo history is deliberately not persisted.
      history: [],
    },
  };
}
