import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, createInitialState, loadState, reducer, saveState } from '../src/engine';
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

describe('persistence', () => {
  it('round-trips scores, names, used cells, bets and the Dessert settlement', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name: 'Quizzly Bears' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: -200 }] });
    state = reducer(state, { type: 'MARK_USED', categoryId: 'potpourri', questionId: 'pt-2' });
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 0 } });
    state = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-8' });
    state = reducer(state, { type: 'CLOSE_OFFER' });
    const counts = Object.fromEntries(
      state.teams.filter((t) => t.id !== 'team-8').map((t, i) => [t.id, i]),
    );
    state = reducer(state, { type: 'SET_COUNTS', counts });
    state = reducer(state, { type: 'APPLY_DESSERT' });

    const storage = memoryStorage();
    saveState(storage, state);
    const restored = loadState(storage);

    expect(restored.teams[0]).toMatchObject({ name: 'Quizzly Bears', score: -200 });
    expect(restored.used).toEqual({ 'potpourri:pt-2': true });
    expect(restored.wagers).toEqual({ 'team-1': 0 });
    expect(restored.folded).toEqual(['team-8']);
    expect(restored.counts).toEqual(counts);
    expect(restored.dessertResult).toEqual(state.dessertResult);
  });

  it('never restores an open overlay', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    const storage = memoryStorage();
    saveState(storage, state);
    expect(loadState(storage).open).toBeNull();
  });

  it('falls back to a fresh game on junk in storage', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: 'not json' });
    expect(loadState(storage).teams.every((t) => t.score === 0)).toBe(true);
  });

  it('ignores a save written by an older version', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 0, teams: [], used: {} }) });
    expect(loadState(storage).teams).toHaveLength(8);
  });

  it('survives a storage that throws', () => {
    const hostile: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => saveState(hostile, createInitialState())).not.toThrow();
    expect(loadState(hostile).teams).toHaveLength(8);
  });
});
