/** Engine-wide types. Pure data: no React, no DOM. */
import type { Category } from './Category';
import type { CellKey } from './cellKey';
import type { FinalQuestionData } from './schema';
import type { Award } from './scoring';

export interface Team {
  id: string;
  name: string;
  score: number;
}

/** The validated content of the game, loaded once from /public/data. */
export interface GameContent {
  categories: Category[];
  final: FinalQuestionData;
}

/** Which fullscreen overlay is open, and how far through it the host is. */
export type OpenView =
  | {
      kind: 'question';
      categoryId: string;
      questionId: string;
      /** Has "Show answer" been pressed? */
      revealed: boolean;
      /** Is the scoring sheet on top of the overlay? */
      scoringOpen: boolean;
      /** Have points been submitted for this question? (drives data-awarded) */
      awarded: boolean;
    }
  | {
      kind: 'final';
      /** "wager" collects per-team wagers; "clue" shows the question. */
      stage: 'wager' | 'clue';
      revealed: boolean;
      scoringOpen: boolean;
      awarded: boolean;
    };

export interface GameState {
  version: number;
  teams: Team[];
  /** Cells the host has marked done. Keyed by cellKey(categoryId, questionId). */
  used: Record<CellKey, true>;
  /** The open overlay, or null when the board is showing. */
  open: OpenView | null;
  /** Final Jeopardy wagers the host entered, by team id. */
  wagers: Record<string, number>;
  /** Is the "Reset game" confirmation showing? */
  resetConfirmOpen: boolean;
}

export type Action =
  | { type: 'OPEN_QUESTION'; categoryId: string; questionId: string }
  | { type: 'OPEN_FINAL' }
  | { type: 'REVEAL_ANSWER' }
  | { type: 'OPEN_SCORING' }
  | { type: 'CLOSE_SCORING' }
  | { type: 'AWARD_POINTS'; awards: Award[] }
  | { type: 'SET_WAGERS'; wagers: Record<string, number> }
  | { type: 'EDIT_WAGERS' }
  | { type: 'CLOSE_VIEW' }
  | { type: 'CLOSE_VIEW_AND_MARK_USED' }
  | { type: 'MARK_USED'; categoryId: string; questionId: string }
  | { type: 'UNMARK_USED'; categoryId: string; questionId: string }
  | { type: 'SET_TEAM_NAME'; teamId: string; name: string }
  | { type: 'OPEN_RESET_CONFIRM' }
  | { type: 'CLOSE_RESET_CONFIRM' }
  | { type: 'RESET_GAME' };
