/**
 * The practice round, and the promise it has to keep.
 *
 * How to play is played with the same reducer as the Banquet, on a state of
 * its own. The promise is that the Banquet never notices: not its scores,
 * not its tiles, not its contracts, not its Undo history, not its save. The
 * long test at the bottom is that promise, written down — a whole practice
 * played out between two snapshots of the real game.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONTRACTS_PER_TEAM,
  TutorialSchema,
  awardsFor,
  cellKey,
  contractsLeft,
  createInitialState,
  createPracticeState,
  gamePhase,
  practiceCategories,
  practiceKind,
  practiceKindName,
  reducer,
  saveState,
  scoringPlan,
} from '../src/engine';
import type { GameState, StorageLike, Verdict } from '../src/engine';

const tutorial = TutorialSchema.parse(
  JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'tutorial.json'), 'utf8')),
);

const right: Verdict = { kind: 'right' };
const wrong: Verdict = { kind: 'wrong' };

/** A real game mid-flight: names changed, tiles played, scores on the board. */
function aRealGameInProgress(): GameState {
  let state = createInitialState();
  state = reducer(state, { type: 'OPEN_GATES' });
  state = reducer(state, { type: 'SET_TEAM_NAME', teamId: 'team-1', name: 'The Gluttons' });
  state = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'pee-pee-poo-poo-hard', questionId: 'pp-1' });
  state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
  state = reducer(state, { type: 'SHOW_CLUE' });
  state = reducer(state, { type: 'REVEAL_ANSWER' });
  state = reducer(state, {
    type: 'AWARD_POINTS',
    awards: [{ teamId: 'team-1', amount: 400 }],
    verdicts: { 'team-1': right },
  });
  state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
  return state;
}

describe('a fresh practice game', () => {
  it('takes the teams playing tonight, by name, and sits them all on zero', () => {
    const real = aRealGameInProgress();
    const practice = createPracticeState(real.teams);
    expect(practice.teams.map((t) => t.name)).toEqual(real.teams.map((t) => t.name));
    expect(practice.teams.map((t) => t.score)).toEqual(real.teams.map(() => 0));
  });

  it('gives every team both contracts back', () => {
    const practice = createPracticeState(createInitialState().teams);
    for (const team of practice.teams) {
      expect(contractsLeft(practice, team.id)).toBe(CONTRACTS_PER_TEAM);
    }
  });

  it('opens on the board, not the castle gate: the teams are already named', () => {
    expect(createPracticeState(createInitialState().teams).opened).toBe(true);
  });

  it('is always in the Appetizers, however far the real game has gone', () => {
    const real = aRealGameInProgress();
    const practice = createPracticeState(real.teams);
    expect(gamePhase(practice)).toBe('appetizers');
    expect(practice.holdings).toEqual({});
    expect(practice.auctionClosed).toBe(false);
    expect(practice.dance).toBeNull();
    expect(practice.history).toEqual([]);
  });

  it('is two columns the real components can render', () => {
    const categories = practiceCategories(tutorial);
    expect(categories.map((c) => c.name)).toEqual(['Starter Course', 'Picture Platter']);
    expect(categories[0].values).toEqual([200, 400, 600, 800, 1000]);
  });
});

describe('the Banquet while the practice is played', () => {
  it('does not move one inch', () => {
    const real = aRealGameInProgress();
    const before = structuredClone(real);

    // A storage that shouts if anything tries to write through it. The
    // practice has no way to reach one — this is the proof of that.
    const writes: string[] = [];
    const watched: StorageLike = {
      getItem: () => null,
      setItem: (key) => void writes.push(key),
      removeItem: (key) => void writes.push(key),
    };

    const categories = practiceCategories(tutorial);
    let practice = createPracticeState(real.teams);

    // Play every tile: sign, show, reveal, award, mark it played.
    for (const category of categories) {
      for (const question of category.questions) {
        practice = reducer(practice, {
          type: 'OPEN_QUESTION',
          categoryId: category.id,
          questionId: question.id,
        });
        practice = reducer(practice, { type: 'TOGGLE_SIGNATURE', teamId: 'team-2' });
        practice = reducer(practice, { type: 'SHOW_CLUE' });
        practice = reducer(practice, { type: 'REVEAL_ANSWER' });
        const verdicts: Record<string, Verdict> = { 'team-2': right, 'team-3': wrong };
        practice = reducer(practice, {
          type: 'AWARD_POINTS',
          awards: awardsFor(scoringPlan(question), question.value, verdicts),
          verdicts,
        });
        practice = reducer(practice, { type: 'CLOSE_VIEW_AND_MARK_USED' });
      }
    }

    // The practice really did happen…
    expect(Object.keys(practice.used)).toHaveLength(10);
    expect(practice.teams.find((t) => t.id === 'team-2')?.score).not.toBe(0);
    expect(contractsLeft(practice, 'team-2')).toBe(0);

    // …and the Banquet knows nothing about it.
    expect(real).toEqual(before);
    expect(writes).toEqual([]);

    // Restart is the same seed again, and leaving is simply dropping it.
    const restarted = createPracticeState(real.teams);
    expect(restarted.used).toEqual({});
    expect(restarted.teams.map((t) => t.score)).toEqual(real.teams.map(() => 0));
    expect(real).toEqual(before);

    // Nothing the practice touched shares a key with the real board: the
    // practice columns are its own, so even the cell keys cannot collide.
    const realKeys = new Set(Object.keys(before.used));
    for (const key of Object.keys(practice.used)) expect(realKeys.has(key)).toBe(false);

    // And for completeness: saving the REAL state still writes the real one.
    saveState(watched, real);
    expect(writes).toEqual(['elan-jeopardy:game-state']);
  });

  it('keeps its own contracts: signing in practice does not burn a real one', () => {
    const real = aRealGameInProgress();
    const realLeftBefore = real.teams.map((t) => contractsLeft(real, t.id));

    let practice = createPracticeState(real.teams);
    const [starter] = practiceCategories(tutorial);
    practice = reducer(practice, { type: 'OPEN_QUESTION', categoryId: starter.id, questionId: starter.questions[0].id });
    practice = reducer(practice, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' });
    practice = reducer(practice, { type: 'TOGGLE_SIGNATURE', teamId: 'team-5' });

    expect(contractsLeft(practice, 'team-1')).toBe(CONTRACTS_PER_TEAM - 1);
    expect(real.teams.map((t) => contractsLeft(real, t.id))).toEqual(realLeftBefore);
    expect(practice.signatures[cellKey(starter.id, starter.questions[0].id)]).toEqual(['team-1', 'team-5']);
  });
});

describe('what a practice tile calls itself', () => {
  it('reads the kind off the question, so a tile cannot mislabel itself', () => {
    const [starter, platter] = practiceCategories(tutorial);
    expect(starter.questions.map(practiceKind)).toEqual([
      'words', 'song', 'parts', 'match', 'words-hard',
    ]);
    expect(platter.questions.map(practiceKind)).toEqual([
      'picture', 'picture-clue', 'picture-set', 'match-pictures', 'picture-song',
    ]);
  });

  it('names all ten differently: ten tiles, ten lessons', () => {
    const names = practiceCategories(tutorial).flatMap((c) => c.questions.map(practiceKindName));
    expect(new Set(names).size).toBe(10);
    expect(names).toContain('Words · hard');
    expect(names).toContain('Picture + song');
  });
});
