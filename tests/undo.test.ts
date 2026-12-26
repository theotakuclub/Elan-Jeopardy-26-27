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

/* ------------------------------------------------------------------------ *
 * Dessert, step by step.
 *
 * Dessert is the one place the host walks a sequence rather than opening and
 * closing one sheet, so Undo there has to mean "back one step" and nothing
 * else. Every move is its own entry: each stage change, the bets, each fold,
 * the counts, each card turned, and the payout.
 * ------------------------------------------------------------------------ */

/** Eight teams on the design fixture's scores. */
function gala(): GameState {
  const base = createInitialState(8);
  const scores = [3400, 2200, 5100, 900, -600, 4200, 2800, 1500];
  return { ...base, teams: base.teams.map((t, i) => ({ ...t, score: scores[i] })) };
}

const BETS = {
  'team-1': 1500, 'team-2': 1000, 'team-3': 800, 'team-4': 500,
  'team-5': 1000, 'team-6': 2000, 'team-7': 2800, 'team-8': 1000,
};
const COUNTS = { 'team-1': 9, 'team-2': 6, 'team-3': 11, 'team-5': 13, 'team-6': 4, 'team-7': 10 };

/** The whole walk, in order, as the host drives it. */
const WALK: Action[] = [
  { type: 'OPEN_FINAL' },
  { type: 'SET_WAGERS', wagers: BETS },
  { type: 'TOGGLE_FOLD', teamId: 'team-4' },
  { type: 'TOGGLE_FOLD', teamId: 'team-8' },
  { type: 'CLOSE_OFFER' },
  { type: 'SHOW_JESTER_HAND' },
  { type: 'SHOW_COUNTS' },
  { type: 'SET_COUNTS', counts: COUNTS },
  { type: 'SHOW_REVEAL' },
  { type: 'REVEAL_NEXT' },
  { type: 'REVEAL_NEXT' },
  { type: 'REVEAL_NEXT' },
  { type: 'REVEAL_NEXT' },
  { type: 'REVEAL_NEXT' },
  { type: 'REVEAL_NEXT' },
  { type: 'APPLY_DESSERT' },
];

/** Everything but the undo stack, which is what we are stepping through. */
const withoutHistory = (s: GameState) => ({ ...s, history: [] });

const stageOf = (s: GameState) => (s.open?.kind === 'final' ? s.open.stage : null);

describe('undo through the whole Dessert', () => {
  it('goes back exactly one step, over and over, to where it began', () => {
    // Walk it, keeping the state before each move.
    const before: GameState[] = [];
    let state = gala();
    for (const action of WALK) {
      before.push(state);
      const next = reducer(state, action);
      expect(next).not.toBe(state); // every move in the walk must do something
      state = next;
    }
    expect(stageOf(state)).toBe('results');
    expect(state.dessertResult).not.toBeNull();

    // OPEN_FINAL is navigation into the round and is not recorded; every
    // other move is, so the stack is one shorter than the walk.
    expect(state.history).toHaveLength(WALK.length - 1);

    // Now back out of it, one press at a time.
    for (let i = WALK.length - 1; i >= 1; i--) {
      state = reducer(state, { type: 'UNDO' });
      expect(withoutHistory(state)).toEqual(withoutHistory(before[i]));
    }
    expect(state.history).toHaveLength(0);
    // One more press has nothing left to take back.
    expect(reducer(state, { type: 'UNDO' })).toBe(state);
  });

  it('names every step in plain words', () => {
    let state = gala();
    const labels: string[] = [];
    for (const action of WALK) {
      const next = reducer(state, action);
      const entry = undoEntry(state, action, next);
      if (entry) labels.push(entry.label);
      state = next;
    }
    expect(labels).toEqual([
      'Entered the Dessert bets',
      'Team 4 folded',
      'Team 8 folded',
      'Closed the jester’s Offer',
      'Opened the jester’s sealed list',
      'Went to the counts',
      'Entered the Dessert counts',
      'Turned to the reveal',
      'Turned over a card',
      'Turned over a card',
      'Turned over a card',
      'Turned over a card',
      'Turned over a card',
      'Turned over a card',
      'Paid out the pot: Team 1 -1000, Team 2 -1000 and 4 more',
    ]);
  });

  it('hides exactly one card when a reveal is undone', () => {
    let state = gala();
    for (const action of WALK.slice(0, WALK.indexOf(WALK[12]) + 1)) state = reducer(state, action);
    const revealed = state.dessertRevealed;
    expect(revealed).toBeGreaterThan(1);
    state = reducer(state, { type: 'UNDO' });
    expect(state.dessertRevealed).toBe(revealed - 1);
    expect(stageOf(state)).toBe('results');
  });

  it('gives every team its score back when the payout is undone', () => {
    let state = gala();
    for (const action of WALK.slice(0, -1)) state = reducer(state, action);
    const beforeScores = state.teams.map((t) => t.score);
    const revealed = state.dessertRevealed;

    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(state.teams.map((t) => t.score)).not.toEqual(beforeScores);
    // The payout does not wind the reveal back: every card stays face up.
    expect(state.dessertRevealed).toBe(revealed);

    state = reducer(state, { type: 'UNDO' });
    expect(state.teams.map((t) => t.score)).toEqual(beforeScores);
    expect(state.dessertResult).toBeNull();
    // Back on the reveal with every card turned — not back at the counts.
    expect(stageOf(state)).toBe('results');
    expect(state.dessertRevealed).toBe(revealed);

    // And one more press takes the last card back down.
    state = reducer(state, { type: 'UNDO' });
    expect(state.dessertRevealed).toBe(revealed - 1);
  });

  it('records a step back along the step bar, so Undo returns to where it was', () => {
    let state = gala();
    for (const action of WALK.slice(0, 7)) state = reducer(state, action);
    expect(stageOf(state)).toBe('counts');
    state = reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'clue' });
    expect(stageOf(state)).toBe('clue');
    state = reducer(state, { type: 'UNDO' });
    expect(stageOf(state)).toBe('counts');
  });

  it('reopens on the reveal once cards have been turned', () => {
    let state = gala();
    for (const action of WALK.slice(0, 11)) state = reducer(state, action);
    expect(state.dessertRevealed).toBe(2);
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_FINAL' });
    expect(stageOf(state)).toBe('results');
  });
});
