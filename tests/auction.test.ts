import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  curioHeldBy,
  deserializeSave,
  holdingOf,
  isSold,
  loadState,
  reducer,
  saleProblem,
  saveState,
  serializeSave,
  toPersisted,
  unsoldCount,
} from '../src/engine';
import type { CurioData, GameState } from '../src/engine';

const MASK: CurioData = {
  id: 'jesters-mask',
  name: "Jester's Mask",
  effect: 'Swap places in the buzz order with any team, buzzed or not. Single use.',
  startingBid: 400,
};
const CHAIN: CurioData = {
  id: 'soul-chain',
  name: 'Soul Chain',
  effect: 'Pick any team; both scores become the average of the two.',
  startingBid: 200,
};

const scoreOf = (s: GameState, id: string) => s.teams.find((t) => t.id === id)!.score;

/** A game where the named teams have points to bid with. */
function withScores(scores: Record<string, number>): GameState {
  const base = createInitialState();
  return {
    ...base,
    teams: base.teams.map((t) => (scores[t.id] === undefined ? t : { ...t, score: scores[t.id] })),
  };
}

describe('saleProblem — the one gate on a sale', () => {
  it('allows a sale at the starting bid, paid for in full', () => {
    const state = withScores({ 'team-1': 400 });
    expect(saleProblem(state, MASK, 'team-1', 400)).toBeNull();
  });

  it('refuses a price below the starting bid', () => {
    const state = withScores({ 'team-1': 1000 });
    expect(saleProblem(state, MASK, 'team-1', 350)).toBe('350 is below the starting bid of 400');
  });

  it('refuses a price the team cannot afford', () => {
    const state = withScores({ 'team-1': 500 });
    expect(saleProblem(state, MASK, 'team-1', 600)).toBe('Team 1 only has 500 points');
  });

  it('refuses a team on zero', () => {
    const state = withScores({ 'team-1': 0 });
    expect(saleProblem(state, MASK, 'team-1', 400)).toBe('Team 1 has no points to spend');
  });

  it('refuses a team in the red', () => {
    const state = withScores({ 'team-1': -200 });
    expect(saleProblem(state, MASK, 'team-1', 400)).toBe('Team 1 has no points to spend');
  });

  it('refuses a team that already holds a curio — one each', () => {
    let state = withScores({ 'team-1': 2000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    expect(saleProblem(state, CHAIN, 'team-1', 200)).toBe('Team 1 already holds a curio — one each');
  });

  it('refuses a curio that has already gone', () => {
    let state = withScores({ 'team-1': 2000, 'team-2': 2000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    expect(saleProblem(state, MASK, 'team-2', 500)).toBe(
      "the Jester's Mask has already gone to Team 1 — undo that sale first",
    );
  });

  it('refuses a price that is not a whole number', () => {
    const state = withScores({ 'team-1': 1000 });
    expect(saleProblem(state, MASK, 'team-1', 400.5)).toBe('the price must be a whole number of points');
  });
});

describe('SELL_CURIO', () => {
  it('deducts exactly the price and records the holding', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 650 });
    expect(scoreOf(state, 'team-1')).toBe(350);
    expect(holdingOf(state, MASK.id)).toEqual({
      teamId: 'team-1',
      price: 650,
      used: false,
      name: MASK.name,
    });
    expect(curioHeldBy(state, 'team-1')).toBe('jesters-mask');
  });

  it('spends the points rather than paying them to anyone', () => {
    let state = withScores({ 'team-1': 1000, 'team-2': 1000 });
    const before = state.teams.reduce((sum, t) => sum + t.score, 0);
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    expect(state.teams.reduce((sum, t) => sum + t.score, 0)).toBe(before - 400);
  });

  it('is refused outright by the reducer, not merely by the sheet', () => {
    const state = withScores({ 'team-1': 100 });
    const after = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    expect(after).toBe(state);
    expect(isSold(after, MASK.id)).toBe(false);
  });

  it('refuses a second curio for the same team', () => {
    let state = withScores({ 'team-1': 2000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    const after = reducer(state, { type: 'SELL_CURIO', curio: CHAIN, teamId: 'team-1', price: 200 });
    expect(after).toBe(state);
    expect(scoreOf(state, 'team-1')).toBe(1600);
  });

  it('lets a different team take the next lot', () => {
    let state = withScores({ 'team-1': 2000, 'team-2': 500 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    state = reducer(state, { type: 'SELL_CURIO', curio: CHAIN, teamId: 'team-2', price: 250 });
    expect(scoreOf(state, 'team-2')).toBe(250);
    expect(curioHeldBy(state, 'team-2')).toBe('soul-chain');
  });
});

describe('UNSELL_CURIO', () => {
  it('refunds exactly what was paid and frees the lot', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 650 });
    state = reducer(state, { type: 'UNSELL_CURIO', curioId: MASK.id });
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(isSold(state, MASK.id)).toBe(false);
    expect(curioHeldBy(state, 'team-1')).toBeNull();
  });

  it('refunds the price paid, not the team score at the time', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    // The team then loses a question.
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: -500 });
    expect(scoreOf(state, 'team-1')).toBe(100);
    state = reducer(state, { type: 'UNSELL_CURIO', curioId: MASK.id });
    expect(scoreOf(state, 'team-1')).toBe(500);
  });

  it('undoes a used curio too — the only reason to undo is a mis-record', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    state = reducer(state, { type: 'USE_CURIO', curioId: MASK.id });
    state = reducer(state, { type: 'UNSELL_CURIO', curioId: MASK.id });
    expect(scoreOf(state, 'team-1')).toBe(1000);
    expect(state.holdings).toEqual({});
  });

  it('does nothing for a lot nobody bought', () => {
    const state = withScores({ 'team-1': 1000 });
    expect(reducer(state, { type: 'UNSELL_CURIO', curioId: MASK.id })).toBe(state);
  });
});

describe('USE_CURIO', () => {
  it('marks the curio used without touching any score', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    const before = scoreOf(state, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: MASK.id });
    expect(holdingOf(state, MASK.id)?.used).toBe(true);
    expect(scoreOf(state, 'team-1')).toBe(before);
  });

  it('is a no-op once used, and for a curio nobody holds', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    state = reducer(state, { type: 'USE_CURIO', curioId: MASK.id });
    expect(reducer(state, { type: 'USE_CURIO', curioId: MASK.id })).toBe(state);
    expect(reducer(state, { type: 'USE_CURIO', curioId: 'life-orb' })).toBe(state);
  });
});

describe('moving between lots', () => {
  it('starts on the first lot and steps forward and back', () => {
    let state = createInitialState();
    expect(state.auctionIndex).toBe(0);
    state = reducer(state, { type: 'NEXT_CURIO' });
    state = reducer(state, { type: 'NEXT_CURIO' });
    expect(state.auctionIndex).toBe(2);
    state = reducer(state, { type: 'PREV_CURIO' });
    expect(state.auctionIndex).toBe(1);
  });

  it('never steps back past the first lot', () => {
    const state = reducer(createInitialState(), { type: 'PREV_CURIO' });
    expect(state.auctionIndex).toBe(0);
  });

  it('NO_SALE records nothing and moves on', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'NO_SALE' });
    expect(state.auctionIndex).toBe(1);
    expect(state.holdings).toEqual({});
    expect(scoreOf(state, 'team-1')).toBe(1000);
  });

  it('counts what is still unsold', () => {
    let state = withScores({ 'team-1': 1000 });
    expect(unsoldCount([MASK, CHAIN], state)).toBe(2);
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    expect(unsoldCount([MASK, CHAIN], state)).toBe(1);
  });

  it('is all cleared by a reset', () => {
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 400 });
    state = reducer(state, { type: 'NEXT_CURIO' });
    state = reducer(state, { type: 'RESET_GAME', toGate: false });
    expect(state.holdings).toEqual({});
    expect(state.auctionIndex).toBe(0);
  });
});

describe('the auction survives saving', () => {
  it('round-trips holdings and the lot position', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    let state = withScores({ 'team-1': 1000 });
    state = reducer(state, { type: 'SELL_CURIO', curio: MASK, teamId: 'team-1', price: 650 });
    state = reducer(state, { type: 'USE_CURIO', curioId: MASK.id });
    state = reducer(state, { type: 'NEXT_CURIO' });

    saveState(storage, state);
    const back = loadState(storage);
    expect(back.holdings).toEqual({
      'jesters-mask': { teamId: 'team-1', price: 650, used: true, name: MASK.name },
    });
    expect(back.auctionIndex).toBe(1);

    const file = deserializeSave(serializeSave(state));
    expect(file.ok).toBe(true);
    if (file.ok) {
      expect(curioHeldBy(file.state, 'team-1')).toBe('jesters-mask');
      expect(file.state.auctionIndex).toBe(1);
    }
  });

  it('reads a save written before the auction existed as nothing sold', () => {
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    delete old.holdings;
    delete old.auctionIndex;
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.holdings).toEqual({});
      expect(result.state.auctionIndex).toBe(0);
    }
  });
});
