import { describe, expect, it } from 'vitest';
import {
  DESSERT_BROKE_MAX_BET,
  DESSERT_STAGES,
  betProblem,
  betProblems,
  createInitialState,
  dessertAwards,
  dessertReady,
  dessertStageIndex,
  dessertWinners,
  formatScore,
  galaPedestal,
  deserializeSave,
  offerEligible,
  reducer,
  revealOrder,
  selectGalaWinners,
  serializeSave,
  toPersisted,
} from '../src/engine';
import type { GameState } from '../src/engine';

const scoreOf = (s: GameState, id: string) => s.teams.find((t) => t.id === id)!.score;
const amountFor = (s: GameState, id: string) =>
  (s.dessertResult ?? []).find((a) => a.teamId === id)?.amount ?? 0;

/** A game of four teams with the given scores. */
function game(scores: number[]): GameState {
  const base = createInitialState(scores.length);
  return { ...base, teams: base.teams.map((t, i) => ({ ...t, score: scores[i] })) };
}

/** Bet, fold, count and settle, in one go. */
function play(
  state: GameState,
  bets: Record<string, number>,
  folds: string[],
  counts: Record<string, number>,
): GameState {
  let next = reducer(state, { type: 'OPEN_FINAL' });
  next = reducer(next, { type: 'SET_WAGERS', wagers: bets });
  for (const id of folds) next = reducer(next, { type: 'TOGGLE_FOLD', teamId: id });
  next = reducer(next, { type: 'CLOSE_OFFER' });
  next = reducer(next, { type: 'SHOW_JESTER_HAND' });
  next = reducer(next, { type: 'SHOW_COUNTS' });
  next = reducer(next, { type: 'SET_COUNTS', counts });
  return reducer(next, { type: 'APPLY_DESSERT' });
}

/** The stage the Dessert overlay is showing, or null when it is not open. */
const stageOf = (s: GameState) => (s.open?.kind === 'final' ? s.open.stage : null);

describe('bets', () => {
  it('lets a team bet anything up to its score', () => {
    const team = { id: 'team-1', name: 'One', score: 800 };
    expect(betProblem(team, 0)).toBeNull();
    expect(betProblem(team, 800)).toBeNull();
    expect(betProblem(team, 801)).toBe('One has only 800 to bet');
  });

  it('writes the figures it refuses the way the rest of the board writes them', () => {
    // The card above the box reads "Up to 2,400"; the refusal under it read
    // "has only 2400 to bet". Same number, two spellings, one screen.
    const rich = { id: 'team-1', name: 'One', score: 2400 };
    expect(betProblem(rich, 2401)).toBe('One has only 2,400 to bet');
    const buried = { id: 'team-2', name: 'Two', score: -1200 };
    expect(betProblem(buried, DESSERT_BROKE_MAX_BET + 1)).toBe(
      `Two is out of points and may bet at most ${formatScore(DESSERT_BROKE_MAX_BET)}`,
    );
  });

  it('refuses a negative or fractional bet', () => {
    const team = { id: 'team-1', name: 'One', score: 800 };
    expect(betProblem(team, -1)).toBe('One cannot bet less than nothing');
    expect(betProblem(team, 12.5)).toBe("One's bet must be a whole number");
  });

  it('lets a broke team bet on credit, up to the cap', () => {
    const broke = { id: 'team-1', name: 'One', score: 0 };
    const buried = { id: 'team-2', name: 'Two', score: -600 };
    expect(betProblem(broke, DESSERT_BROKE_MAX_BET)).toBeNull();
    expect(betProblem(buried, DESSERT_BROKE_MAX_BET)).toBeNull();
    expect(betProblem(broke, DESSERT_BROKE_MAX_BET + 1)).toBe(
      `One is out of points and may bet at most ${formatScore(DESSERT_BROKE_MAX_BET)}`,
    );
  });

  it('collects every problem at once', () => {
    const teams = [
      { id: 'team-1', name: 'One', score: 800 },
      { id: 'team-2', name: 'Two', score: 500 },
    ];
    const problems = betProblems(teams, { 'team-1': 900, 'team-2': 100 });
    expect(Object.keys(problems)).toEqual(['team-1']);
  });

  it('the reducer refuses an illegal set of bets outright', () => {
    const state = reducer(game([800, 500, 500, 500]), { type: 'OPEN_FINAL' });
    const after = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 900 } });
    expect(after).toBe(state);
    expect(after.wagers).toEqual({});
  });

  it('moves on to the Offer once the bets are in', () => {
    let state = reducer(game([800, 500, 500, 500]), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 400, 'team-2': 100 } });
    expect(state.open).toMatchObject({ kind: 'final', stage: 'offer' });
  });
});

describe("the jester's Offer", () => {
  it('goes to the bottom three', () => {
    const state = game([1000, 800, 600, 400, 200]);
    expect(offerEligible(state)).toEqual(['team-5', 'team-4', 'team-3']);
  });

  it('includes everyone level with the third from bottom', () => {
    const state = game([1000, 800, 400, 400, 400]);
    expect(offerEligible(state).sort()).toEqual(['team-3', 'team-4', 'team-5']);

    const wider = game([1000, 400, 400, 400, 400]);
    expect(offerEligible(wider).sort()).toEqual(['team-2', 'team-3', 'team-4', 'team-5']);
  });

  it('refuses a fold from a team that was never offered it', () => {
    let state = reducer(game([1000, 800, 600, 400]), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: {} });
    const after = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-1' });
    expect(after).toBe(state);
    expect(after.folded).toEqual([]);
  });

  it('is a toggle', () => {
    let state = reducer(game([1000, 800, 600, 400]), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: {} });
    state = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-4' });
    expect(state.folded).toEqual(['team-4']);
    state = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-4' });
    expect(state.folded).toEqual([]);
  });

  it('leaves a folded team untouched by the settlement', () => {
    const state = play(
      game([1000, 1000, 1000, 1000]),
      { 'team-1': 500, 'team-2': 500, 'team-3': 500, 'team-4': 500 },
      ['team-4'],
      { 'team-1': 10, 'team-2': 5, 'team-3': 1 },
    );
    expect(scoreOf(state, 'team-4')).toBe(1000);
    expect(amountFor(state, 'team-4')).toBe(0);
  });
});

describe('the settlement', () => {
  it('a single winner takes the smaller of the two bets from each loser', () => {
    const state = play(
      game([1000, 1000, 1000]),
      { 'team-1': 600, 'team-2': 400, 'team-3': 200 },
      [],
      { 'team-1': 9, 'team-2': 5, 'team-3': 3 },
    );
    // Winner bet 600: takes min(400,600)=400 and min(200,600)=200.
    expect(scoreOf(state, 'team-1')).toBe(1600);
    expect(scoreOf(state, 'team-2')).toBe(600);
    expect(scoreOf(state, 'team-3')).toBe(800);
  });

  it('caps the take at the winner’s own bet', () => {
    const state = play(
      game([1000, 1000]),
      { 'team-1': 100, 'team-2': 900 },
      [],
      { 'team-1': 9, 'team-2': 2 },
    );
    // The winner only risked 100, so it can only take 100.
    expect(scoreOf(state, 'team-1')).toBe(1100);
    expect(scoreOf(state, 'team-2')).toBe(900);
  });

  it('a winner that bet nothing takes nothing', () => {
    const state = play(
      game([1000, 1000]),
      { 'team-1': 0, 'team-2': 800 },
      [],
      { 'team-1': 9, 'team-2': 2 },
    );
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(scoreOf(state, 'team-2')).toBe(1000);
  });

  it('splits a tie, so a loser pays no more than it would have to one winner', () => {
    const state = play(
      game([1000, 1000, 1000]),
      { 'team-1': 400, 'team-2': 400, 'team-3': 400 },
      [],
      { 'team-1': 7, 'team-2': 7, 'team-3': 2 },
    );
    // The loser pays 400 in all, 200 to each winner.
    expect(scoreOf(state, 'team-3')).toBe(600);
    expect(scoreOf(state, 'team-1')).toBe(1200);
    expect(scoreOf(state, 'team-2')).toBe(1200);
  });

  it('rounds a split that does not divide evenly', () => {
    const state = play(
      game([1000, 1000, 1000]),
      { 'team-1': 400, 'team-2': 400, 'team-3': 101 },
      [],
      { 'team-1': 7, 'team-2': 7, 'team-3': 2 },
    );
    // min(101, 400) = 101, halved and rounded: 51 to one, 51 to the other.
    expect(scoreOf(state, 'team-1')).toBe(1051);
    expect(scoreOf(state, 'team-2')).toBe(1051);
    expect(scoreOf(state, 'team-3')).toBe(898);
  });

  it('never creates or destroys points', () => {
    const state = play(
      game([1000, 900, 800, 700]),
      { 'team-1': 333, 'team-2': 700, 'team-3': 125, 'team-4': 700 },
      [],
      { 'team-1': 6, 'team-2': 6, 'team-3': 4, 'team-4': 1 },
    );
    const total = state.teams.reduce((sum, t) => sum + t.score, 0);
    expect(total).toBe(1000 + 900 + 800 + 700);
  });

  it('a negative count can still win if it is the highest', () => {
    const state = play(
      game([1000, 1000]),
      { 'team-1': 200, 'team-2': 200 },
      [],
      { 'team-1': -1, 'team-2': -4 },
    );
    expect(dessertWinners(state)).toEqual(['team-1']);
    expect(scoreOf(state, 'team-1')).toBe(1200);
    expect(scoreOf(state, 'team-2')).toBe(800);
  });

  it('pays nothing when everyone left standing ties', () => {
    const state = play(
      game([1000, 1000]),
      { 'team-1': 500, 'team-2': 500 },
      [],
      { 'team-1': 4, 'team-2': 4 },
    );
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(scoreOf(state, 'team-2')).toBe(1000);
  });
});

describe('applying, and changing your mind', () => {
  it('is unavailable until every standing team has a count', () => {
    let state = reducer(game([1000, 1000, 1000]), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 100, 'team-3': 100 } });
    state = reducer(state, { type: 'CLOSE_OFFER' });
    expect(dessertReady(state)).toBe(false);

    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 5, 'team-2': 3 } });
    expect(dessertReady(state)).toBe(false);
    expect(reducer(state, { type: 'APPLY_DESSERT' })).toBe(state);

    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 5, 'team-2': 3, 'team-3': 1 } });
    expect(dessertReady(state)).toBe(true);
  });

  it('is unavailable when everyone folded', () => {
    let state = reducer(game([400, 400, 400]), { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 100, 'team-3': 100 } });
    for (const id of ['team-1', 'team-2', 'team-3']) state = reducer(state, { type: 'TOGGLE_FOLD', teamId: id });
    expect(dessertReady(state)).toBe(false);
    expect(reducer(state, { type: 'APPLY_DESSERT' })).toBe(state);
  });

  it('applying again corrects the round instead of settling it twice', () => {
    let state = play(
      game([1000, 1000]),
      { 'team-1': 300, 'team-2': 300 },
      [],
      { 'team-1': 8, 'team-2': 2 },
    );
    expect(scoreOf(state, 'team-1')).toBe(1300);

    // The guides recount: team 2 actually won.
    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 2, 'team-2': 8 } });
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(scoreOf(state, 'team-2')).toBe(1000);
    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(scoreOf(state, 'team-1')).toBe(700);
    expect(scoreOf(state, 'team-2')).toBe(1300);
  });

  it('drops the results view when the counts change under it', () => {
    let state = play(
      game([1000, 1000]),
      { 'team-1': 300, 'team-2': 300 },
      [],
      { 'team-1': 8, 'team-2': 2 },
    );
    expect(state.open).toMatchObject({ stage: 'results', awarded: true });

    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 2, 'team-2': 8 } });
    // Nothing is settled any more, so the overlay must not keep showing a
    // result: it steps back to the counts, where the host is.
    expect(state.open).toMatchObject({ stage: 'counts', awarded: false });
    expect(state.dessertResult).toBeNull();
  });

  it('changing a fold takes the settlement back first', () => {
    let state = play(
      game([1000, 1000, 400]),
      { 'team-1': 300, 'team-2': 300, 'team-3': 300 },
      [],
      { 'team-1': 8, 'team-2': 2, 'team-3': 1 },
    );
    expect(scoreOf(state, 'team-1')).toBe(1600);

    state = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-3' });
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(scoreOf(state, 'team-3')).toBe(400);
    expect(state.dessertResult).toBeNull();
  });

  it('editing a bet after applying takes the settlement back first', () => {
    let state = play(
      game([1000, 1000]),
      { 'team-1': 300, 'team-2': 300 },
      [],
      { 'team-1': 8, 'team-2': 2 },
    );
    expect(scoreOf(state, 'team-1')).toBe(1300);

    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 300 } });
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(scoreOf(state, 'team-2')).toBe(1000);

    state = reducer(state, { type: 'CLOSE_OFFER' });
    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(scoreOf(state, 'team-1')).toBe(1100);
    expect(scoreOf(state, 'team-2')).toBe(900);
  });
});

describe('the reveal', () => {
  it('runs from the lowest count upwards, folded teams aside', () => {
    const state = play(
      game([1000, 1000, 1000, 400]),
      { 'team-1': 100, 'team-2': 100, 'team-3': 100, 'team-4': 100 },
      ['team-4'],
      { 'team-1': 7, 'team-2': 2, 'team-3': 5 },
    );
    expect(revealOrder(state)).toEqual(['team-2', 'team-3', 'team-1']);
  });

  it('steps one team at a time and stops at the end', () => {
    let state = play(
      game([1000, 1000]),
      { 'team-1': 100, 'team-2': 100 },
      [],
      { 'team-1': 7, 'team-2': 2 },
    );
    expect(state.dessertRevealed).toBe(0);
    state = reducer(state, { type: 'REVEAL_NEXT' });
    state = reducer(state, { type: 'REVEAL_NEXT' });
    expect(state.dessertRevealed).toBe(2);
    expect(reducer(state, { type: 'REVEAL_NEXT' })).toBe(state);
  });
});

describe('Dessert survives saving', () => {
  it('round-trips bets, folds, counts and the settlement', () => {
    const state = play(
      game([1000, 1000, 400]),
      { 'team-1': 300, 'team-2': 200, 'team-3': 100 },
      ['team-3'],
      { 'team-1': 8, 'team-2': 2 },
    );
    const file = deserializeSave(serializeSave(state));
    expect(file.ok).toBe(true);
    if (file.ok) {
      expect(file.state.wagers).toEqual({ 'team-1': 300, 'team-2': 200, 'team-3': 100 });
      expect(file.state.folded).toEqual(['team-3']);
      expect(file.state.counts).toEqual({ 'team-1': 8, 'team-2': 2 });
      expect(file.state.dessertResult).toEqual(state.dessertResult);
    }
  });

  it('reads a save written before Dessert as a clean slate', () => {
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    delete old.folded;
    delete old.counts;
    delete old.dessertResult;
    delete old.dessertRevealed;
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.folded).toEqual([]);
      expect(result.state.counts).toEqual({});
      expect(result.state.dessertResult).toBeNull();
      expect(result.state.dessertRevealed).toBe(0);
    }
  });
});

describe('dessertAwards on its own', () => {
  it('returns nothing when the counts are incomplete', () => {
    const state = { ...game([1000, 1000]), counts: { 'team-1': 5 } };
    expect(dessertAwards(state)).toEqual([]);
  });
});

describe('the six steps of Dessert', () => {
  const four = () => game([1000, 900, 800, 700]);

  it('runs them in order, and each step is reached by its own action', () => {
    expect(DESSERT_STAGES).toEqual(['wager', 'offer', 'clue', 'jester', 'counts', 'results']);

    let state = reducer(four(), { type: 'OPEN_FINAL' });
    expect(stageOf(state)).toBe('wager');

    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 100 } });
    expect(stageOf(state)).toBe('offer');

    state = reducer(state, { type: 'CLOSE_OFFER' });
    expect(stageOf(state)).toBe('clue');

    state = reducer(state, { type: 'SHOW_JESTER_HAND' });
    expect(stageOf(state)).toBe('jester');

    state = reducer(state, { type: 'SHOW_COUNTS' });
    expect(stageOf(state)).toBe('counts');

    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 5, 'team-2': 3, 'team-3': 1, 'team-4': 0 } });
    expect(stageOf(state)).toBe('counts');

    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(stageOf(state)).toBe('results');
  });

  it('will not skip a step forward', () => {
    const bets = reducer(four(), { type: 'OPEN_FINAL' });
    // The jester's hand is two steps away from the bets, and the counts three.
    expect(reducer(bets, { type: 'SHOW_JESTER_HAND' })).toBe(bets);
    expect(reducer(bets, { type: 'SHOW_COUNTS' })).toBe(bets);

    const offer = reducer(bets, { type: 'SET_WAGERS', wagers: { 'team-1': 100 } });
    expect(reducer(offer, { type: 'SHOW_COUNTS' })).toBe(offer);
    expect(stageOf(reducer(offer, { type: 'SHOW_JESTER_HAND' }))).toBe('offer');
  });

  it('steps back to a step already walked, and never forward', () => {
    let state = play(four(), { 'team-1': 300, 'team-2': 200, 'team-3': 100, 'team-4': 100 }, [], {
      'team-1': 7,
      'team-2': 4,
      'team-3': 2,
      'team-4': 1,
    });
    expect(stageOf(state)).toBe('results');

    // Back to the clue to read it out again.
    state = reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'clue' });
    expect(stageOf(state)).toBe('clue');

    // ...and forward is not this action's job.
    expect(reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'counts' })).toBe(state);
    expect(reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'clue' })).toBe(state);
    expect(stageOf(reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'wager' }))).toBe('wager');
  });

  it('moves no money by stepping about', () => {
    const settled = play(four(), { 'team-1': 300, 'team-2': 200, 'team-3': 100, 'team-4': 100 }, [], {
      'team-1': 7,
      'team-2': 4,
      'team-3': 2,
      'team-4': 1,
    });
    const scores = settled.teams.map((t) => t.score);
    let state = reducer(settled, { type: 'GO_TO_DESSERT_STEP', step: 'jester' });
    state = reducer(state, { type: 'SHOW_COUNTS' });
    expect(state.teams.map((t) => t.score)).toEqual(scores);
    expect(state.dessertResult).toEqual(settled.dessertResult);
  });

  it('reopens Dessert where the host left it', () => {
    const four4 = four();
    expect(stageOf(reducer(four4, { type: 'OPEN_FINAL' }))).toBe('wager');

    let state = reducer(four4, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 100 } });
    state = reducer(state, { type: 'CLOSE_VIEW' });
    expect(stageOf(reducer(state, { type: 'OPEN_FINAL' }))).toBe('clue');

    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'GO_TO_DESSERT_STEP', step: 'clue' });
    state = reducer(state, { type: 'SHOW_JESTER_HAND' });
    state = reducer(state, { type: 'SHOW_COUNTS' });
    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 2, 'team-2': 1, 'team-3': 0, 'team-4': 0 } });
    state = reducer(state, { type: 'CLOSE_VIEW' });
    expect(stageOf(reducer(state, { type: 'OPEN_FINAL' }))).toBe('counts');

    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'APPLY_DESSERT' });
    state = reducer(state, { type: 'CLOSE_VIEW' });
    expect(stageOf(reducer(state, { type: 'OPEN_FINAL' }))).toBe('results');
  });

  it('drops the results view back to the counts when the counts change under it', () => {
    let state = play(four(), { 'team-1': 300, 'team-2': 200, 'team-3': 100, 'team-4': 100 }, [], {
      'team-1': 7,
      'team-2': 4,
      'team-3': 2,
      'team-4': 1,
    });
    expect(stageOf(state)).toBe('results');
    state = reducer(state, { type: 'SET_COUNTS', counts: { 'team-1': 1, 'team-2': 9, 'team-3': 2, 'team-4': 1 } });
    // Back to the step the host is actually on, not two steps further back.
    expect(stageOf(state)).toBe('counts');
    expect(state.dessertResult).toBeNull();
  });

  it('orders the steps for the step bar', () => {
    expect(dessertStageIndex('wager')).toBe(0);
    expect(dessertStageIndex('results')).toBe(DESSERT_STAGES.length - 1);
    expect(dessertStageIndex('jester')).toBeLessThan(dessertStageIndex('counts'));
  });
});

/* ------------------------------------------------------------------------ *
 * Who wins the Gala.
 *
 * The pot and the Gala are two different prizes, and the design's own
 * example is the case that proves it: Team 5 takes the pot and Team 3 still
 * wins the night. The pedestal belongs to the highest FINAL score.
 * ------------------------------------------------------------------------ */

/** Eight teams on the scores the design's fixture starts from. */
function eight(scores: number[]): GameState {
  const base = createInitialState(8);
  return { ...base, teams: base.teams.map((t, i) => ({ ...t, score: scores[i] })) };
}

describe('the Gala winner', () => {
  it('crowns the highest final score, not whoever took the pot', () => {
    // The design's fixture, run through our engine.
    const state = play(
      eight([3400, 2200, 5100, 900, -600, 4200, 2800, 1500]),
      {
        'team-1': 1500, 'team-2': 1000, 'team-3': 800, 'team-4': 500,
        'team-5': 1000, 'team-6': 2000, 'team-7': 2800, 'team-8': 1000,
      },
      ['team-4', 'team-8'],
      { 'team-1': 9, 'team-2': 6, 'team-3': 11, 'team-5': 13, 'team-6': 4, 'team-7': 10 },
    );
    // Team 5 counted the most anime, so the pot is theirs.
    expect(dessertWinners(state)).toEqual(['team-5']);
    // Team 3 still finishes the night in front.
    expect(scoreOf(state, 'team-3')).toBe(4300);
    expect(scoreOf(state, 'team-5')).toBe(4200);
    expect(selectGalaWinners(state)).toEqual(['team-3']);
  });

  it('shares the pedestal when two teams finish level', () => {
    const state = eight([2075, 1000, 900, 800, 700, 2075, 600, 500]);
    expect(selectGalaWinners(state)).toEqual(['team-1', 'team-6']);
  });

  it('leaves the pot winner off the pedestal when they finish last', () => {
    // Team 4 wins a tiny pot off teams that bet nothing and is still bottom.
    const state = play(
      eight([5000, 4000, 3000, 100, 2000, 1800, 1600, 1400]),
      { 'team-4': 100 },
      [],
      { 'team-1': 1, 'team-2': 1, 'team-3': 1, 'team-4': 9, 'team-5': 1, 'team-6': 1, 'team-7': 1, 'team-8': 1 },
    );
    expect(dessertWinners(state)).toEqual(['team-4']);
    expect(selectGalaWinners(state)).not.toContain('team-4');
    expect(selectGalaWinners(state)).toEqual(['team-1']);
  });

  it('calls it a tie between everyone when everyone ends on nothing', () => {
    const state = eight([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(selectGalaWinners(state)).toHaveLength(8);
  });

  it('counts negative scores like any other: least bad still wins', () => {
    const state = eight([-100, -200, -300, -400, -500, -600, -700, -800]);
    expect(selectGalaWinners(state)).toEqual(['team-1']);
  });

  it('has nobody to crown at an empty table', () => {
    expect(selectGalaWinners({ ...createInitialState(8), teams: [] })).toEqual([]);
  });
});

describe('the pedestal', () => {
  it('stands all the winners up while there is room', () => {
    expect(galaPedestal(['team-1'])).toEqual({ shown: ['team-1'], more: 0 });
    expect(galaPedestal(['team-1', 'team-2', 'team-3'])).toEqual({
      shown: ['team-1', 'team-2', 'team-3'],
      more: 0,
    });
  });

  it('shows the first three and counts the rest when everybody ties', () => {
    const all = ['team-1', 'team-2', 'team-3', 'team-4', 'team-5', 'team-6', 'team-7', 'team-8'];
    expect(galaPedestal(all)).toEqual({ shown: ['team-1', 'team-2', 'team-3'], more: 5 });
  });

  it('has nothing to stand up when nobody won', () => {
    expect(galaPedestal([])).toEqual({ shown: [], more: 0 });
  });
});
