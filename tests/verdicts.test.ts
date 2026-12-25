import { describe, expect, it } from 'vitest';
import {
  allottedCount,
  awardsFor,
  createInitialState,
  reducer,
  remainingCount,
  scoringPlan,
  verdictAmount,
} from '../src/engine';
import type { ScoringPlan } from '../src/engine';

const BINARY: ScoringPlan = { kind: 'binary' };
const COUNT7: ScoringPlan = { kind: 'count', parts: 7 };
const PARTS: ScoringPlan = {
  kind: 'parts',
  parts: [
    { label: 'X', points: 300 },
    { label: 'Y', points: 200 },
    { label: 'Z', points: 300 },
  ],
};

describe('scoringPlan', () => {
  it('is binary for an ordinary question', () => {
    expect(scoringPlan({ value: 400, answer: {} })).toEqual({ kind: 'binary' });
  });

  it('counts the pairs of a matching question', () => {
    const q = { value: 1000, answer: { pairs: [['1', 'A'], ['2', 'B'], ['3', 'C']] as const } };
    expect(scoringPlan(q)).toEqual({ kind: 'count', parts: 3 });
  });

  it('uses the named parts when a question carries them', () => {
    const q = { value: 800, answer: { parts: PARTS.kind === 'parts' ? PARTS.parts : [] } };
    expect(scoringPlan(q)).toEqual({ kind: 'parts', parts: PARTS.kind === 'parts' ? PARTS.parts : [] });
  });
});

describe('verdictAmount', () => {
  it('pays the full value for right and takes it for wrong', () => {
    expect(verdictAmount(BINARY, 400, { kind: 'right' })).toBe(400);
    expect(verdictAmount(BINARY, 400, { kind: 'wrong' })).toBe(-400);
  });

  it('takes the full value for wrong even on a split question', () => {
    expect(verdictAmount(COUNT7, 1000, { kind: 'wrong' })).toBe(-1000);
    expect(verdictAmount(PARTS, 800, { kind: 'wrong' })).toBe(-800);
  });

  it('scales a count, and a full house lands exactly on the value', () => {
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 0 })).toBe(0);
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 1 })).toBe(143);
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 4 })).toBe(571);
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 7 })).toBe(1000);
  });

  it('never drifts past the value, however the count is abused', () => {
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 99 })).toBe(1000);
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: -3 })).toBe(0);
    expect(verdictAmount(COUNT7, 1000, { kind: 'count', correct: 2.7 })).toBe(286);
  });

  it('sums only the parts that were ticked', () => {
    expect(verdictAmount(PARTS, 800, { kind: 'parts', labels: [] })).toBe(0);
    expect(verdictAmount(PARTS, 800, { kind: 'parts', labels: ['Y'] })).toBe(200);
    expect(verdictAmount(PARTS, 800, { kind: 'parts', labels: ['X', 'Z'] })).toBe(600);
    expect(verdictAmount(PARTS, 800, { kind: 'parts', labels: ['X', 'Y', 'Z'] })).toBe(800);
  });

  it('ignores a label that is not one of the parts', () => {
    expect(verdictAmount(PARTS, 800, { kind: 'parts', labels: ['X', 'nope'] })).toBe(300);
  });

  it('ignores a verdict that does not match the plan', () => {
    expect(verdictAmount(BINARY, 400, { kind: 'count', correct: 3 })).toBe(0);
    expect(verdictAmount(COUNT7, 400, { kind: 'parts', labels: ['X'] })).toBe(0);
  });
});

describe('awardsFor', () => {
  it('leaves teams with no verdict, and teams worth nothing, alone', () => {
    const awards = awardsFor(BINARY, 400, {
      'team-1': { kind: 'right' },
      'team-2': { kind: 'wrong' },
      'team-3': undefined,
    });
    expect(awards).toEqual([
      { teamId: 'team-1', amount: 400 },
      { teamId: 'team-2', amount: -400 },
    ]);
  });

  it('drops a zero count rather than awarding nothing loudly', () => {
    expect(awardsFor(COUNT7, 1000, { 'team-1': { kind: 'count', correct: 0 } })).toEqual([]);
  });
});

describe('scoring a question twice', () => {
  const open = (state = createInitialState()) =>
    reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });

  it('corrects the result instead of paying it twice', () => {
    let state = open();
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    expect(state.teams[0].score).toBe(400);

    // The host reopens and decides team 2 was the one who had it.
    state = reducer(state, { type: 'OPEN_SCORING' });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': { kind: 'right' } },
    });
    expect(state.teams[0].score).toBe(0);
    expect(state.teams[1].score).toBe(400);
  });

  it('submitting the same result again changes nothing', () => {
    let state = open();
    const award = {
      type: 'AWARD_POINTS' as const,
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' as const } },
    };
    state = reducer(state, award);
    state = reducer(state, award);
    expect(state.teams[0].score).toBe(400);
  });

  it('clearing every verdict takes the points back and forgets the result', () => {
    let state = open();
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    state = reducer(state, { type: 'AWARD_POINTS', awards: [], verdicts: {} });
    expect(state.teams[0].score).toBe(0);
    expect(state.results).toEqual({});
    expect(state.open?.awarded).toBe(false);
  });

  it('keeps each cell\'s result apart', () => {
    let state = open();
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'other' });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 600 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    expect(state.teams[0].score).toBe(1000);
  });

  it('RESET_GAME forgets every result', () => {
    let state = open();
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    state = reducer(state, { type: 'RESET_GAME', toGate: false });
    expect(state.results).toEqual({});
    expect(state.teams.every((t) => t.score === 0)).toBe(true);
  });
});

describe('the matches are one shared pool', () => {
  it('counts what every team has been given', () => {
    expect(
      allottedCount({
        'team-1': { kind: 'count', correct: 2 },
        'team-2': { kind: 'count', correct: 3 },
        'team-3': { kind: 'wrong' },
        'team-4': undefined,
      }),
    ).toBe(5);
  });

  it("reports what is left of the question's matches", () => {
    expect(remainingCount(COUNT7, {})).toBe(7);
    expect(remainingCount(COUNT7, { a: { kind: 'count', correct: 2 }, b: { kind: 'count', correct: 2 } })).toBe(3);
    expect(remainingCount(COUNT7, { a: { kind: 'count', correct: 7 } })).toBe(0);
  });

  it('never goes below zero, however the counts got there', () => {
    expect(remainingCount(COUNT7, { a: { kind: 'count', correct: 5 }, b: { kind: 'count', correct: 9 } })).toBe(0);
  });

  it('has nothing to share on a question that is not scored by matches', () => {
    expect(remainingCount(BINARY, {})).toBe(0);
    expect(remainingCount(PARTS, {})).toBe(0);
  });
});
