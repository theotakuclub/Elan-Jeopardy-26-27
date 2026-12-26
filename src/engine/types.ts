/** Engine-wide types. Pure data: no React, no DOM. */
import type { Category } from './Category';
import type { CellKey } from './cellKey';
import type { DessertStage } from './dessert';
import type { CurioData, FinalQuestionData, QuestionData } from './schema';
import type { Holding } from './auction';
import type { HistoryEntry } from './history';
import type { SettleContext } from './effects';
import type { Award, Verdict } from './scoring';

export interface Team {
  id: string;
  name: string;
  score: number;
}

/** Right or wrong — the dance has no third outcome, as the design draws it. */
export type DanceVerdict = 'right' | 'wrong';

/**
 * The Last Dance in progress: two teams waltzing through four 500-point
 * questions off the board. Each right answer pays both +500 and they dance on;
 * a wrong one costs both 500 and the music stops.
 *
 * Only what the host decided is stored. Whether the step on the floor has been
 * scored, whether the music has stopped and what the pair is up by are all
 * worked out from `results` — see curios.ts.
 */
export interface Dance {
  /** The team the holder dragged onto the floor with it. */
  partnerTeamId: string;
  /** The four questions, in the order they are danced. */
  questionIds: string[];
  /** Which one is on the floor, as an index into questionIds. */
  step: number;
  /**
   * The verdict on each step so far, oldest first. One longer than `step`
   * once the step on the floor has been scored; scoring it again replaces
   * that last entry rather than adding another.
   */
  results: DanceVerdict[];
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
      /** The Last Dance: two teams, four questions, off the board. */
      kind: 'dance';
      /** The question on the floor. Follows state.dance.step. */
      questionId: string;
      /** The team the holder dragged onto the floor with it. */
      partnerTeamId: string;
      revealed: boolean;
      scoringOpen: boolean;
      awarded: boolean;
    }
  | {
      kind: 'final';
      /**
       * Dessert runs in six steps: "wager" collects the secret bets, "offer"
       * lets the bottom teams fold, "clue" deals the three prompts, "jester"
       * opens the sealed list of obvious answers, "counts" takes each team's
       * final count, and "results" settles and reveals it. See DESSERT_STAGES.
       */
      stage: DessertStage;
      revealed: boolean;
      /** Is the winner picker on top of the overlay? */
      scoringOpen: boolean;
      /** Has a winner been applied? (drives data-awarded) */
      awarded: boolean;
    };

export interface GameState {
  version: number;
  teams: Team[];
  /**
   * Have the castle gates been opened? The Gala starts on a shut gate, where
   * the teams are named; OPEN_GATES swings it open and the board takes over.
   * A save written before the gate existed loads as open — see persistence.ts.
   */
  opened: boolean;
  /** Cells the host has marked done. Keyed by cellKey(categoryId, questionId). */
  used: Record<CellKey, true>;
  /** The open overlay, or null when the board is showing. */
  open: OpenView | null;
  /** Each team's secret Dessert bet, by team id. */
  wagers: Record<string, number>;
  /** Teams that took the jester's Offer and folded. They cannot win or lose. */
  folded: string[];
  /** Each standing team's final count, by team id. May be negative. */
  counts: Record<string, number>;
  /**
   * What Dessert paid out, once the host applied it. Kept so that changing a
   * bet, a fold or a count undoes the old settlement exactly before working
   * out the new one.
   */
  dessertResult: Award[] | null;
  /** How many teams of the reveal order have been shown so far. */
  dessertRevealed: number;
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
   * The Last Dance, once it has been cashed in. Kept after the view closes,
   * so the pair and every step stay on the record.
   */
  dance: Dance | null;
  auctionClosed: boolean;
  /** Is the "Reset game" confirmation showing? */
  resetConfirmOpen: boolean;
  /**
   * The last few states, most recent last, for the Undo button. Only
   * score-affecting actions are recorded — see history.ts — and the list is
   * deliberately NOT persisted: a reload is a fresh start for the host's
   * mistakes, not a resurrection of them.
   */
  history: HistoryEntry[];
}

/** What a cell paid out, and the verdicts that produced it. */
export interface CellResult {
  awards: Award[];
  verdicts: Record<string, Verdict>;
  /**
   * Which curios were in play when it was settled, so that scoring it again
   * settles it the same way. Absent on saves written before this was kept;
   * such a cell falls back to the curios in play now, exactly as it did then.
   */
  context?: SettleContext;
}

export type Action =
  | { type: 'OPEN_QUESTION'; categoryId: string; questionId: string }
  | { type: 'OPEN_FINAL' }
  | { type: 'REVEAL_ANSWER' }
  /** Put the answer away again. The host showed it too early, or wants the
   *  room looking at the clue while they talk. Nothing is scored either way. */
  | { type: 'HIDE_ANSWER' }
  | { type: 'OPEN_SCORING' }
  | { type: 'CLOSE_SCORING' }
  | { type: 'AWARD_POINTS'; awards: Award[]; verdicts?: Record<string, Verdict> }
  | { type: 'SET_WAGERS'; wagers: Record<string, number> }
  | { type: 'EDIT_WAGERS' }
  | { type: 'TOGGLE_FOLD'; teamId: string }
  | { type: 'CLOSE_OFFER' }
  /** The clue is read; open the jester's sealed list. */
  | { type: 'SHOW_JESTER_HAND' }
  /** The list is read; take each team's count. */
  | { type: 'SHOW_COUNTS' }
  /** The step bar: back to a step already walked, never forward. */
  | { type: 'GO_TO_DESSERT_STEP'; step: DessertStage }
  | { type: 'SET_COUNTS'; counts: Record<string, number> }
  /** The counts are in; turn to the reveal. The pot is not paid yet. */
  | { type: 'SHOW_REVEAL' }
  /** The house pays out, once every card is face up. */
  | { type: 'APPLY_DESSERT' }
  | { type: 'REVEAL_NEXT' }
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
  | { type: 'USE_CURIO'; curioId: string; targetTeamId?: string; danceQuestionIds?: string[] }
  | { type: 'UNUSE_CURIO'; curioId: string }
  /** Score the dance step on the floor. Scoring it again replaces the result. */
  | { type: 'AWARD_DANCE_STEP'; verdict: DanceVerdict }
  /** On to the next step, once this one is scored and the music plays on. */
  | { type: 'NEXT_DANCE_STEP' }
  | { type: 'CLOSE_AUCTION' }
  | { type: 'LOAD_SAVE'; state: GameState }
  | { type: 'OPEN_RESET_CONFIRM' }
  | { type: 'CLOSE_RESET_CONFIRM' }
  | { type: 'UNDO' }
  | { type: 'OPEN_GATES' }
  /** `toGate` sends the game back to the castle gate; otherwise it clears onto a fresh board. */
  | { type: 'RESET_GAME'; toGate: boolean };
