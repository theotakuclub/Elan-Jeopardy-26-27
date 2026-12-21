import { describe, expect, it } from 'vitest';
import {
  completedCount,
  createInitialState,
  deserializeSave,
  reducer,
  saveFileName,
  serializeSave,
} from '../src/engine';

function played() {
  let state = createInitialState();
  state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name: 'Quizzly Bears' });
  state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-1' });
  state = reducer(state, {
    type: 'AWARD_POINTS',
    awards: [{ teamId: 'team-1', amount: 200 }],
    verdicts: { 'team-1': { kind: 'right' } },
  });
  state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
  state = reducer(state, { type: 'SET_WAGERS', wagers: { 'team-1': 500 } });
  return state;
}

describe('saving to a file', () => {
  it('round-trips everything that matters', () => {
    const state = played();
    const restored = deserializeSave(serializeSave(state));

    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.teams).toEqual(state.teams);
    expect(restored.state.used).toEqual(state.used);
    expect(restored.state.wagers).toEqual(state.wagers);
    expect(restored.state.results).toEqual(state.results);
  });

  it('never restores an open overlay', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    const restored = deserializeSave(serializeSave(state));
    expect(restored.ok && restored.state.open).toBeNull();
  });

  it('writes readable JSON, stamped with when it was saved', () => {
    const text = serializeSave(createInitialState(), new Date('2026-12-19T14:30:00Z'));
    expect(text).toContain('\n  "teams"');
    expect(JSON.parse(text).savedAt).toBe('2026-12-19T14:30:00.000Z');
  });

  it('names the file so saves sort by when they were made', () => {
    expect(saveFileName(new Date('2026-12-19T14:30:00Z'))).toBe('jeopardy-save-2026-12-19-14-30.json');
  });

  it('refuses a file that is not JSON, and says why', () => {
    const result = deserializeSave('not a save');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problem).toContain('not valid JSON');
  });

  it('refuses JSON that is not a save', () => {
    const result = deserializeSave('{"hello":"world"}');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problem).toContain('not a Jeopardy save');
  });

  it('names the version when a save is from a different one', () => {
    const result = deserializeSave(JSON.stringify({ version: 99, teams: [], used: {} }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problem).toContain('version 99');
  });

  it('LOAD_SAVE puts the restored game on screen with nothing open', () => {
    const restored = deserializeSave(serializeSave(played()));
    if (!restored.ok) throw new Error(restored.problem);
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    state = reducer(state, { type: 'LOAD_SAVE', state: restored.state });

    expect(state.teams[0]).toMatchObject({ name: 'Quizzly Bears', score: 200 });
    expect(state.open).toBeNull();
    expect(state.resetConfirmOpen).toBe(false);
  });
});

describe('adjusting a score by hand', () => {
  it('adds to and takes from one team only', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-2', amount: 150 });
    expect(state.teams[1].score).toBe(150);
    expect(state.teams[0].score).toBe(0);

    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-2', amount: -400 });
    expect(state.teams[1].score).toBe(-250);
  });

  it('is not tied to a cell, so re-scoring a question leaves it alone', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'c', questionId: 'q' });
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-1', amount: 400 }],
      verdicts: { 'team-1': { kind: 'right' } },
    });
    state = reducer(state, { type: 'ADJUST_SCORE', teamId: 'team-1', amount: 50 });
    expect(state.teams[0].score).toBe(450);

    // The host reopens the question and gives it to someone else.
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: [{ teamId: 'team-2', amount: 400 }],
      verdicts: { 'team-2': { kind: 'right' } },
    });
    expect(state.teams[0].score).toBe(50);
    expect(state.teams[1].score).toBe(400);
  });
});

describe('how far through the board a save is', () => {
  it('counts the questions played, Final aside', () => {
    let state = createInitialState();
    expect(completedCount(state)).toBe(0);

    state = reducer(state, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-1' });
    state = reducer(state, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-2' });
    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });

    expect(completedCount(state)).toBe(2);
  });

  it('writes the progress into the save file', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-1' });
    const save = JSON.parse(serializeSave(state));
    expect(save.questionsCompleted).toBe(1);
    expect(save.finalPlayed).toBe(false);

    state = reducer(state, { type: 'OPEN_FINAL' });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
    const after = JSON.parse(serializeSave(state));
    expect(after.questionsCompleted).toBe(1);
    expect(after.finalPlayed).toBe(true);
  });

  it('recomputes progress from the used cells rather than trusting the file', () => {
    let state = createInitialState();
    state = reducer(state, { type: 'MARK_USED', categoryId: 'retro', questionId: 'retro-1' });
    const tampered = JSON.parse(serializeSave(state));
    tampered.questionsCompleted = 999;

    const restored = deserializeSave(JSON.stringify(tampered));
    expect(restored.ok).toBe(true);
    if (restored.ok) expect(completedCount(restored.state)).toBe(1);
  });
});
