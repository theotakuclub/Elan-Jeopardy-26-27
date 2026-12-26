/**
 * Game state and the reducer. EVERY state change goes through a named action
 * here; components never mutate state directly. New features (timers, buzzers,
 * Daily Doubles) should arrive as new action types, not as new mutation paths.
 */
import { STORAGE_VERSION, TEAM_COUNT } from './constants';
import { FINAL_CELL_KEY, cellKey } from './cellKey';
import { saleProblem } from './auction';
import {
  CURIO_LAST_DANCE,
  DANCE_QUESTIONS,
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  CURIO_SOUL_CHAIN,
} from './constants';
import {
  curiosLocked,
  danceCurrentQuestionId,
  danceKey,
  danceOver,
  danceStepAwards,
  danceStepScored,
  soulChainAwards,
} from './curios';
import { settleAwards } from './effects';
import { canSign, signaturesFor } from './contracts';
import {
  betProblems,
  dessertAwards,
  dessertReady,
  dessertStageIndex,
  offerEligible,
  revealOrder,
} from './dessert';
import type { DessertStage } from './dessert';
import { pushHistory, undoEntry } from './history';
import { applyAwards, invertAwards } from './scoring';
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
    opened: false,
    used: {},
    open: null,
    wagers: {},
    folded: [],
    counts: {},
    dessertResult: null,
    dessertRevealed: 0,
    results: {},
    signatures: {},
    holdings: {},
    auctionIndex: 0,
    chalice: null,
    saturnCell: null,
    dance: null,
    auctionClosed: false,
    resetConfirmOpen: false,
    history: [],
  };
}

/** The cell key for whatever overlay is open, or null when none is. */
export function openCellKey(open: OpenView | null): string | null {
  if (!open) return null;
  if (open.kind === 'final') return FINAL_CELL_KEY;
  // A dance is keyed apart from the board, so it is never counted as a tile.
  if (open.kind === 'dance') return danceKey(open.questionId);
  return cellKey(open.categoryId, open.questionId);
}

/** What the host already decided for the open question, for reopening the sheet. */
export function openVerdicts(state: GameState): Record<string, Verdict> {
  const key = openCellKey(state.open);
  return (key && state.results[key]?.verdicts) || {};
}

/**
 * Take back a Dessert settlement, exactly. Everything that changes what the
 * round is worth — a bet, a fold, a count — goes through here first, so the
 * scores never carry the ghost of a settlement that no longer applies.
 */
/**
 * What an open view becomes when the settlement under it is taken back: the
 * results are no longer true, so the overlay drops back to the counts — the
 * step the host is actually working on — and Apply comes alive again. Any
 * other view is left alone.
 */
function unsettled(open: GameState['open']): GameState['open'] {
  if (!open || open.kind !== 'final' || open.stage !== 'results') return open;
  return { ...open, stage: 'counts', awarded: false };
}

/** The same, with any open sheet put away. */
function unsettledAndClosed(open: GameState['open']): GameState['open'] {
  const back = unsettled(open);
  return back ? { ...back, scoringOpen: false } : null;
}

function undoDessert(state: GameState): GameState {
  if (!state.dessertResult?.length) {
    return state.dessertResult === null ? state : { ...state, dessertResult: null, dessertRevealed: 0 };
  }
  return {
    ...state,
    teams: applyAwards(state.teams, invertAwards(state.dessertResult)),
    dessertResult: null,
    dessertRevealed: 0,
  };
}

function withoutKey(used: GameState['used'], key: string): GameState['used'] {
  if (!(key in used)) return used;
  const next = { ...used };
  delete next[key];
  return next;
}

/**
 * Every state change, with no history-keeping in it. Exported only so the
 * recording wrapper below can call it; components use `reducer`.
 */
function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'UNDO': {
      // Handled by the wrapper, which owns the history. Reaching here means
      // there was nothing to undo.
      return state;
    }

    case 'OPEN_QUESTION': {
      // A question that has already been played — scored, or signed for —
      // goes straight back to the clue: the signing is over and done.
      const key = cellKey(action.categoryId, action.questionId);
      const played = Boolean(state.results[key]) || signaturesFor(state, key).length > 0;
      return {
        ...state,
        open: {
          kind: 'question',
          categoryId: action.categoryId,
          questionId: action.questionId,
          stage: played ? 'clue' : 'signing',
          revealed: false,
          scoringOpen: false,
          awarded: Boolean(state.results[key]),
        },
      };
    }

    case 'OPEN_FINAL': {
      // Dessert reopens on the furthest step the game has actually reached,
      // so closing it by accident mid-round costs nothing. The bets come
      // first: nothing is shown until they are all in.
      const stage: DessertStage =
        state.dessertResult !== null || state.dessertRevealed > 0
          ? 'results'
          : Object.keys(state.counts).length > 0
            ? 'counts'
            : Object.keys(state.wagers).length > 0
              ? 'clue'
              : 'wager';
      return {
        ...state,
        open: {
          kind: 'final',
          stage,
          revealed: false,
          scoringOpen: false,
          awarded: state.dessertResult !== null,
        },
      };
    }

    case 'REVEAL_ANSWER':
      if (!state.open) return state;
      return { ...state, open: { ...state.open, revealed: true } };

    // Showing the answer is not a one-way door: the design's footer button
    // reads "Hide answer" once it is up. Nothing is scored either way, so
    // this moves no points and is not worth an Undo entry.
    case 'HIDE_ANSWER':
      if (!state.open) return state;
      return { ...state, open: { ...state.open, revealed: false } };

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
      // Contracts and curios decide what the verdicts are really worth. Done
      // here, so what is STORED is what was actually paid — and undoing it
      // later is exact, however many effects stacked up.
      const verdicts = action.verdicts ?? {};
      const settled = settleAwards(state, key, action.awards, verdicts);
      const awards = settled.awards;
      let teams = state.teams;
      if (previous?.length) teams = applyAwards(teams, invertAwards(previous));
      teams = applyAwards(teams, awards);

      const results = { ...state.results };
      if (key) {
        if (awards.length > 0) results[key] = { awards, verdicts, context: settled.context };
        else delete results[key];
      }

      // The chalice is spent the moment it catches its target. Re-scoring the
      // cell it caught them on reconsiders that: if the target no longer
      // gains, the chalice goes back to waiting.
      let chalice = state.chalice;
      if (chalice) {
        if (settled.chaliceFired && key) chalice = { ...chalice, firedOn: key };
        else if (chalice.firedOn === key) chalice = { ...chalice, firedOn: null };
      }

      const open = state.open ? { ...state.open, scoringOpen: false, awarded: awards.length > 0 } : null;
      return { ...state, teams, results, chalice, open };
    }

    case 'SET_WAGERS': {
      // Changing a bet changes what the round is worth, so a settlement
      // already applied is undone first and the host applies it again.
      if (Object.keys(betProblems(state.teams, action.wagers)).length > 0) return state;
      const undone = undoDessert(state);
      return {
        ...undone,
        wagers: { ...action.wagers },
        // The bets are in; now the jester makes his Offer.
        open:
          state.open?.kind === 'final'
            ? { ...state.open, stage: 'offer', scoringOpen: false, awarded: false }
            : state.open,
      };
    }

    case 'TOGGLE_FOLD': {
      // Only the bottom of the board is offered the fold, and folding is a
      // toggle so a mis-tap costs nothing.
      if (!offerEligible(state).includes(action.teamId)) return state;
      const undone = undoDessert(state);
      const folded = undone.folded.includes(action.teamId)
        ? undone.folded.filter((id) => id !== action.teamId)
        : [...undone.folded, action.teamId];
      return {
        ...undone,
        folded,
        open: unsettled(state.open),
      };
    }

    case 'CLOSE_OFFER':
      // The Offer is closed; the prompt goes up.
      return state.open?.kind === 'final'
        ? { ...state, open: { ...state.open, stage: 'clue', scoringOpen: false } }
        : state;

    case 'SHOW_JESTER_HAND':
      // Only from the clue: the sealed list is opened once, after it is read.
      return state.open?.kind === 'final' && state.open.stage === 'clue'
        ? { ...state, open: { ...state.open, stage: 'jester', scoringOpen: false } }
        : state;

    case 'SHOW_COUNTS':
      // Only from the jester's hand: the counts are taken knowing what is on it.
      return state.open?.kind === 'final' && state.open.stage === 'jester'
        ? { ...state, open: { ...state.open, stage: 'counts', scoringOpen: false } }
        : state;

    case 'GO_TO_DESSERT_STEP': {
      // The step bar walks backwards only. Forward is each step's own action,
      // so a step is never skipped and nothing is settled out of order.
      if (state.open?.kind !== 'final') return state;
      if (dessertStageIndex(action.step) >= dessertStageIndex(state.open.stage)) return state;
      return { ...state, open: { ...state.open, stage: action.step, scoringOpen: false } };
    }

    case 'SET_COUNTS': {
      const undone = undoDessert(state);
      const counts: Record<string, number> = {};
      for (const [teamId, count] of Object.entries(action.counts)) {
        if (Number.isInteger(count)) counts[teamId] = count;
      }
      // New counts mean the old settlement is gone, so the results view must
      // step aside: the host presses Apply again on the new numbers.
      return {
        ...undone,
        counts,
        open: unsettledAndClosed(state.open),
      };
    }

    case 'SHOW_REVEAL':
      // Only from the counts, and only once they are all in: the cards turn
      // before anything is paid, so the room finds out before the house does.
      return state.open?.kind === 'final' && state.open.stage === 'counts' && dessertReady(state)
        ? { ...state, open: { ...state.open, stage: 'results', scoringOpen: false } }
        : state;

    case 'APPLY_DESSERT': {
      // Applying again corrects the round rather than settling it twice.
      const undone = undoDessert(state);
      if (!dessertReady(undone)) return state;
      const awards = dessertAwards(undone);
      return {
        ...undone,
        teams: applyAwards(undone.teams, awards),
        dessertResult: awards,
        // The cards were turned before the house paid, so they stay turned:
        // undoing the payout must leave the room looking at the same table.
        dessertRevealed: state.dessertRevealed,
        open:
          state.open?.kind === 'final'
            ? { ...state.open, stage: 'results', scoringOpen: false, awarded: true }
            : state.open,
      };
    }

    case 'REVEAL_NEXT': {
      const total = revealOrder(state).length;
      return state.dessertRevealed >= total
        ? state
        : { ...state, dessertRevealed: state.dessertRevealed + 1 };
    }

    case 'EDIT_WAGERS':
      // Go back to the bets so the host can correct a typo. The settlement
      // only comes undone when a bet actually changes.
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

    case 'TOGGLE_SIGNATURE': {
      // Signing changes what the question pays, so a result already recorded
      // for this cell is undone first and the host scores it again — the same
      // care SET_WAGERS takes with a settled Dessert.
      const key = openCellKey(state.open);
      if (!key || state.open?.kind !== 'question') return state;
      if (!canSign(state, key, action.teamId)) return state;

      const current = signaturesFor(state, key);
      const next = current.includes(action.teamId)
        ? current.filter((id) => id !== action.teamId)
        : [...current, action.teamId];

      const signatures = { ...state.signatures };
      if (next.length > 0) signatures[key] = next;
      else delete signatures[key];

      const previous = state.results[key]?.awards;
      const teams = previous?.length ? applyAwards(state.teams, invertAwards(previous)) : state.teams;
      const results = { ...state.results };
      delete results[key];

      return {
        ...state,
        teams,
        results,
        signatures,
        open: { ...state.open, scoringOpen: false, awarded: false },
      };
    }

    case 'SHOW_CLUE':
      // The signing is closed; the question itself goes up.
      return state.open?.kind === 'question'
        ? { ...state, open: { ...state.open, stage: 'clue' } }
        : state;

    case 'EDIT_SIGNING':
      // Back to the signing stage to fix a mis-click, the way EDIT_WAGERS
      // reopens the wager sheet. The clue stays revealed underneath; changing
      // a signature is what undoes the cell's award, not coming back here.
      return state.open?.kind === 'question'
        ? { ...state, open: { ...state.open, stage: 'signing', scoringOpen: false } }
        : state;

    case 'SELL_CURIO': {
      // The engine, not the sheet, decides whether a sale may happen: one
      // gate, so what the host is told and what actually runs cannot differ.
      if (saleProblem(state, action.curio, action.teamId, action.price) !== null) return state;
      return {
        ...state,
        // The price simply vanishes: it is paid to the house, not to a team.
        teams: state.teams.map((t) =>
          t.id === action.teamId ? { ...t, score: t.score - action.price } : t,
        ),
        holdings: {
          ...state.holdings,
          [action.curio.id]: {
            teamId: action.teamId,
            price: action.price,
            used: false,
            name: action.curio.name,
          },
        },
      };
    }

    case 'UNSELL_CURIO': {
      // Refunds exactly what was paid, whatever the team's score is now, and
      // frees the lot. Allowed even once the curio has been used, because the
      // only reason to undo a sale is that it was recorded wrongly.
      const holding = state.holdings[action.curioId];
      if (!holding) return state;
      const holdings = { ...state.holdings };
      delete holdings[action.curioId];
      return {
        ...state,
        teams: state.teams.map((t) =>
          t.id === holding.teamId ? { ...t, score: t.score + holding.price } : t,
        ),
        holdings,
      };
    }

    case 'NO_SALE':
      // Nobody bid. Nothing is recorded; the hammer moves on.
      return { ...state, auctionIndex: state.auctionIndex + 1 };

    case 'NEXT_CURIO':
      return { ...state, auctionIndex: state.auctionIndex + 1 };

    case 'PREV_CURIO':
      return { ...state, auctionIndex: Math.max(0, state.auctionIndex - 1) };

    case 'USE_CURIO': {
      // Marks the curio spent, and for the two curios that have to be aimed,
      // records what they were aimed at. The Life Orb is never "used": it
      // works from the moment it is bought.
      const holding = state.holdings[action.curioId];
      if (!holding || holding.used) return state;
      if (action.curioId === CURIO_LIFE_ORB) return state;
      // Dessert is the end of the line: an unused curio is simply lost.
      if (curiosLocked(state)) return state;

      let chalice = state.chalice;
      let saturnCell = state.saturnCell;
      let teams = state.teams;
      let awards = holding.awards;
      let dance = state.dance;
      let open = state.open;

      if (action.curioId === CURIO_POISONED_CHALICE) {
        // It needs a victim, and the holder cannot poison itself.
        const target = action.targetTeamId;
        if (!target || target === holding.teamId) return state;
        if (!state.teams.some((t) => t.id === target)) return state;
        chalice = { targetTeamId: target, firedOn: null };
      }

      if (action.curioId === CURIO_SATURN) {
        // Bound before the clue is shown, so it is a bet on a question nobody
        // has seen — only reachable from the signing stage.
        if (state.open?.kind !== 'question' || state.open.stage !== 'signing') return state;
        const key = openCellKey(state.open);
        if (!key) return state;
        saturnCell = key;
      }

      if (action.curioId === CURIO_SOUL_CHAIN) {
        const target = action.targetTeamId;
        if (!target || target === holding.teamId) return state;
        if (!state.teams.some((t) => t.id === target)) return state;
        // Kept as the signed change to each team, not as the levelled figure,
        // so undoing it later is exact however much has been scored since.
        awards = soulChainAwards(state, holding.teamId, target);
        teams = applyAwards(teams, awards);
      }

      if (action.curioId === CURIO_LAST_DANCE) {
        const partner = action.targetTeamId;
        if (!partner || partner === holding.teamId) return state;
        if (!state.teams.some((t) => t.id === partner)) return state;
        // The floor has to be clear: a dance is not played over a tile.
        if (state.open) return state;
        // The curio promises four questions, so four is what it takes — and
        // no question twice, or a step would overwrite the one before it.
        const questions = action.danceQuestionIds ?? [];
        if (questions.length !== DANCE_QUESTIONS) return state;
        if (new Set(questions).size !== questions.length) return state;

        dance = { partnerTeamId: partner, questionIds: [...questions], step: 0, results: [] };
        open = {
          kind: 'dance',
          questionId: questions[0],
          partnerTeamId: partner,
          revealed: false,
          scoringOpen: false,
          awarded: false,
        };
      }

      return {
        ...state,
        teams,
        chalice,
        saturnCell,
        dance,
        open,
        holdings: { ...state.holdings, [action.curioId]: { ...holding, used: true, awards } },
      };
    }

    case 'UNUSE_CURIO': {
      // A mis-click fix, and only before the curio has actually bitten. Once
      // it has fired, the way back is to re-score the cell it fired on.
      const holding = state.holdings[action.curioId];
      if (!holding || !holding.used) return state;
      if (curiosLocked(state)) return state;

      let chalice = state.chalice;
      let saturnCell = state.saturnCell;
      let dance = state.dance;
      let open = state.open;

      // The Soul Chain is spent the instant it is used: it levels two scores
      // there and then, with nothing pending that could be called back. A
      // genuine mis-click is corrected with the manual score adjuster.
      if (action.curioId === CURIO_SOUL_CHAIN) return state;

      if (action.curioId === CURIO_POISONED_CHALICE) {
        if (state.chalice?.firedOn) return state;
        chalice = null;
      }
      if (action.curioId === CURIO_SATURN) {
        if (state.saturnCell && state.results[state.saturnCell]) return state;
        saturnCell = null;
      }
      if (action.curioId === CURIO_LAST_DANCE) {
        // Only before a single step has been scored. Once the pair has taken
        // points off a question, the way back is Undo, not calling the whole
        // music box back as though it had never been opened.
        if (state.dance && state.dance.results.length > 0) return state;
        dance = null;
        if (state.open?.kind === 'dance') open = null;
      }

      // Whatever a called-back curio moved, it gives back — exactly. No
      // curio reaches this today (the Soul Chain is the only one that moves
      // points on use, and it cannot be called back), but a curio that both
      // pays and can be cancelled must undo itself, not leave the points.
      const teams = holding.awards?.length
        ? applyAwards(state.teams, invertAwards(holding.awards))
        : state.teams;

      return {
        ...state,
        teams,
        chalice,
        saturnCell,
        dance,
        open,
        holdings: {
          ...state.holdings,
          [action.curioId]: {
            teamId: holding.teamId,
            price: holding.price,
            used: false,
            name: holding.name,
          },
        },
      };
    }

    case 'AWARD_DANCE_STEP': {
      // A dance is off the board: flat 500 each way, through no pipeline. No
      // contract, Life Orb, Chalice or Saturn touches it.
      if (state.open?.kind !== 'dance' || !state.dance) return state;
      const holderId = state.holdings[CURIO_LAST_DANCE]?.teamId;
      if (!holderId) return state;

      const dance = state.dance;
      // The step on the floor, which is the only one that can be scored. Once
      // the music has stopped the last step is still it, so a misheard "wrong"
      // can be corrected to "right" and the waltz carries on.
      const questionId = dance.questionIds[dance.step];
      if (questionId === undefined) return state;

      const key = danceKey(questionId);
      const previous = state.results[key]?.awards;
      const awards = danceStepAwards(holderId, dance.partnerTeamId, action.verdict);

      let teams = state.teams;
      if (previous?.length) teams = applyAwards(teams, invertAwards(previous));
      teams = applyAwards(teams, awards);

      // Scoring the step again replaces its verdict rather than adding one.
      const verdicts = [...dance.results];
      verdicts[dance.step] = action.verdict;

      return {
        ...state,
        teams,
        results: { ...state.results, [key]: { awards, verdicts: {} } },
        dance: { ...dance, results: verdicts },
        open: { ...state.open, scoringOpen: false, awarded: true },
      };
    }

    case 'NEXT_DANCE_STEP': {
      // Only forwards, only once the step on the floor has been scored, and
      // never past a wrong answer — that is where the music stopped.
      if (state.open?.kind !== 'dance' || !state.dance) return state;
      if (!danceStepScored(state.dance) || danceOver(state.dance)) return state;

      const dance = { ...state.dance, step: state.dance.step + 1 };
      const questionId = danceCurrentQuestionId(dance);
      if (questionId === null) return state;

      return {
        ...state,
        dance,
        open: { ...state.open, questionId, revealed: false, scoringOpen: false, awarded: false },
      };
    }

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

    case 'OPEN_GATES':
      return state.opened ? state : { ...state, opened: true };

    case 'RESET_GAME':
      // The host chooses where a reset lands: back at the gate for a new
      // audience, or straight onto a fresh board for the next heat.
      return { ...createInitialState(state.teams.length), opened: !action.toGate };

    default: {
      // Exhaustiveness check: a new action type without a case fails to compile.
      const _never: never = action;
      void _never;
      return state;
    }
  }
}

/**
 * The reducer the app actually uses: `applyAction`, with one step of history
 * kept for every action that could move a score.
 *
 * Recording lives here rather than in each case so that a new action cannot
 * quietly escape the Undo button: it is recorded unless history.ts says it is
 * navigation.
 */
export function reducer(state: GameState, action: Action): GameState {
  if (action.type === 'UNDO') {
    const previous = state.history[state.history.length - 1];
    if (!previous) return state;
    // The whole earlier state comes back, exactly as it was, minus the step
    // just taken off the stack.
    return { ...previous.state, history: state.history.slice(0, -1) };
  }

  const next = applyAction(state, action);
  // An action the engine refused changed nothing, so there is nothing to undo.
  if (next === state) return state;

  // Starting over, or loading someone else's save, makes the old history
  // meaningless — and undoing INTO a game that is no longer on screen would
  // be worse than having no button at all.
  if (action.type === 'RESET_GAME' || action.type === 'LOAD_SAVE') {
    return { ...next, history: [] };
  }

  const entry = undoEntry(state, action, next);
  if (!entry) return next;

  // A run of actions sharing a key is one step back, not many.
  const top = state.history[state.history.length - 1];
  if (entry.key !== undefined && top?.key === entry.key) return next;

  return {
    ...next,
    history: pushHistory(state.history, { ...entry, state: { ...state, history: [] } }),
  };
}
