/** Engine-wide types. Pure data: no React, no DOM. */
import type { Category } from './Category';
import type { CellKey } from './cellKey';
import type { CurioData, FinalQuestionData, QuestionData } from './schema';
import type { Holding } from './auction';
import type { Award, Verdict } from './scoring';

export interface Team {
  id: string;
  name: string;
  score: number;
}

/** The validated content of the game, loaded once from /public/data. */
export interface GameContent {
  categories: Category[];
  final: FinalQuestionData;
  /** The lots of the Midnight Auction, in the order they are sold. */
  curios: CurioData[];
  /** The questions played off the board when the Last Dance is cashed in. */
  danceQuestions: QuestionData[];
}

/** Which fullscreen overlay is open, and how far through it the host is. */
export type OpenView =
  | {
      kind: 'question';
      categoryId: string;
      questionId: string;
      /**
       * "signing" shows only the category and value while teams decide
       * whether to sign a contract; "clue" is the question itself.
       */
      stage: 'signing' | 'clue';
      /** Has "Show answer" been pressed? */
      revealed: boolean;
      /** Is the scoring sheet on top of the overlay? */
      scoringOpen: boolean;
      /** Have points been submitted for this question? (drives data-awarded) */
      awarded: boolean;
    }
  | {
      /** The Last Dance: two teams, one question, off the board. */
      kind: 'dance';
      questionId: string;
      /** The team the holder dragged onto the floor with it. */
      partnerTeamId: string;
      revealed: boolean;
      scoringOpen: boolean;
      awarded: boolean;
    }
  | {
      kind: 'final';
      /** "wager" collects per-team wagers; "clue" shows the question. */
      stage: 'wager' | 'clue';
      revealed: boolean;
      /** Is the winner picker on top of the overlay? */
      scoringOpen: boolean;
      /** Has a winner been applied? (drives data-awarded) */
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
  /**
   * The team that won Final Jeopardy, if one has been picked. Kept so the
   * host can correct a mis-click: applying a new winner first undoes this one.
   */
  finalResult: string | null;
  /**
   * What each cell has already paid out, by cellKey. Kept for the same reason
   * as finalResult: scoring a question again corrects the result instead of
   * paying it twice, and the sheet reopens showing what was decided.
   */
  results: Record<CellKey, CellResult>;
  /**
   * Who signed a Deal with the Devil contract on each cell. The signatures
   * are the only thing stored; how many contracts a team has left is derived
   * from them — see contracts.ts. Final Jeopardy is never keyed here: it has
   * no contracts.
   */
  signatures: Record<CellKey, string[]>;
  /**
   * Has the Midnight Auction been closed? The only phase fact that has to be
   * stored: "the auction is over" is a decision the host makes, not something
   * the used cells can reveal. Everything else about the phase is derived —
   * see gamePhase() in phase.ts.
   */
  /**
   * Which curio each team bought at the Midnight Auction, keyed by curio id.
   * A curio appears here only once it is sold; one team holds at most one.
   */
  holdings: Record<string, Holding>;
  /** Which lot the auction is showing, as an index into the curio list. */
  auctionIndex: number;
  /**
   * The Poisoned Chalice, once its holder has named a victim. It stays armed
   * until the target's next positive award; `firedOn` then records the cell
   * it caught them on, so re-scoring that cell can re-arm it.
   */
  chalice: { targetTeamId: string; firedOn: string | null } | null;
  /** The cell Saturn is bound to, set before that question is revealed. */
  saturnCell: string | null;
  /**
   * The Last Dance, once it has been cashed in: who was dragged onto the
   * floor, and which question they are dancing. Kept after the view closes,
   * so the pair and the result stay on the record.
   */
  dance: {
    partnerTeamId: string;
    questionId: string;
    /**
     * What the host settled on, or null while it is still unscored. Recorded
     * even when it is "none", because "they said nothing" is a decision the
     * host made and a blank result cannot express it.
     */
    verdict: 'right' | 'wrong' | 'none' | null;
  } | null;
  /** Dance questions already danced, so the next one is never a repeat. */
  dancesPlayed: string[];
  auctionClosed: boolean;
  /** Is the "Reset game" confirmation showing? */
  resetConfirmOpen: boolean;
}

/** What a cell paid out, and the verdicts that produced it. */
export interface CellResult {
  awards: Award[];
  verdicts: Record<string, Verdict>;
}

export type Action =
  | { type: 'OPEN_QUESTION'; categoryId: string; questionId: string }
  | { type: 'OPEN_FINAL' }
  | { type: 'REVEAL_ANSWER' }
  | { type: 'OPEN_SCORING' }
  | { type: 'CLOSE_SCORING' }
  | { type: 'AWARD_POINTS'; awards: Award[]; verdicts?: Record<string, Verdict> }
  | { type: 'AWARD_FINAL'; winnerTeamId: string }
  | { type: 'SET_WAGERS'; wagers: Record<string, number> }
  | { type: 'EDIT_WAGERS' }
  | { type: 'CLOSE_VIEW' }
  | { type: 'CLOSE_VIEW_AND_MARK_USED' }
  | { type: 'MARK_USED'; categoryId: string; questionId: string }
  | { type: 'UNMARK_USED'; categoryId: string; questionId: string }
  | { type: 'SET_TEAM_NAME'; teamId: string; name: string }
  | { type: 'ADJUST_SCORE'; teamId: string; amount: number }
  | { type: 'TOGGLE_SIGNATURE'; teamId: string }
  | { type: 'SHOW_CLUE' }
  | { type: 'EDIT_SIGNING' }
  | { type: 'SELL_CURIO'; curio: CurioData; teamId: string; price: number }
  | { type: 'UNSELL_CURIO'; curioId: string }
  | { type: 'NO_SALE' }
  | { type: 'NEXT_CURIO' }
  | { type: 'PREV_CURIO' }
  | { type: 'USE_CURIO'; curioId: string; targetTeamId?: string; danceQuestionId?: string }
  | { type: 'UNUSE_CURIO'; curioId: string }
  | { type: 'AWARD_DANCE'; verdict: 'right' | 'wrong' | 'none' }
  | { type: 'CLOSE_AUCTION' }
  | { type: 'LOAD_SAVE'; state: GameState }
  | { type: 'OPEN_RESET_CONFIRM' }
  | { type: 'CLOSE_RESET_CONFIRM' }
  | { type: 'RESET_GAME' };
