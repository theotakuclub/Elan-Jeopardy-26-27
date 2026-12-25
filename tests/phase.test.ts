import { describe, expect, it } from 'vitest';
import {
  FINAL_CELL_KEY,
  MIDNIGHT_AFTER_TILES,
  completedCount,
  createInitialState,
  gamePhase,
  reducer,
  serializeSave,
  deserializeSave,
  toPersisted,
  loadState,
  saveState,
} from '../src/engine';
import type { GameState } from '../src/engine';

/** Play `n` board tiles, so the phase has a tile count to read. */
function playTiles(state: GameState, n: number): GameState {
  let next = state;
  for (let i = 0; i < n; i++) {
    next = reducer(next, { type: 'MARK_USED', categoryId: `cat-${Math.floor(i / 5) + 1}`, questionId: `q-${i + 1}` });
  }
  return next;
}

describe('game phase', () => {
  it('starts in appetizers', () => {
    expect(gamePhase(createInitialState())).toBe('appetizers');
  });

  it('stays in appetizers up to the tile before the threshold', () => {
    const state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES - 1);
    expect(gamePhase(state)).toBe('appetizers');
  });

  it('turns to midnight once the threshold is reached', () => {
    const state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    expect(gamePhase(state)).toBe('midnight');
  });

  it('follows the count back down if a tile is unplayed before the auction closes', () => {
    let state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    expect(gamePhase(state)).toBe('midnight');
    state = reducer(state, { type: 'UNMARK_USED', categoryId: 'cat-1', questionId: 'q-1' });
    expect(gamePhase(state)).toBe('appetizers');
  });

  it('turns to main once the auction is closed', () => {
    let state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    state = reducer(state, { type: 'CLOSE_AUCTION' });
    expect(gamePhase(state)).toBe('main');
  });

  it('stays in main when a tile is unplayed after the auction closed', () => {
    let state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    state = reducer(state, { type: 'CLOSE_AUCTION' });
    state = reducer(state, { type: 'UNMARK_USED', categoryId: 'cat-1', questionId: 'q-1' });
    expect(gamePhase(state)).toBe('main');
  });

  it('stays in main as the rest of the board is played', () => {
    let state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    state = reducer(state, { type: 'CLOSE_AUCTION' });
    state = playTiles(state, 50);
    expect(gamePhase(state)).toBe('main');
  });

  it('turns to dessert while Final Jeopardy is open, from any phase', () => {
    const fresh = reducer(createInitialState(), { type: 'OPEN_FINAL' });
    expect(gamePhase(fresh)).toBe('dessert');

    let late = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES);
    late = reducer(late, { type: 'CLOSE_AUCTION' });
    late = reducer(late, { type: 'OPEN_FINAL' });
    expect(gamePhase(late)).toBe('dessert');
  });

  it('stays in dessert after Final Jeopardy has been played and closed', () => {
    let state = reducer(createInitialState(), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
    expect(state.open).toBeNull();
    expect(gamePhase(state)).toBe('dessert');
  });

  it('does not count the Final cell towards midnight', () => {
    let state = playTiles(createInitialState(), MIDNIGHT_AFTER_TILES - 1);
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
    expect(completedCount(state)).toBe(MIDNIGHT_AFTER_TILES - 1);

    // Final is used, so dessert wins. Take it away and the board is one tile
    // short of midnight — the Final cell never counted towards the threshold.
    const { [FINAL_CELL_KEY]: _final, ...board } = state.used;
    expect(gamePhase({ ...state, used: board })).toBe('appetizers');
  });
});

describe('CLOSE_AUCTION', () => {
  it('starts false and is set by the action', () => {
    const state = createInitialState();
    expect(state.auctionClosed).toBe(false);
    expect(reducer(state, { type: 'CLOSE_AUCTION' }).auctionClosed).toBe(true);
  });

  it('is a no-op when the auction is already closed', () => {
    const closed = reducer(createInitialState(), { type: 'CLOSE_AUCTION' });
    expect(reducer(closed, { type: 'CLOSE_AUCTION' })).toBe(closed);
  });

  it('is cleared by a reset', () => {
    let state = reducer(createInitialState(), { type: 'CLOSE_AUCTION' });
    state = reducer(state, { type: 'RESET_GAME', toGate: false });
    expect(state.auctionClosed).toBe(false);
    expect(gamePhase(state)).toBe('appetizers');
  });
});

describe('auctionClosed survives saving', () => {
  it('round-trips through localStorage', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const closed = reducer(createInitialState(), { type: 'CLOSE_AUCTION' });
    saveState(storage, closed);
    expect(loadState(storage).auctionClosed).toBe(true);
  });

  it('round-trips through a save file', () => {
    const closed = reducer(createInitialState(), { type: 'CLOSE_AUCTION' });
    const result = deserializeSave(serializeSave(closed));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.auctionClosed).toBe(true);
  });

  it('reads a save written before the auction existed as not closed', () => {
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    delete old.auctionClosed;
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.auctionClosed).toBe(false);
  });
});
