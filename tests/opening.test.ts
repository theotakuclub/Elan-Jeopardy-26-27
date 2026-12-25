/**
 * The castle gate.
 *
 * The Gala opens on a shut gate: the host types the eight team names there and
 * swings it open. Everything after that is the board, so the whole ceremony is
 * one stored flag — `opened` — and one action to set it.
 *
 * The flag has to be careful in two directions. A save written before the gate
 * existed must load onto the BOARD, never back onto the ceremony; and resetting
 * the game must let the host choose, because a reset between two heats of the
 * same event wants a fresh board, while a reset before a new audience wants the
 * gate again.
 */
import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createInitialState,
  deserializeSave,
  loadState,
  reducer,
  saveState,
  serializeSave,
  toPersisted,
} from '../src/engine';
import type { StorageLike } from '../src/engine';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

describe('the castle gate', () => {
  it('starts shut', () => {
    expect(createInitialState().opened).toBe(false);
  });

  it('OPEN_GATES opens it, and opening it again changes nothing', () => {
    const opened = reducer(createInitialState(), { type: 'OPEN_GATES' });
    expect(opened.opened).toBe(true);
    expect(reducer(opened, { type: 'OPEN_GATES' }).opened).toBe(true);
  });

  it('lets the teams be named before it opens', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name: 'Quizzly Bears' });
    expect(state.opened).toBe(false);
    expect(state.teams[0].name).toBe('Quizzly Bears');

    state = reducer(state, { type: 'OPEN_GATES' });
    expect(state.teams[0].name).toBe('Quizzly Bears');
  });

  it('is not an undo step: it moves no score', () => {
    const state = reducer(createInitialState(), { type: 'OPEN_GATES' });
    expect(state.history).toHaveLength(0);
  });
});

describe('the gate and the save', () => {
  it('round-trips through storage', () => {
    const storage = memoryStorage();
    const opened = reducer(createInitialState(), { type: 'OPEN_GATES' });
    saveState(storage, opened);
    expect(loadState(storage).opened).toBe(true);

    const shut = createInitialState();
    saveState(storage, shut);
    expect(loadState(storage).opened).toBe(false);
  });

  it('round-trips through a save file', () => {
    const opened = reducer(createInitialState(), { type: 'OPEN_GATES' });
    const read = deserializeSave(serializeSave(opened));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.state.opened).toBe(true);
  });

  it('loads an older save straight onto the board', () => {
    // A save written before the gate existed carries no flag at all.
    const old = toPersisted(createInitialState()) as unknown as Record<string, unknown>;
    delete old.opened;
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(old) });

    expect('opened' in old).toBe(false);
    expect(loadState(storage).opened).toBe(true);

    const read = deserializeSave(JSON.stringify(old));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.state.opened).toBe(true);
  });
});

describe('resetting is a choice', () => {
  /** A game with something in it, so a reset has work to do. */
  function playedGame() {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_GATES' });
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-2', name: 'The Usual Suspects' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-2', amount: 600 }] });
    state = reducer(state, { type: 'MARK_USED', categoryId: 'potpourri', questionId: 'pt-2' });
    return state;
  }

  it('unticked clears the game onto a fresh board, gates still open', () => {
    const state = reducer(playedGame(), { type: 'RESET_GAME', toGate: false });
    expect(state.opened).toBe(true);
    expect(state.teams[1].name).toBe('Team 2');
    expect(state.teams[1].score).toBe(0);
    expect(state.used).toEqual({});
    expect(state.history).toHaveLength(0);
  });

  it('ticked goes back to the gate, so the ceremony can be done again', () => {
    const state = reducer(playedGame(), { type: 'RESET_GAME', toGate: true });
    expect(state.opened).toBe(false);
    expect(state.teams[1].name).toBe('Team 2');
    expect(state.teams[1].score).toBe(0);
    expect(state.used).toEqual({});
  });

  it('keeps however many teams the game had', () => {
    const six = createInitialState(6);
    expect(reducer(six, { type: 'RESET_GAME', toGate: true }).teams).toHaveLength(6);
    expect(reducer(six, { type: 'RESET_GAME', toGate: false }).teams).toHaveLength(6);
  });
});
