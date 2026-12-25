/**
 * Undo: one step back, exactly, for anything that could move a score.
 */
import { describe, expect, it } from 'vitest';
import {
  CURIO_LAST_DANCE,
  CURIO_POISONED_CHALICE,
  HISTORY_LIMIT,
  cellKey,
  createInitialState,
  reducer,
  toPersisted,
  undoEntry,
  undoableLabel,
} from '../src/engine';
import type { Action, CurioData, GameState } from '../src/engine';

const CHALICE: CurioData = {
  id: CURIO_POISONED_CHALICE,
  name: 'Poisoned Chalice',
  startingBid: 300,
  effect: 'Pick a team; its next correct answer pays half.',
};

const DANCE: CurioData = {
  id: CURIO_LAST_DANCE,
  name: 'The Last Dance',
  startingBid: 300,
  effect: 'You and a partner team dance through four 500-point questions off the board.',
};

const scoreOf = (s: GameState, id: string) => s.teams.find((t) => t.id === id)!.score;

function withScores(scores: Record<string, number>): GameState {
  const base = createInitialState();
  return { ...base, teams: base.teams.map((t) => ({ ...t, score: scores[t.id] ?? 0 })) };
}

/** Run a list of actions in order. */
function run(state: GameState, actions: Action[]): GameState {
  return actions.reduce(reducer, state);
}

/** Everything but the history, which is what undoing must restore. */
const bones = (s: GameState) => ({ ...s, history: [] });

describe('what is recorded', () => {
  it('records nothing for navigation', () => {
    const start = run(withScores({ 'team-1': 1000 }), [
      { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-1' },
      { type: 'SHOW_CLUE' },
      { type: 'REVEAL_ANSWER' },
      { type: 'OPEN_SCORING' },
      { type: 'CLOSE_SCORING' },
      { type: 'CLOSE_VIEW' },
      { type: 'OPEN_FINAL' },
      { type: 'CLOSE_VIEW' },
      { type: 'NEXT_CURIO' },
      { type: 'PREV_CURIO' },
      { type: 'NO_SALE' },
      { type: 'REVEAL_NEXT' },
      { type: 'OPEN_RESET_CONFIRM' },
      { type: 'CLOSE_RESET_CONFIRM' },
    ]);
    expect(start.history).toEqual([]);
    expect(undoableLabel(start)).toBeNull();
  });

  it('records an action the engine refused as nothing at all', () => {
    const state = withScores({ 'team-1': 100 });
    // 100 points cannot buy a 300-point lot.
    const after = reducer(state, { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-1', price: 300 });
    expect(after).toBe(state);
    expect(after.history).toEqual([]);
  });

  it('says in plain words what it will take back', () => {
    let state = withScores({ 'team-1': 1000, 'team-3': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-3', price: 400 });
    expect(undoableLabel(state)).toBe('Sold the Poisoned Chalice to Team 3 for 400');

    state = reducer(state, { type: 'USE_CURIO', curioId: CHALICE.id, targetTeamId: 'team-1' });
    expect(undoableLabel(state)).toBe('Team 3 used the Poisoned Chalice on Team 1');
  });

  it('does not double the article on a curio whose name carries one', () => {
    let state = withScores({ 'team-1': 1000, 'team-2': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: DANCE, teamId: 'team-1', price: 300 });
    expect(undoableLabel(state)).toBe('Sold The Last Dance to Team 1 for 300');
    state = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-2',
      danceQuestionIds: ['dance-1', 'dance-2', 'dance-3', 'dance-4'],
    });
    expect(undoableLabel(state)).toBe('Team 1 used The Last Dance on Team 2');

    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: -200 });
    expect(undoableLabel(state)).toBe('Adjusted Team 1 by -200');
  });

  it('describes a score by what actually moved, not by what was asked for', () => {
    let state = withScores({ 'team-1': 0, 'team-2': 0 });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-3' });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    expect(undoableLabel(state)).toBe('Team 1 signed a contract');

    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [
        { teamId: 'team-1', amount: 600 },
        { teamId: 'team-2', amount: -600 },
      ],
      verdicts: { 'team-1': { kind: 'right' }, 'team-2': { kind: 'wrong' } },
    });
    // The contract doubled team 1's 600, and the label says so.
    expect(undoableLabel(state)).toBe('Scored Team 1 +1200 and Team 2 -600');
  });

  it('is asked about every action through one helper', () => {
    const state = createInitialState();
    expect(undoEntry(state, { type: 'REVEAL_ANSWER' }, state)).toBeNull();
    expect(undoEntry(state, { type: 'CLOSE_AUCTION' }, state)).toEqual({
      label: 'Closed the Midnight Auction',
    });
  });
});

describe('undoing', () => {
  const cases: Array<{ what: string; act: (s: GameState) => GameState }> = [
    {
      what: 'a score',
      act: (s) =>
        run(s, [
          { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-1' },
          { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: 200 }], verdicts: { 'team-1': { kind: 'right' } } },
        ]),
    },
    {
      what: 'a signature',
      act: (s) =>
        run(s, [
          { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-1' },
          { type: 'TOGGLE_SIGNATURE', teamId: 'team-2' },
        ]),
    },
    {
      what: 'a sale',
      act: (s) => reducer(s, { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-1', price: 400 }),
    },
    {
      what: 'an unsale',
      act: (s) =>
        run(s, [
          { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-1', price: 400 },
          { type: 'UNSELL_CURIO', curioId: CHALICE.id },
        ]),
    },
    {
      what: 'using a curio',
      act: (s) =>
        run(s, [
          { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-1', price: 400 },
          { type: 'USE_CURIO', curioId: CHALICE.id, targetTeamId: 'team-2' },
        ]),
    },
    {
      what: 'unusing a curio',
      act: (s) =>
        run(s, [
          { type: 'SELL_CURIO', curio: CHALICE, teamId: 'team-1', price: 400 },
          { type: 'USE_CURIO', curioId: CHALICE.id, targetTeamId: 'team-2' },
          { type: 'UNUSE_CURIO', curioId: CHALICE.id },
        ]),
    },
    {
      what: 'a manual adjust',
      act: (s) => reducer(s, { type: 'ADJUST_SCORE', teamId: 'team-4', amount: 500 }),
    },
    {
      what: 'a rename',
      act: (s) => reducer(s, { type: 'SET_TEAM_NAME', teamId: 'team-4', name: 'Quizzly Bears' }),
    },
    {
      what: 'marking a cell used',
      act: (s) => reducer(s, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-2' }),
    },
    {
      what: 'un-marking a cell',
      act: (s) =>
        run(s, [
          { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-2' },
          { type: 'UNMARK_USED', categoryId: 'retro', questionId: 'retro-2' },
        ]),
    },
    {
      what: 'closing the auction',
      act: (s) => reducer(s, { type: 'CLOSE_AUCTION' }),
    },
    {
      what: 'the Dessert bets',
      act: (s) =>
        run(s, [
          { type: 'OPEN_FINAL' },
          { type: 'SET_WAGERS', wagers: { 'team-1': 300 } },
        ]),
    },
    {
      what: 'a fold',
      act: (s) =>
        run(s, [
          { type: 'OPEN_FINAL' },
          { type: 'SET_WAGERS', wagers: {} },
          { type: 'TOGGLE_FOLD', teamId: 'team-8' },
        ]),
    },
    {
      what: 'the Dessert counts',
      act: (s) =>
        run(s, [
          { type: 'OPEN_FINAL' },
          { type: 'SET_WAGERS', wagers: {} },
          { type: 'CLOSE_OFFER' },
          { type: 'SET_COUNTS', counts: { 'team-1': 4 } },
        ]),
    },
  ];

  const start = withScores({
    'team-1': 1000,
    'team-2': 900,
    'team-3': 800,
    'team-4': 700,
    'team-5': 600,
    'team-6': 500,
    'team-7': 400,
    'team-8': 300,
  });

  for (const { what, act } of cases) {
    it(`puts back exactly what was there before ${what}`, () => {
      const before = act(start);
      const changed = before.history[before.history.length - 1];
      expect(changed, `${what} was not recorded`).toBeDefined();

      const after = reducer(before, { type: 'UNDO' });
      expect(bones(after)).toEqual(bones(changed.state));
      expect(after.history).toEqual(before.history.slice(0, -1));
    });
  }

  it('settles Dessert and takes it back whole', () => {
    const start = withScores({ 'team-1': 1000, 'team-2': 1000 });
    let state = run(start, [
      { type: 'OPEN_FINAL' },
      { type: 'SET_WAGERS', wagers: { 'team-1': 400, 'team-2': 400 } },
      { type: 'CLOSE_OFFER' },
      { type: 'SET_COUNTS', counts: Object.fromEntries(start.teams.map((t) => [t.id, 1])) },
    ]);
    const before = state;
    state = reducer(state, { type: 'APPLY_DESSERT' });
    state = reducer(state, { type: 'SET_COUNTS', counts: { ...state.counts, 'team-1': 9 } });
    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(scoreOf(state, 'team-1')).toBe(1400);

    state = reducer(state, { type: 'UNDO' }); // the second settlement
    expect(scoreOf(state, 'team-1')).toBe(1000);
    state = reducer(state, { type: 'UNDO' }); // the recount
    state = reducer(state, { type: 'UNDO' }); // the first settlement
    expect(bones(state)).toEqual(bones(before));
  });

  it('does nothing when there is nothing to undo', () => {
    const state = createInitialState();
    expect(reducer(state, { type: 'UNDO' })).toBe(state);
  });

  it('goes back one step at a time, in order', () => {
    let state = withScores({ 'team-1': 0 });
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-2', amount: 200 });
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-3', amount: 300 });
    expect(state.history).toHaveLength(3);

    state = reducer(state, { type: 'UNDO' });
    expect(scoreOf(state, 'team-3')).toBe(0);
    expect(scoreOf(state, 'team-2')).toBe(200);
    state = reducer(state, { type: 'UNDO' });
    expect(scoreOf(state, 'team-2')).toBe(0);
    state = reducer(state, { type: 'UNDO' });
    expect(scoreOf(state, 'team-1')).toBe(0);
    expect(state.history).toEqual([]);
  });
});

describe('the history itself', () => {
  it('keeps at most the last 30 steps', () => {
    let state = createInitialState();
    for (let i = 0; i < HISTORY_LIMIT + 12; i++) {
      state = reducer(state, { type: 'ADJUST_SCORE', teamId: `team-${(i % 8) + 1}`, amount: 1 });
    }
    expect(HISTORY_LIMIT).toBe(30);
    expect(state.history).toHaveLength(HISTORY_LIMIT);
    // The oldest steps fell off the end: undoing all of them cannot reach 0.
    for (let i = 0; i < HISTORY_LIMIT; i++) state = reducer(state, { type: 'UNDO' });
    expect(state.teams.reduce((sum, t) => sum + t.score, 0)).toBe(12);
  });

  it('collapses a name typed letter by letter into one step', () => {
    let state = createInitialState();
    for (const name of ['Q', 'Qu', 'Qui', 'Quiz']) {
      state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name });
    }
    expect(state.history).toHaveLength(1);
    state = reducer(state, { type: 'UNDO' });
    expect(state.teams[0].name).toBe('Team 1');
  });

  it('does not collapse two separate score adjustments', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    expect(state.history).toHaveLength(2);
    state = reducer(state, { type: 'UNDO' });
    expect(scoreOf(state, 'team-1')).toBe(100);
  });

  it('does not collapse renames of two different teams', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name: 'A' });
    state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-2', name: 'B' });
    expect(state.history).toHaveLength(2);
  });

  it('is never written to a save', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    expect(state.history).toHaveLength(1);
    expect(Object.keys(toPersisted(state))).not.toContain('history');
  });

  it('is cleared by starting over and by loading a save', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    expect(reducer(state, { type: 'RESET_GAME', toGate: false }).history).toEqual([]);
    expect(reducer(state, { type: 'LOAD_SAVE', state }).history).toEqual([]);
  });

  it('never nests a history inside a history', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 100 });
    state = reducer(state, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-1' });
    for (const entry of state.history) expect(entry.state.history).toEqual([]);
    expect(state.history.map((e) => e.state.used)).toEqual([{}, {}]);
    expect(cellKey('retro', 'retro-1') in state.used).toBe(true);
  });
});
