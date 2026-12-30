import { describe, expect, it } from 'vitest';
import {
  CURIO_LAST_DANCE,
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  CURIO_SOUL_CHAIN,
  cellKey,
  completedCount,
  createInitialState,
  curiosLocked,
  DANCE_QUESTIONS,
  danceComplete,
  danceCurrentQuestionId,
  danceEnded,
  danceKey,
  danceStepScored,
  danceTotal,
  deserializeSave,
  gamePhase,
  reducer,
  serializeSave,
  settleAwards,
  toPersisted,
} from '../src/engine';
import type { GameState, QuestionData } from '../src/engine';

const scoreOf = (s: GameState, id: string) => s.teams.find((t) => t.id === id)!.score;

function withScores(scores: Record<string, number>): GameState {
  const base = createInitialState();
  return {
    ...base,
    teams: base.teams.map((t) => ({ ...t, score: scores[t.id] ?? 0 })),
  };
}

function give(state: GameState, curioId: string, teamId: string): GameState {
  return { ...state, holdings: { ...state.holdings, [curioId]: { teamId, price: 0, used: false } } };
}

const DANCES: QuestionData[] = [
  { id: 'dance-1', value: 500, type: 'text', imageLayout: 'box', imageRole: 'clue', imageFit: 'frame', prompt: 'One?', answer: { text: 'A' } },
  { id: 'dance-2', value: 500, type: 'text', imageLayout: 'box', imageRole: 'clue', imageFit: 'frame', prompt: 'Two?', answer: { text: 'B' } },
  { id: 'dance-3', value: 500, type: 'text', imageLayout: 'box', imageRole: 'clue', imageFit: 'frame', prompt: 'Three?', answer: { text: 'C' } },
  { id: 'dance-4', value: 500, type: 'text', imageLayout: 'box', imageRole: 'clue', imageFit: 'frame', prompt: 'Four?', answer: { text: 'D' } },
];
const DANCE_IDS = DANCES.map((q) => q.id);

/** Put the game in the dessert phase by opening Final Jeopardy. */
function intoDessert(state: GameState): GameState {
  return reducer(state, { type: 'OPEN_FINAL' });
}

describe('the Soul Chain', () => {
  it('levels both teams on the average', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 2000 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    expect(scoreOf(state, 'team-1')).toBe(1500);
    expect(scoreOf(state, 'team-2')).toBe(1500);
  });

  it('rounds an odd total so both land on a whole point', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 1555 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    // (1000 + 1555) / 2 = 1277.5, rounded to 1278 for both.
    expect(scoreOf(state, 'team-1')).toBe(1278);
    expect(scoreOf(state, 'team-2')).toBe(1278);
  });

  it('works when one team is in the red', () => {
    let state = give(withScores({ 'team-1': 800, 'team-2': -400 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    expect(scoreOf(state, 'team-1')).toBe(200);
    expect(scoreOf(state, 'team-2')).toBe(200);
  });

  it('cannot be aimed at its own holder, and needs a target', () => {
    const state = give(withScores({ 'team-1': 1000 }), CURIO_SOUL_CHAIN, 'team-1');
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN })).toBe(state);
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-1' })).toBe(state);
  });

  it('cannot be undone: one use and it is spent', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 2000 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    expect(scoreOf(state, 'team-1')).toBe(1500);

    expect(reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_SOUL_CHAIN })).toBe(state);
    expect(state.holdings[CURIO_SOUL_CHAIN].used).toBe(true);
  });

  it('cannot be used a second time either', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 2000, 'team-3': 3000 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    const again = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-3' });
    expect(again).toBe(state);
    expect(scoreOf(state, 'team-3')).toBe(3000);
  });

  it('records what it moved, for the save file to carry', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 2000 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    expect(state.holdings[CURIO_SOUL_CHAIN].awards).toEqual([
      { teamId: 'team-1', amount: 500 },
      { teamId: 'team-2', amount: -500 },
    ]);
  });

  it('does nothing when both teams are already level', () => {
    let state = give(withScores({ 'team-1': 900, 'team-2': 900 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    expect(state.holdings[CURIO_SOUL_CHAIN].awards).toEqual([]);
    expect(scoreOf(state, 'team-1')).toBe(900);
  });
});

describe('the Last Dance: four questions, one misstep', () => {
  function startDance(): GameState {
    const state = give(withScores({ 'team-1': 1000, 'team-2': 1000 }), CURIO_LAST_DANCE, 'team-1');
    return reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-2',
      danceQuestionIds: DANCE_IDS,
    });
  }

  /** Score the step that is up, then step on if the waltz carries on. */
  function step(state: GameState, verdict: 'right' | 'wrong'): GameState {
    const scored = reducer(state, { type: 'AWARD_DANCE_STEP', verdict });
    return reducer(scored, { type: 'NEXT_DANCE_STEP' });
  }

  it('takes the floor on the first of four', () => {
    const state = startDance();
    expect(state.open).toMatchObject({ kind: 'dance', questionId: 'dance-1', partnerTeamId: 'team-2' });
    expect(state.dance).toEqual({ partnerTeamId: 'team-2', questionIds: DANCE_IDS, step: 0, results: [] });
    expect(danceCurrentQuestionId(state.dance)).toBe('dance-1');
    expect(DANCE_QUESTIONS).toBe(4);
  });

  it('refuses a dance that is not the promised four questions', () => {
    const held = give(withScores({ 'team-1': 1000 }), CURIO_LAST_DANCE, 'team-1');
    for (const ids of [[], ['dance-1'], ['dance-1', 'dance-2', 'dance-3'], ['dance-1', 'dance-1', 'dance-2', 'dance-3']]) {
      expect(
        reducer(held, {
          type: 'USE_CURIO',
          curioId: CURIO_LAST_DANCE,
          targetTeamId: 'team-2',
          danceQuestionIds: ids,
        }),
      ).toBe(held);
    }
  });

  it('pays both teams 500 a step, and 2,000 each for all four', () => {
    let state = startDance();
    for (let i = 0; i < 4; i += 1) {
      expect(danceCurrentQuestionId(state.dance)).toBe(DANCE_IDS[i]);
      state = step(state, 'right');
      expect(scoreOf(state, 'team-1')).toBe(1000 + 500 * (i + 1));
      expect(scoreOf(state, 'team-2')).toBe(1000 + 500 * (i + 1));
    }
    expect(scoreOf(state, 'team-1')).toBe(3000);
    expect(scoreOf(state, 'team-2')).toBe(3000);
    expect(state.dance?.results).toEqual(['right', 'right', 'right', 'right']);
    expect(danceComplete(state.dance)).toBe(true);
    expect(danceEnded(state.dance)).toBe(false);
    expect(danceTotal(state.dance)).toBe(2000);
    expect(danceCurrentQuestionId(state.dance)).toBeNull();
  });

  it('a wrong answer costs 500 and ends the waltz where it stands', () => {
    let state = startDance();
    state = step(state, 'right');
    state = step(state, 'right');
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'wrong' });

    expect(scoreOf(state, 'team-1')).toBe(1500);
    expect(scoreOf(state, 'team-2')).toBe(1500);
    expect(danceEnded(state.dance)).toBe(true);
    expect(danceComplete(state.dance)).toBe(false);
    expect(danceTotal(state.dance)).toBe(500);
    expect(state.dance?.results).toEqual(['right', 'right', 'wrong']);

    // The music has stopped: there is no stepping on, and no scoring on.
    expect(reducer(state, { type: 'NEXT_DANCE_STEP' })).toBe(state);
    const after = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
    expect(after.dance?.results).toEqual(['right', 'right', 'right']);
    expect(scoreOf(after, 'team-1')).toBe(2500);
  });

  it('will not step on until the step in front of it is scored', () => {
    const state = startDance();
    expect(danceStepScored(state.dance)).toBe(false);
    expect(reducer(state, { type: 'NEXT_DANCE_STEP' })).toBe(state);

    const scored = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
    expect(danceStepScored(scored.dance)).toBe(true);
    expect(scored.dance?.step).toBe(0);
    expect(reducer(scored, { type: 'NEXT_DANCE_STEP' }).dance?.step).toBe(1);
  });

  it('re-scoring the step that is up replaces it instead of paying twice', () => {
    let state = startDance();
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
    expect(scoreOf(state, 'team-1')).toBe(1500);
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'wrong' });
    expect(scoreOf(state, 'team-1')).toBe(500);
    expect(scoreOf(state, 'team-2')).toBe(500);
    expect(state.dance?.results).toEqual(['wrong']);
    expect(state.results[danceKey('dance-1')]?.awards).toHaveLength(2);
  });

  it('keeps every step under its own key, so each is exact', () => {
    let state = startDance();
    state = step(state, 'right');
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'wrong' });
    expect(state.results[danceKey('dance-1')]?.awards).toEqual([
      { teamId: 'team-1', amount: 500 },
      { teamId: 'team-2', amount: 500 },
    ]);
    expect(state.results[danceKey('dance-2')]?.awards).toEqual([
      { teamId: 'team-1', amount: -500 },
      { teamId: 'team-2', amount: -500 },
    ]);
  });

  it('is untouched by the Life Orb, the Chalice and Saturn', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 1000 }), CURIO_LAST_DANCE, 'team-1');
    state = give(state, CURIO_LIFE_ORB, 'team-1');
    state = give(state, CURIO_POISONED_CHALICE, 'team-3');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-2',
      danceQuestionIds: DANCE_IDS,
    });
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });

    // A plain 500 each: no 1.5x, no recoil, no halving.
    expect(scoreOf(state, 'team-1')).toBe(1500);
    expect(scoreOf(state, 'team-2')).toBe(1500);
    // And the chalice is still waiting for a real question.
    expect(state.chalice?.firedOn).toBeNull();
  });

  it('counts as no tile at all, however many steps it runs', () => {
    let state = startDance();
    state = step(state, 'right');
    state = step(state, 'right');
    expect(completedCount(state)).toBe(0);
    // Even if a dance key somehow reached `used`, it is filtered out.
    state = { ...state, used: { ...state.used, [danceKey('dance-1')]: true } };
    expect(completedCount(state)).toBe(0);
    expect(gamePhase(state)).toBe('appetizers');
  });

  it('needs a clear floor: no dance while a tile is open', () => {
    let state = give(withScores({ 'team-1': 1000 }), CURIO_LAST_DANCE, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'pokemon', questionId: 'pkmn-1' });
    const after = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-2',
      danceQuestionIds: DANCE_IDS,
    });
    expect(after).toBe(state);
  });

  it('UNUSE cancels a dance before the first step is scored, and refuses one after', () => {
    let state = startDance();
    const cancelled = reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_LAST_DANCE });
    expect(cancelled.dance).toBeNull();
    expect(cancelled.open).toBeNull();
    expect(cancelled.holdings[CURIO_LAST_DANCE].used).toBe(false);

    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
    expect(reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_LAST_DANCE })).toBe(state);
  });

  it('is spent: the music box is used up by the first step', () => {
    const state = startDance();
    expect(state.holdings[CURIO_LAST_DANCE].used).toBe(true);
  });

  it('leaves Dessert alone', () => {
    let state = startDance();
    state = step(state, 'right');
    // The first step has paid both partners: 1500 each.
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 100, 'team-2': 200 } });
    state = reducer(state, { type: 'CLOSE_OFFER' });
    const counts = Object.fromEntries(state.teams.map((t, i) => [t.id, i === 0 ? 9 : 1]));
    state = reducer(state, { type: 'SET_COUNTS', counts });
    state = reducer(state, { type: 'APPLY_DESSERT' });
    // Team 1 wins but only risked 100, so it takes 100 from team 2 and nothing
    // from the teams that bet nothing. The dance did not change that.
    expect(scoreOf(state, 'team-1')).toBe(1600);
    expect(scoreOf(state, 'team-2')).toBe(1400);
  });
});

describe('dessert locks every curio', () => {
  it('reports the lock from the phase', () => {
    const state = withScores({ 'team-1': 1000 });
    expect(curiosLocked(state)).toBe(false);
    expect(curiosLocked(intoDessert(state))).toBe(true);
  });

  it('refuses the Soul Chain', () => {
    const state = intoDessert(give(withScores({ 'team-1': 1000, 'team-2': 2000 }), CURIO_SOUL_CHAIN, 'team-1'));
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' })).toBe(state);
  });

  it('refuses the Last Dance', () => {
    let state = give(withScores({ 'team-1': 1000 }), CURIO_LAST_DANCE, 'team-1');
    state = intoDessert(state);
    const after = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-2',
      danceQuestionIds: DANCE_IDS,
    });
    expect(after).toBe(state);
  });

  it('refuses the Chalice and Saturn', () => {
    let state = give(withScores({ 'team-1': 1000 }), CURIO_POISONED_CHALICE, 'team-1');
    state = give(state, CURIO_SATURN, 'team-2');
    state = intoDessert(state);
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-3' })).toBe(state);
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN })).toBe(state);
  });

  it('disables Undo use as well', () => {
    let state = give(withScores({ 'team-1': 1000 }), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    expect(reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_POISONED_CHALICE }).chalice).toBeNull();

    const locked = intoDessert(state);
    expect(reducer(locked, { type: 'UNUSE_CURIO', curioId: CURIO_POISONED_CHALICE })).toBe(locked);
  });

  it('stops the Life Orb applying', () => {
    const key = cellKey('pokemon', 'pkmn-1');
    const state = intoDessert(give(withScores({ 'team-1': 1000 }), CURIO_LIFE_ORB, 'team-1'));
    const { awards, effects } = settleAwards(state, key, [{ teamId: 'team-1', amount: 400 }], {
      'team-1': { kind: 'right' },
    });
    expect(awards).toEqual([{ teamId: 'team-1', amount: 400 }]);
    expect(effects['team-1']).toBeUndefined();
  });
});

describe('the new state survives saving', () => {
  it('round-trips the dance mid-waltz, and the chain deltas', () => {
    let state = give(withScores({ 'team-1': 1000, 'team-2': 2000 }), CURIO_SOUL_CHAIN, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-2' });
    state = give(state, CURIO_LAST_DANCE, 'team-3');
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-4',
      danceQuestionIds: DANCE_IDS,
    });
    state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
    state = reducer(state, { type: 'NEXT_DANCE_STEP' });

    const file = deserializeSave(serializeSave(state));
    expect(file.ok).toBe(true);
    if (file.ok) {
      expect(file.state.dance).toEqual({
        partnerTeamId: 'team-4',
        questionIds: DANCE_IDS,
        step: 1,
        results: ['right'],
      });
      expect(file.state.holdings[CURIO_SOUL_CHAIN].awards).toEqual([
        { teamId: 'team-1', amount: 500 },
        { teamId: 'team-2', amount: -500 },
      ]);
    }
  });

  it('reads a save written before any of this as empty', () => {
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    delete old.dance;
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.dance).toBeNull();
  });

  it('drops a dance written in the old one-question shape', () => {
    // Before the rule change a dance was { partnerTeamId, questionId, verdict }.
    // It cannot be stepped through, and a half-understood dance on screen would
    // be worse than none: the curio is simply not in play when such a save loads.
    const old = { ...toPersisted(createInitialState()) } as unknown as Record<string, unknown>;
    old.dance = { partnerTeamId: 'team-2', questionId: 'dance-1', verdict: 'right' };
    const result = deserializeSave(JSON.stringify(old));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.dance).toBeNull();
  });
});
