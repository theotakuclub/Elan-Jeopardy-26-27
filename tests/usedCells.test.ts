import { describe, expect, it } from 'vitest';
import { createInitialState, isFinalUsed, isUsed, reducer } from '../src/engine';

describe('used cells', () => {
  it('starts with nothing used', () => {
    const state = createInitialState();
    expect(isUsed(state, 'world-capitals', 'wc-1')).toBe(false);
    expect(isFinalUsed(state)).toBe(false);
  });

  it('marks the open question used when the host presses Home', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'world-capitals', questionId: 'wc-1' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });

    expect(state.open).toBeNull();
    expect(isUsed(state, 'world-capitals', 'wc-1')).toBe(true);
  });

  it('puts the answer away again, and the cell is still not used', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'world-capitals', questionId: 'wc-1' });
    state = reducer(state, { type: 'REVEAL_ANSWER' });
    expect(state.open?.revealed).toBe(true);

    state = reducer(state, { type: 'HIDE_ANSWER' });
    expect(state.open?.revealed).toBe(false);
    expect(isUsed(state, 'world-capitals', 'wc-1')).toBe(false);

    // And it can be shown again: this is a toggle, not a one-way door.
    state = reducer(state, { type: 'REVEAL_ANSWER' });
    expect(state.open?.revealed).toBe(true);
  });

  it('ignores HIDE_ANSWER when nothing is open', () => {
    const state = createInitialState();
    expect(reducer(state, { type: 'HIDE_ANSWER' })).toBe(state);
  });

  it('leaves the cell alone when the overlay is just closed (Back / Escape)', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'world-capitals', questionId: 'wc-1' });
    state = reducer(state, { type: 'REVEAL_ANSWER' });
    state = reducer(state, { type: 'CLOSE_VIEW' });

    expect(state.open).toBeNull();
    expect(isUsed(state, 'world-capitals', 'wc-1')).toBe(false);
  });

  it('closing the overlay never touches the scores', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-2', amount: 400 }] });
    state = reducer(state, { type: 'CLOSE_VIEW' });
    expect(state.teams[1].score).toBe(400);
  });

  it('un-marks a cell marked by mistake', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'MARK_USED', categoryId: 'potpourri', questionId: 'pt-2' });
    expect(isUsed(state, 'potpourri', 'pt-2')).toBe(true);

    state = reducer(state, { type: 'UNMARK_USED', categoryId: 'potpourri', questionId: 'pt-2' });
    expect(isUsed(state, 'potpourri', 'pt-2')).toBe(false);
  });

  it('keeps cells from different categories apart even when question ids clash', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'MARK_USED', categoryId: 'a', questionId: 'q1' });
    expect(isUsed(state, 'a', 'q1')).toBe(true);
    expect(isUsed(state, 'b', 'q1')).toBe(false);
  });

  it('marks Final Jeopardy used through its own key', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
    expect(isFinalUsed(state)).toBe(true);
  });

  it('un-marking something that was never used is a no-op', () => {
    const state = createInitialState();
    expect(reducer(state, { type: 'UNMARK_USED', categoryId: 'x', questionId: 'y' }).used).toEqual({});
  });
});

describe('final jeopardy wagers', () => {
  it('opens on the wager stage and moves to the Offer once bets are set', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_FINAL' });
    expect(state.open).toMatchObject({ kind: 'final', stage: 'wager' });

    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 500 } });
    expect(state.open).toMatchObject({ stage: 'offer' });
    expect(state.wagers).toEqual({ 'team-1': 500 });

    state = reducer(state, { type: 'CLOSE_OFFER' });
    expect(state.open).toMatchObject({ stage: 'clue' });
  });

  it('can go back to the wager stage to fix a typo', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 500 } });
    state = reducer(state, { type: 'EDIT_WAGERS' });
    expect(state.open).toMatchObject({ stage: 'wager' });
  });

  it('reopens straight on the clue when wagers are already in', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 500 } });
    state = reducer(state, { type: 'OPEN_FINAL' });
    expect(state.open).toMatchObject({ stage: 'clue' });
  });
});

describe('teams and reset', () => {
  it('renames one team only', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-3', name: 'The Know-It-Owls' });
    expect(state.teams[2].name).toBe('The Know-It-Owls');
    expect(state.teams[1].name).toBe('Team 2');
  });

  it('RESET_GAME clears scores, used cells and wagers', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'MARK_USED', categoryId: 'a', questionId: 'q' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100 } });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 900 }] });
    state = reducer(state, { type: 'RESET_GAME', toGate: false });

    expect(state.used).toEqual({});
    expect(state.wagers).toEqual({});
    expect(state.teams.every((t) => t.score === 0)).toBe(true);
    expect(state.open).toBeNull();
  });
});
