import { describe, expect, it } from 'vitest';
import {
  applyAwards,
  createInitialState,
  formatScore,
  parseAmount,
  reducer,
  TEAM_COUNT,
} from '../src/engine';

describe('parseAmount', () => {
  it('reads plain, signed and blank values', () => {
    expect(parseAmount('400')).toBe(400);
    expect(parseAmount('+400')).toBe(400);
    expect(parseAmount('-400')).toBe(-400);
    expect(parseAmount('  -50 ')).toBe(-50);
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('   ')).toBe(0);
  });

  it('refuses anything it cannot read, so a typo never scores', () => {
    expect(parseAmount('four hundred')).toBeNull();
    expect(parseAmount('40.5')).toBeNull();
    expect(parseAmount('++4')).toBeNull();
    expect(parseAmount('4-')).toBeNull();
  });
});

describe('formatScore', () => {
  it('groups thousands, so a big score reads at a glance from the back row', () => {
    expect(formatScore(1000)).toBe('1,000');
    expect(formatScore(12300)).toBe('12,300');
    expect(formatScore(0)).toBe('0');
    expect(formatScore(800)).toBe('800');
  });

  it('uses a real minus sign, not a hyphen', () => {
    expect(formatScore(-800)).toBe('\u2212800');
    expect(formatScore(-1200)).toBe('\u22121,200');
  });
});

describe('applyAwards', () => {
  const teams = [
    { id: 't1', name: 'One', score: 0 },
    { id: 't2', name: 'Two', score: 500 },
  ];

  it('awards points', () => {
    expect(applyAwards(teams, [{ teamId: 't1', amount: 300 }])[0].score).toBe(300);
  });

  it('deducts points', () => {
    expect(applyAwards(teams, [{ teamId: 't2', amount: -200 }])[1].score).toBe(300);
  });

  it('lets a score go negative', () => {
    const next = applyAwards(teams, [{ teamId: 't1', amount: -400 }]);
    expect(next[0].score).toBe(-400);
  });

  it('keeps going negative across several deductions', () => {
    let next = applyAwards(teams, [{ teamId: 't1', amount: -400 }]);
    next = applyAwards(next, [{ teamId: 't1', amount: -600 }]);
    expect(next[0].score).toBe(-1000);
  });

  it('sums several awards for the same team', () => {
    const next = applyAwards(teams, [
      { teamId: 't1', amount: 300 },
      { teamId: 't1', amount: -100 },
    ]);
    expect(next[0].score).toBe(200);
  });

  it('never mutates the teams it was given', () => {
    const before = JSON.parse(JSON.stringify(teams));
    applyAwards(teams, [{ teamId: 't1', amount: 999 }]);
    expect(teams).toEqual(before);
  });

  it('leaves teams untouched when there is nothing to award', () => {
    expect(applyAwards(teams, [])).toEqual(teams);
  });
});

describe('AWARD_POINTS', () => {
  it('applies awards and closes the scoring sheet', () => {
    let state = createInitialState();
    expect(state.teams).toHaveLength(TEAM_COUNT);
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    state = reducer(state, { type: 'OPEN_SCORING' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [{ teamId: 'team-1', amount: -300 }] });

    expect(state.teams[0].score).toBe(-300);
    expect(state.open?.scoringOpen).toBe(false);
    expect(state.open?.awarded).toBe(true);
  });

  it('does not mark the question awarded when nothing was entered', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    state = reducer(state, { type: 'OPEN_SCORING' });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [] });
    expect(state.open?.awarded).toBe(false);
  });
});
