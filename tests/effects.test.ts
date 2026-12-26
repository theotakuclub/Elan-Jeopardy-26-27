import { describe, expect, it } from 'vitest';
import {
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  cellKey,
  chaliceArmed,
  createInitialState,
  deserializeSave,
  reducer,
  serializeSave,
  settleAwards,
} from '../src/engine';
import type { CurioData, GameState, Verdict } from '../src/engine';

const CAT = 'pokemon';
const Q = 'pkmn-1';
const KEY = cellKey(CAT, Q);

const curio = (id: string): CurioData => ({ id, name: id, effect: 'x', startingBid: 0 });

const scoreOf = (s: GameState, id: string) => s.teams.find((t) => t.id === id)!.score;
const amountFor = (awards: readonly { teamId: string; amount: number }[], id: string) =>
  awards.find((a) => a.teamId === id)?.amount ?? 0;

/** A game where every team has points, so curios can be bought. */
function rich(): GameState {
  const base = createInitialState();
  return { ...base, teams: base.teams.map((t) => ({ ...t, score: 5000 })) };
}

/** Give a team a curio outright, skipping the auction. */
function give(state: GameState, curioId: string, teamId: string): GameState {
  return { ...state, holdings: { ...state.holdings, [curioId]: { teamId, price: 0, used: false } } };
}

/** Open the question at the clue, with the named teams signed. */
function atClue(state: GameState, signers: string[] = []): GameState {
  let next = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
  for (const id of signers) next = reducer(next, { type: 'TOGGLE_SIGNATURE', teamId: id });
  return reducer(next, { type: 'SHOW_CLUE' });
}

const RIGHT: Verdict = { kind: 'right' };
const WRONG: Verdict = { kind: 'wrong' };

describe('each effect on its own', () => {
  it('pays the plain award when no curio is in play', () => {
    const state = atClue(rich());
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-1', amount: 200 }], { 'team-1': RIGHT });
    expect(amountFor(awards, 'team-1')).toBe(200);
    expect(effects['team-1']).toBeUndefined();
  });

  it('doubles a signed team (contract)', () => {
    const state = atClue(rich(), ['team-1']);
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-1', amount: 200 }], { 'team-1': RIGHT });
    expect(amountFor(awards, 'team-1')).toBe(400);
    expect(effects['team-1']).toEqual(['contract']);
  });

  it('Life Orb: a correct answer pays 1.5x, less the 200 it costs to answer', () => {
    const state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'));
    // 400 -> 600 boosted -> 400 after recoil
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-1', amount: 400 }], { 'team-1': RIGHT });
    expect(amountFor(awards, 'team-1')).toBe(400);
    expect(effects['team-1']).toEqual(['life-orb']);
  });

  it('Life Orb: a wrong answer is not boosted, and still costs 200', () => {
    const state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'));
    const { awards } = settleAwards(state, KEY, [{ teamId: 'team-1', amount: -400 }], { 'team-1': WRONG });
    expect(amountFor(awards, 'team-1')).toBe(-600);
  });

  it('Life Orb: costs nothing on a question the holder did not answer', () => {
    const state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'));
    const { awards } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: 200 }], { 'team-2': RIGHT });
    expect(amountFor(awards, 'team-1')).toBe(0);
  });

  it('Life Orb: a team that answered and scored nothing still pays the 200', () => {
    const state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'));
    // Nought of seven matches: a verdict, but no award.
    const { awards } = settleAwards(state, KEY, [], { 'team-1': { kind: 'count', correct: 0 } });
    expect(amountFor(awards, 'team-1')).toBe(-200);
  });

  it('Poisoned Chalice: halves the target’s gain', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    const { awards, effects, chaliceFired } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: 400 }], {
      'team-2': RIGHT,
    });
    expect(amountFor(awards, 'team-2')).toBe(200);
    expect(effects['team-2']).toEqual(['chalice']);
    expect(chaliceFired).toBe(true);
  });

  it('Saturn: the holder takes what the others lost', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    state = reducer(state, { type: 'SHOW_CLUE' });
    const { awards, effects } = settleAwards(
      state,
      KEY,
      [
        { teamId: 'team-2', amount: -200 },
        { teamId: 'team-3', amount: -200 },
        { teamId: 'team-4', amount: 200 },
      ],
      { 'team-2': WRONG, 'team-3': WRONG, 'team-4': RIGHT },
    );
    expect(amountFor(awards, 'team-1')).toBe(400);
    expect(amountFor(awards, 'team-2')).toBe(-200);
    expect(amountFor(awards, 'team-3')).toBe(-200);
    expect(effects['team-1']).toEqual(['saturn']);
    // The teams whose losses filled the pot are marked too, so the sheet can
    // say where each team's points went instead of only where they arrived.
    expect(effects['team-2']).toEqual(['saturn']);
    expect(effects['team-3']).toEqual(['saturn']);
    // A team that did not lose fed nothing, so it is not marked.
    expect(effects['team-4']).toBeUndefined();
  });

  it('Saturn: marks nobody when there is nothing to devour', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    state = reducer(state, { type: 'SHOW_CLUE' });
    const { awards, effects } = settleAwards(
      state,
      KEY,
      [{ teamId: 'team-4', amount: 200 }],
      { 'team-4': RIGHT },
    );
    expect(amountFor(awards, 'team-1')).toBe(0);
    expect(effects['team-1']).toBeUndefined();
    expect(effects['team-4']).toBeUndefined();
  });

  it('Saturn: the holder\'s own loss does not feed itself', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    state = reducer(state, { type: 'SHOW_CLUE' });
    const { awards, effects } = settleAwards(
      state,
      KEY,
      [
        { teamId: 'team-1', amount: -200 },
        { teamId: 'team-2', amount: -200 },
      ],
      { 'team-1': WRONG, 'team-2': WRONG },
    );
    // -200 of its own, +200 devoured from team-2.
    expect(amountFor(awards, 'team-1')).toBe(0);
    expect(effects['team-1']).toEqual(['saturn']);
    expect(effects['team-2']).toEqual(['saturn']);
  });

  it('Saturn: collects doubled losses from contracts too', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-2' });
    state = reducer(state, { type: 'SHOW_CLUE' });
    const { awards } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: -200 }], { 'team-2': WRONG });
    expect(amountFor(awards, 'team-2')).toBe(-400);
    expect(amountFor(awards, 'team-1')).toBe(400);
  });

  it('Saturn: takes nothing on a cell it is not bound to', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    const other = cellKey(CAT, 'pkmn-2');
    const { awards } = settleAwards(state, other, [{ teamId: 'team-2', amount: -200 }], { 'team-2': WRONG });
    expect(amountFor(awards, 'team-1')).toBe(0);
  });
});

describe('effects stacking', () => {
  it('a signed Life Orb holder gets no boost, but still pays the recoil', () => {
    const state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'), ['team-1']);
    // 400 doubled to 800, no boost because it signed, then -200.
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-1', amount: 400 }], { 'team-1': RIGHT });
    expect(amountFor(awards, 'team-1')).toBe(600);
    expect(effects['team-1']).toEqual(['contract', 'life-orb']);
  });

  it('the Chalice halves a doubled contract award', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state, ['team-2']);
    // 200 doubled to 400, halved to 200.
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: 200 }], { 'team-2': RIGHT });
    expect(amountFor(awards, 'team-2')).toBe(200);
    expect(effects['team-2']).toEqual(['contract', 'chalice']);
  });

  it('the Chalice halves the boosted Orb figure, and the recoil comes after', () => {
    let state = rich();
    state = give(state, CURIO_LIFE_ORB, 'team-2');
    state = give(state, CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    // 400 -> 600 boosted -> 300 halved -> 100 after recoil.
    const { awards, effects } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: 400 }], { 'team-2': RIGHT });
    expect(amountFor(awards, 'team-2')).toBe(100);
    expect(effects['team-2']).toEqual(['life-orb', 'chalice']);
  });

  it('rounds an odd halving to whole points', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    const { awards } = settleAwards(state, KEY, [{ teamId: 'team-2', amount: 429 }], { 'team-2': RIGHT });
    expect(amountFor(awards, 'team-2')).toBe(215);
  });
});

describe('the Chalice waits for a gain', () => {
  it('stays armed through a wrong answer', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: -200 }],
      verdicts: { 'team-2': WRONG },
    });
    expect(scoreOf(state, 'team-2')).toBe(4800);
    expect(chaliceArmed(state)).toBe(true);
  });

  it('fires on the target’s next gain, and only once', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': RIGHT },
    });
    expect(scoreOf(state, 'team-2')).toBe(5200);
    expect(chaliceArmed(state)).toBe(false);
    expect(state.chalice?.firedOn).toBe(KEY);

    // A later question pays in full.
    state = reducer(state, { type: 'CLOSE_VIEW' });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    state = reducer(state, { type: 'SHOW_CLUE' });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': RIGHT },
    });
    expect(scoreOf(state, 'team-2')).toBe(5600);
  });

  it('ignores a gain by anyone but the target', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-3', amount: 400 }],
      verdicts: { 'team-3': RIGHT },
    });
    expect(scoreOf(state, 'team-3')).toBe(5400);
    expect(chaliceArmed(state)).toBe(true);
  });

  it('re-arms when the cell it fired on is re-scored and the target no longer gains', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': RIGHT },
    });
    expect(chaliceArmed(state)).toBe(false);

    // The host corrects it: team 2 was wrong after all.
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: -400 }],
      verdicts: { 'team-2': WRONG },
    });
    expect(scoreOf(state, 'team-2')).toBe(4600);
    expect(chaliceArmed(state)).toBe(true);
  });

  it('stays fired, at the corrected amount, when the cell is re-scored and the target still gains', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': RIGHT },
    });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 200 }],
      verdicts: { 'team-2': RIGHT },
    });
    expect(scoreOf(state, 'team-2')).toBe(5100);
    expect(chaliceArmed(state)).toBe(false);
  });
});

describe('re-scoring with effects in play', () => {
  it('undoes everything and recomputes from scratch', () => {
    let state = give(rich(), CURIO_LIFE_ORB, 'team-1');
    state = atClue(state, ['team-1']);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': RIGHT },
    });
    expect(scoreOf(state, 'team-1')).toBe(5600); // 800 doubled, -200 recoil

    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: -400 }],
      verdicts: { 'team-1': WRONG },
    });
    expect(scoreOf(state, 'team-1')).toBe(4000); // -800 doubled, -200 recoil
  });

  it('stores what was actually paid, not the base award', () => {
    let state = atClue(give(rich(), CURIO_LIFE_ORB, 'team-1'));
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': RIGHT },
    });
    expect(state.results[KEY].awards).toEqual([{ teamId: 'team-1', amount: 400 }]);
    expect(scoreOf(state, 'team-1')).toBe(5400);
  });

  it('Saturn re-scores exactly, giving back what it took', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    state = reducer(state, { type: 'SHOW_CLUE' });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: -200 }],
      verdicts: { 'team-2': WRONG },
    });
    expect(scoreOf(state, 'team-1')).toBe(5200);

    state = reducer(state, { type: 'AWARD_POINTS', awards: [], verdicts: {} });
    expect(scoreOf(state, 'team-1')).toBe(5000);
    expect(scoreOf(state, 'team-2')).toBe(5000);
  });
});

describe('aiming and un-aiming', () => {
  it('the Life Orb cannot be "used" — it is always on', () => {
    const state = give(rich(), CURIO_LIFE_ORB, 'team-1');
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_LIFE_ORB })).toBe(state);
  });

  it('the Chalice needs a target, and cannot be aimed at its holder', () => {
    const state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE })).toBe(state);
    expect(
      reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-1' }),
    ).toBe(state);
  });

  it('Saturn binds only from the signing stage', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN })).toBe(state);

    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'SHOW_CLUE' });
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN })).toBe(state);
  });

  it('UNUSE cancels a Chalice that has not fired', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    expect(state.chalice).toEqual({ targetTeamId: 'team-2', firedOn: null });

    state = reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_POISONED_CHALICE });
    expect(state.chalice).toBeNull();
    expect(state.holdings[CURIO_POISONED_CHALICE].used).toBe(false);
  });

  it('UNUSE refuses a Chalice that has already fired', () => {
    let state = give(rich(), CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-2' });
    state = atClue(state);
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': RIGHT },
    });
    expect(reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_POISONED_CHALICE })).toBe(state);
  });

  it('UNUSE cancels Saturn before its question is scored, and refuses after', () => {
    let state = give(rich(), CURIO_SATURN, 'team-1');
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    expect(state.saturnCell).toBe(KEY);

    const cancelled = reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_SATURN });
    expect(cancelled.saturnCell).toBeNull();
    expect(cancelled.holdings[CURIO_SATURN].used).toBe(false);

    let scored = reducer(state, { type: 'SHOW_CLUE' });
    scored = reducer(scored, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: -200 }],
      verdicts: { 'team-2': WRONG },
    });
    expect(reducer(scored, { type: 'UNUSE_CURIO', curioId: CURIO_SATURN })).toBe(scored);
  });

  it('un-selling a curio is still possible, and the unused marker follows', () => {
    let state = rich();
    state = reducer(state, {
      type: 'SELL_CURIO',
      curio: curio(CURIO_POISONED_CHALICE),
      teamId: 'team-1',
      price: 300,
    });
    expect(scoreOf(state, 'team-1')).toBe(4700);
    state = reducer(state, { type: 'UNSELL_CURIO', curioId: CURIO_POISONED_CHALICE });
    expect(scoreOf(state, 'team-1')).toBe(5000);
  });
});

describe('a cell settles the way it settled the first time', () => {
  /** Score the open question with one team right, for `value` points. */
  function scoreRight(state: GameState, teamId: string, value: number): GameState {
    const open = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: Q });
    return reducer(open, {
      type: 'AWARD_POINTS',
      awards: [{ teamId, amount: value }],
      verdicts: { [teamId]: RIGHT },
    });
  }

  it('does not hand a tile the Life Orb bought after it was played', () => {
    let state = scoreRight(rich(), 'team-1', 200);
    expect(scoreOf(state, 'team-1')).toBe(5200);

    // The orb arrives at the Midnight Auction, long after that tile.
    state = give(state, CURIO_LIFE_ORB, 'team-1');
    // Fixing a typo on the old tile must not pay it under the new curio.
    state = scoreRight(state, 'team-1', 200);
    expect(scoreOf(state, 'team-1')).toBe(5200);

    // A tile played while the orb is held does get it: 1.5x, less the 200.
    let later = reducer(state, { type: 'OPEN_QUESTION', categoryId: CAT, questionId: 'pkmn-2' });
    later = reducer(later, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': RIGHT },
    });
    expect(scoreOf(later, 'team-1')).toBe(5200 + 400);
  });

  it('does not let the Poisoned Chalice reach back to an earlier tile', () => {
    let state = scoreRight(rich(), 'team-2', 200);
    expect(scoreOf(state, 'team-2')).toBe(5200);

    state = give(state, CURIO_POISONED_CHALICE, 'team-1');
    state = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_POISONED_CHALICE,
      targetTeamId: 'team-2',
    });
    expect(chaliceArmed(state)).toBe(true);

    // Re-scoring the old tile leaves it alone, and leaves the chalice armed
    // for the gain it is actually waiting for.
    state = scoreRight(state, 'team-2', 200);
    expect(scoreOf(state, 'team-2')).toBe(5200);
    expect(chaliceArmed(state)).toBe(true);
  });

  it('remembers the curios it settled under across a save', () => {
    let state = scoreRight(rich(), 'team-1', 200);
    state = give(state, CURIO_LIFE_ORB, 'team-1');
    expect(state.results[KEY].context).toEqual({
      orbTeamId: null,
      chaliceTargetId: null,
      saturnTeamId: null,
    });

    const file = deserializeSave(serializeSave(state));
    expect(file.ok).toBe(true);
    if (!file.ok) return;
    const reloaded = scoreRight(file.state, 'team-1', 200);
    expect(scoreOf(reloaded, 'team-1')).toBe(5200);
  });

  it('settles a tile played before a save under the curios of that moment', () => {
    // A cell recorded before contexts were kept has none, and falls back to
    // the curios in play now — exactly what it did before.
    let state = scoreRight(rich(), 'team-1', 200);
    const { context: _dropped, ...older } = state.results[KEY];
    state = { ...state, results: { [KEY]: older } };
    state = give(state, CURIO_LIFE_ORB, 'team-1');
    const again = scoreRight(state, 'team-1', 200);
    // 1.5x the 200, less the orb's 200 toll, on top of the untouched 5000.
    expect(scoreOf(again, 'team-1')).toBe(5000 + Math.round(200 * 1.5) - 200);
  });
});
