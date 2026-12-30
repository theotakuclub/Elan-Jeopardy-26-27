/**
 * The practice round's state.
 *
 * How to play is a second game. It is played with the same reducer, the same
 * contracts and the same scoring as the Banquet — that is the whole point,
 * since what it teaches is the real thing — but nobody is allowed to
 * remember it. Nothing here writes anywhere: the caller mounts a reducer of
 * its own over this state, and leaving the practice unmounts it. There is no
 * "throw it away" step that could one day be forgotten.
 *
 * Pure data, like the rest of the engine. No React, no storage, no DOM.
 */
import { Category } from './Category';
import { createInitialState } from './state';
import type { TutorialData } from './schema';
import type { GameState, Team } from './types';

/** The practice board's columns, as the same Category the real board uses. */
export function practiceCategories(tutorial: TutorialData): Category[] {
  return tutorial.categories.map((category) => new Category(category));
}

/**
 * A fresh practice game: the teams playing tonight, by name, with every
 * score at 0 and both contracts unburnt.
 *
 * Everything that belongs to the Banquet is left at its opening value —
 * no curios held, no auction, no Dessert, no Undo history — so `gamePhase()`
 * reads `appetizers` for the practice whatever the real game is doing, and
 * the practice can never show a Midnight it has not reached.
 *
 * The gate is open: the host has already named the teams, and the practice
 * must not ask again.
 */
export function createPracticeState(teams: readonly Team[]): GameState {
  return {
    ...createInitialState(teams.length),
    opened: true,
    // Their names, not their scores: the lesson starts level.
    teams: teams.map((team) => ({ id: team.id, name: team.name, score: 0 })),
  };
}
