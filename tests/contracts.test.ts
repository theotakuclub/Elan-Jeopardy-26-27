import { describe, expect, it } from 'vitest';
import {
  CONTRACTS_PER_TEAM,
  canSign,
  cellKey,
  contractsLeft,
  contractsUsed,
  createInitialState,
  deserializeSave,
  doubleAwards,
  loadState,
  reducer,
  saveState,
  serializeSave,
  toPersisted,
} from '../src/engine';
import type { GameState } from '../src/engine';

const CAT = 'pokemon';
const Q = 'pkmn-1';
const KEY = cellKey(CAT, Q);

const scoreOf = (state: GameState, id: string) => state.teams.find((t) => t.id === id)!.score;

/** Open the question and have the given teams sign. */
function openSigned(signers: string[], categoryId = CAT, questionId = Q): GameState {
  let state = reducer(createInitialState(), { type: 'OPEN_QUESTION', categoryId, questionId });
  for (const id of signers) state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: id });
  return reducer(state, { type: 'SHOW_CLUE' });
}

describe('the signing stage', () => {
  it('opens an unplayed question in the signing stage', () => {
    const state = reducer(createInitialState(), { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    expect(state.open).toMatchObject({ kind: 'question', stage: 'signing' });
  });

  it('moves to the clue on SHOW_CLUE', () => {
    let state = reducer(createInitialState(), { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'SHOW_CLUE' });
    expect(state.open).toMatchObject({ stage: 'clue' });
  });

  it('skips signing when the cell already has signatures', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    expect(state.open).toMatchObject({ stage: 'clue' });
  });

  it('skips signing when the cell already has a result, even with nobody signed', () => {
    let state = reducer(createInitialState(), { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'SHOW_CLUE' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    expect(state.open).toMatchObject({ stage: 'clue', awarded: true });
  });

  it('still opens a fresh question in the signing stage', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    expect(state.open).toMatchObject({ stage: 'signing' });
  });
});

describe('contracts left', () => {
  it('starts at CONTRACTS_PER_TEAM for everyone', () => {
    const state = createInitialState();
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM);
    expect(contractsUsed(state, 'team-1')).toBe(0);
  });

  it('counts one per cell signed, not per signature event', () => {
    let state = openSigned(['team-1']);
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM - 1);
    expect(contractsLeft(state, 'team-2')).toBe(CONTRACTS_PER_TEAM);

    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(contractsLeft(state, 'team-1')).toBe(0);
  });

  it('gives a contract back when a signature is toggled off', () => {
    let state = openSigned(['team-1']);
    expect(contractsLeft(state, 'team-1')).toBe(1);
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM);
    expect(state.signatures[KEY]).toBeUndefined();
  });

  it('blocks a team with no contracts left from signing again', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(contractsLeft(state, 'team-1')).toBe(0);

    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-3' });
    const key3 = cellKey(CAT, 'pkmn-3');
    expect(canSign(state, key3, 'team-1')).toBe(false);

    const blocked = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(blocked).toBe(state);
    expect(blocked.signatures[key3]).toBeUndefined();
  });

  it('lets a team out of contracts still un-sign the cell it is on', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(contractsLeft(state, 'team-1')).toBe(0);

    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(contractsLeft(state, 'team-1')).toBe(1);
  });

  it('is cleared by a reset', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'RESET_GAME', toGate: false });
    expect(state.signatures).toEqual({});
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM);
  });
});

describe('doubling', () => {
  it('doubles a right answer and leaves the unsigned alone', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [
        { teamId: 'team-1', amount: 200 },
        { teamId: 'team-2', amount: 200 },
      ],
    });
    expect(scoreOf(state, 'team-1')).toBe(400);
    expect(scoreOf(state, 'team-2')).toBe(200);
  });

  it('doubles a wrong answer too — the deal cuts both ways', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: -200 }] });
    expect(scoreOf(state, 'team-1')).toBe(-400);
  });

  it('doubles a partial award', () => {
    let state = openSigned(['team-1']);
    // Three matches of seven on a 1000 question: 429 earned, 858 paid.
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 429 }] });
    expect(scoreOf(state, 'team-1')).toBe(858);
  });

  it('burns the contract of a signed team the host leaves alone', () => {
    let state = openSigned(['team-1', 'team-2']);
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-2', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(0);
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM - 1);
  });

  it('stores the doubled award, so re-scoring undoes the right amount', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(400);
    expect(state.results[KEY].awards).toEqual([{ teamId: 'team-1', amount: 400 }]);

    // The host corrects it: the team was wrong after all.
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: -200 }] });
    expect(scoreOf(state, 'team-1')).toBe(-400);
  });

  it('doubleAwards leaves an empty signature list untouched', () => {
    const awards = [{ teamId: 'team-1', amount: 200 }];
    expect(doubleAwards(awards, [])).toEqual(awards);
  });
});

describe('editing signatures after points were awarded', () => {
  it('goes back to the signing stage on EDIT_SIGNING, keeping the reveal', () => {
    let state = openSigned([]);
    state = reducer(state, { type: 'REVEAL_ANSWER' });
    state = reducer(state, { type: 'EDIT_SIGNING' });
    expect(state.open).toMatchObject({ stage: 'signing', revealed: true, scoringOpen: false });
    state = reducer(state, { type: 'SHOW_CLUE' });
    expect(state.open).toMatchObject({ stage: 'clue', revealed: true });
  });

  it('undoes the cell award so the host scores again', () => {
    let state = openSigned([]);
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(200);

    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(scoreOf(state, 'team-1')).toBe(0);
    expect(state.results[KEY]).toBeUndefined();
    expect(state.open).toMatchObject({ awarded: false });

    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(400);
  });

  it('un-signing after a doubled award drops back to the single amount', () => {
    let state = openSigned(['team-1']);
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(400);

    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(scoreOf(state, 'team-1')).toBe(0);

    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    expect(scoreOf(state, 'team-1')).toBe(200);
  });

  it('leaves a hand adjustment alone when signatures change', () => {
    let state = openSigned([]);
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 50 });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }] });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(scoreOf(state, 'team-1')).toBe(50);
  });
});

describe('Final Jeopardy has no contracts', () => {
  it('ignores a signature toggle while Final Jeopardy is open', () => {
    let state = reducer(createInitialState(), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(state.signatures).toEqual({});
  });
});

describe('signatures survive saving', () => {
  it('round-trips through localStorage and a save file', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const state = openSigned(['team-1', 'team-3']);
    saveState(storage, state);
    expect(loadState(storage).signatures[KEY]).toEqual(['team-1', 'team-3']);

    const file = deserializeSave(serializeSave(state));
    expect(file.ok).toBe(true);
    if (file.ok) expect(contractsLeft(file.state, 'team-3')).toBe(CONTRACTS_PER_TEAM - 1);
  });

  it('reads a save written before contracts existed as unsigned', () => {
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    delete old.signatures;
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.signatures).toEqual({});
      expect(contractsLeft(result.state, 'team-1')).toBe(CONTRACTS_PER_TEAM);
    }
  });
});
