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
import type { QuestionData, TutorialData } from './schema';
import type { GameState, Team } from './types';

/**
 * What kind of question a practice tile is, in the practice's own words.
 *
 * The practice board labels every tile with its kind, because that is the
 * lesson: ten tiles, and between them every shape the night can take. The
 * kind is read off the question itself rather than written beside it in the
 * data — a tile that says "Song" and then shows a picture would be a lie
 * nobody could catch.
 *
 * `words-hard` is the one judgement call: a plain words question worth the
 * top value, which the kit marks "Words · hard" because the lesson there is
 * that a big number costs exactly as much as it pays.
 */
export type PracticeKind =
  | 'words'
  | 'words-hard'
  | 'song'
  | 'parts'
  | 'match'
  | 'picture'
  | 'picture-clue'
  | 'picture-set'
  | 'match-pictures'
  | 'picture-song';

/** The value at which a plain words question is the hard one. */
const HARD_VALUE = 1000;

/**
 * Over this many characters a one-picture clue is an instruction standing
 * beside its picture rather than a caption over it — the question view's own
 * rule, and what makes "Picture" and "Picture + clue" two different lessons.
 */
const CLUE_PROMPT_CHARS = 64;

export function practiceKind(question: QuestionData): PracticeKind {
  const images = question.media?.images?.length ?? 0;
  const audio = question.media?.audio != null;
  if (question.match) return images > 0 ? 'match-pictures' : 'match';
  if (images > 0 && audio) return 'picture-song';
  if (audio) return 'song';
  if (images > 1) return 'picture-set';
  if (images === 1) return (question.prompt?.length ?? 0) > CLUE_PROMPT_CHARS ? 'picture-clue' : 'picture';
  if (question.answer.parts) return 'parts';
  return question.value >= HARD_VALUE ? 'words-hard' : 'words';
}

/** What the tile says under its value. */
export const PRACTICE_KIND_NAMES: Record<PracticeKind, string> = {
  words: 'Words',
  'words-hard': 'Words · hard',
  song: 'Song',
  parts: 'Three parts',
  match: 'Match up',
  picture: 'Picture',
  'picture-clue': 'Picture + clue',
  'picture-set': 'Picture set',
  'match-pictures': 'Match pictures',
  'picture-song': 'Picture + song',
};

/** The tile's label: "Words", "Picture + song"… */
export function practiceKindName(question: QuestionData): string {
  return PRACTICE_KIND_NAMES[practiceKind(question)];
}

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
