/**
 * Game state and the reducer. EVERY state change goes through a named action
 * here; components never mutate state directly. New features (timers, buzzers,
 * Daily Doubles) should arrive as new action types, not as new mutation paths.
 */
import { STORAGE_VERSION, TEAM_COUNT } from './constants';
import { FINAL_CELL_KEY, cellKey } from './cellKey';
import { applyAwards, finalAwards, invertAwards } from './scoring';
import type { Verdict } from './scoring';
import type { Action, GameState, OpenView, Team } from './types';

export function createTeams(count: number = TEAM_COUNT): Team[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `team-${i + 1}`,
    name: `Team ${i + 1}`,
    score: 0,
  }));
}

export function createInitialState(teamCount: number = TEAM_COUNT): GameState {
  return {
    version: STORAGE_VERSION,
    teams: createTeams(teamCount),
    used: {},
    open: null,
    wagers: {},
    finalResult: null,
    results: {},
    auctionClosed: false,
    resetConfirmOpen: false,
  };
}

/** The cell key for whatever overlay is open, or null when none is. */
export function openCellKey(open: OpenView | null): string | null {
  if (!open) return null;
  return open.kind === 'final' ? FINAL_CELL_KEY : cellKey(open.categoryId, open.questionId);
}

export function isUsed(state: GameState, categoryId: string, questionId: string): boolean {
  return state.used[cellKey(categoryId, questionId)] === true;
}

export function isFinalUsed(state: GameState): boolean {
  return state.used[FINAL_CELL_KEY] === true;
}

/** How many board questions have been played — used cells, Final aside. */
export function completedCount(state: GameState): number {
  return Object.keys(state.used).filter((key) => key !== FINAL_CELL_KEY).length;
}

/** What the host already decided for the open question, for reopening the sheet. */
export function openVerdicts(state: GameState): Record<string, Verdict> {
  const key = openCellKey(state.open);
  return (key && state.results[key]?.verdicts) || {};
}

function withoutKey(used: GameState['used'], key: string): GameState['used'] {
  if (!(key in used)) return used;
  const next = { ...used };
  delete next[key];
  return next;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'OPEN_QUESTION':
      return {
        ...state,
        open: {
          kind: 'question',
          categoryId: action.categoryId,
          questionId: action.questionId,
          revealed: false,
          scoringOpen: false,
          awarded: false,
        },
      };

    case 'OPEN_FINAL':
      return {
        ...state,
        open: {
          kind: 'final',
          // Wagers come first: the host collects them before the clue is shown.
          stage: Object.keys(state.wagers).length > 0 ? 'clue' : 'wager',
          revealed: false,
          scoringOpen: false,
          awarded: false,
        },
      };

    case 'REVEAL_ANSWER':
      if (!state.open) return state;
      return { ...state, open: { ...state.open, revealed: true } };

    case 'OPEN_SCORING':
      if (!state.open) return state;
      return { ...state, open: { ...state.open, scoringOpen: true } };

    case 'CLOSE_SCORING':
      if (!state.open) return state;
      return { ...state, open: { ...state.open, scoringOpen: false } };

    case 'AWARD_POINTS': {
      // Scoring the same cell again replaces what it paid out before, rather
      // than paying twice, so the host can reopen a question and correct it.
      const key = openCellKey(state.open);
      const previous = key ? state.results[key]?.awards : undefined;
      let teams = state.teams;
      if (previous?.length) teams = applyAwards(teams, invertAwards(previous));
      teams = applyAwards(teams, action.awards);

      const results = { ...state.results };
      if (key) {
        if (action.awards.length > 0) results[key] = { awards: action.awards, verdicts: action.verdicts ?? {} };
        else delete results[key];
      }
      const open = state.open ? { ...state.open, scoringOpen: false, awarded: action.awards.length > 0 } : null;
      return { ...state, teams, results, open };
    }

    case 'AWARD_FINAL': {
      // Undo a previously applied winner first, so picking again corrects the
      // result instead of stacking a second round of wagers on top of it.
      let teams = state.teams;
      if (state.finalResult) {
        teams = applyAwards(teams, invertAwards(finalAwards(teams, state.wagers, state.finalResult)));
      }
      teams = applyAwards(teams, finalAwards(teams, state.wagers, action.winnerTeamId));
      return {
        ...state,
        teams,
        finalResult: action.winnerTeamId,
        open: state.open ? { ...state.open, scoringOpen: false, awarded: true } : null,
      };
    }

    case 'SET_WAGERS': {
      // Changing the wagers after a winner was applied would leave the scores
      // settled on amounts that no longer exist, so undo the result first —
      // with the OLD wagers — and make the host pick the winner again.
      const teams = state.finalResult
        ? applyAwards(state.teams, invertAwards(finalAwards(state.teams, state.wagers, state.finalResult)))
        : state.teams;
      return {
        ...state,
        teams,
        finalResult: null,
        wagers: { ...action.wagers },
        // Entering wagers moves Final Jeopardy on to the clue.
        open:
          state.open?.kind === 'final'
            ? { ...state.open, stage: 'clue', scoringOpen: false, awarded: false }
            : state.open,
      };
    }

    case 'EDIT_WAGERS':
      // Go back to the wager stage so the host can correct a typo.
      return state.open?.kind === 'final'
        ? { ...state, open: { ...state.open, stage: 'wager', scoringOpen: false } }
        : state;

    case 'CLOSE_VIEW':
      // Leaves the cell untouched: a stray Escape must never lose a score or
      // silently mark a question done.
      return { ...state, open: null };

    case 'CLOSE_VIEW_AND_MARK_USED': {
      const key = openCellKey(state.open);
      if (!key) return state;
      return { ...state, used: { ...state.used, [key]: true }, open: null };
    }

    case 'MARK_USED':
      return { ...state, used: { ...state.used, [cellKey(action.categoryId, action.questionId)]: true } };

    case 'UNMARK_USED':
      return { ...state, used: withoutKey(state.used, cellKey(action.categoryId, action.questionId)) };

    case 'SET_TEAM_NAME':
      return {
        ...state,
        teams: state.teams.map((t) => (t.id === action.teamId ? { ...t, name: action.name } : t)),
      };

    case 'ADJUST_SCORE':
      // A straight correction by the host, outside any question. It is not
      // recorded against a cell, so re-scoring a question never undoes it.
      return {
        ...state,
        teams: state.teams.map((t) => (t.id === action.teamId ? { ...t, score: t.score + action.amount } : t)),
      };

    case 'CLOSE_AUCTION':
      // One-way: the auction happened, and unplaying a tile afterwards must
      // not reopen it. Closing it again is a no-op.
      return state.auctionClosed ? state : { ...state, auctionClosed: true };

    case 'LOAD_SAVE':
      return { ...action.state, open: null, resetConfirmOpen: false };

    case 'OPEN_RESET_CONFIRM':
      return { ...state, resetConfirmOpen: true };

    case 'CLOSE_RESET_CONFIRM':
      return { ...state, resetConfirmOpen: false };

    case 'RESET_GAME':
      return createInitialState(state.teams.length);

    default: {
      // Exhaustiveness check: a new action type without a case fails to compile.
      const _never: never = action;
      void _never;
      return state;
    }
  }
}
