import { describe, expect, it } from 'vitest';
import { createInitialState, finalAwards, finalPot, invertAwards, reducer } from '../src/engine';

const teams = [
  { id: 'team-1', name: 'One', score: 1000 },
  { id: 'team-2', name: 'Two', score: 500 },
  { id: 'team-3', name: 'Three', score: 0 },
];
const wagers = { 'team-1': 400, 'team-2': 500, 'team-3': 0 };

describe('finalPot', () => {
  it('adds up every team\u2019s wager, the winner\u2019s included', () => {
    expect(finalPot(teams, wagers)).toBe(900);
  });

  it('is zero when nobody wagered', () => {
    expect(finalPot(teams, {})).toBe(0);
  });
});

describe('finalAwards', () => {
  it('gives the winner the whole pot and takes every loser its own wager', () => {
    expect(finalAwards(teams, wagers, 'team-1')).toEqual([
      { teamId: 'team-1', amount: 900 },
      { teamId: 'team-2', amount: -500 },
    ]);
  });

  it('still pays the pot to a winner that wagered nothing', () => {
    expect(finalAwards(teams, wagers, 'team-3')).toEqual([
      { teamId: 'team-1', amount: -400 },
      { teamId: 'team-2', amount: -500 },
      { teamId: 'team-3', amount: 900 },
    ]);
  });

  it('treats a missing wager as zero', () => {
    expect(finalAwards(teams, {}, 'team-1')).toEqual([]);
  });

  it('invertAwards is the exact opposite', () => {
    const awards = finalAwards(teams, wagers, 'team-1');
    expect(invertAwards(awards)).toEqual([
      { teamId: 'team-1', amount: -900 },
      { teamId: 'team-2', amount: 500 },
    ]);
  });
});

function gameWithWagers() {
  let state = createInitialState();
  state = reducer(state, { type: 'OPEN_FINAL' });
  state = reducer(state, {
    type: 'SET_WAGERS',
    wagers: { 'team-1': 400, 'team-2': 500, 'team-3': 1000 },
  });
  return state;
}

describe('AWARD_FINAL', () => {
  it('settles the round from the single winner', () => {
    let state = gameWithWagers();
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });

    // Pot is 400 + 500 + 1000 = 1900, all of it to team-2.
    expect(state.teams[0].score).toBe(-400);
    expect(state.teams[1].score).toBe(1900);
    expect(state.teams[2].score).toBe(-1000);
    expect(state.teams[3].score).toBe(0);
    expect(state.finalResult).toBe('team-2');
    expect(state.open).toMatchObject({ awarded: true, scoringOpen: false });
  });

  it('corrects a mis-picked winner instead of applying twice', () => {
    let state = gameWithWagers();
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-1' });

    // Exactly as if team-1 had been picked first.
    expect(state.teams[0].score).toBe(1900);
    expect(state.teams[1].score).toBe(-500);
    expect(state.teams[2].score).toBe(-1000);
    expect(state.finalResult).toBe('team-1');
  });

  it('picking the same winner again is idempotent', () => {
    let state = gameWithWagers();
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });
    const after = state.teams.map((t) => t.score);
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });
    expect(state.teams.map((t) => t.score)).toEqual(after);
  });

  it('re-entering wagers undoes the applied result first', () => {
    let state = gameWithWagers();
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100 } });

    expect(state.teams.every((t) => t.score === 0)).toBe(true);
    expect(state.finalResult).toBeNull();
    expect(state.open).toMatchObject({ awarded: false, stage: 'clue' });
  });

  it('scores can go negative past zero', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-5': 2500 } });
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-1' });
    expect(state.teams[4].score).toBe(-2500);
    expect(state.teams[0].score).toBe(2500);
  });

  it('RESET_GAME forgets the final result', () => {
    let state = gameWithWagers();
    state = reducer(state, { type: 'AWARD_FINAL', winnerTeamId: 'team-2' });
    state = reducer(state, { type: 'RESET_GAME' });
    expect(state.finalResult).toBeNull();
    expect(state.teams.every((t) => t.score === 0)).toBe(true);
  });
});
