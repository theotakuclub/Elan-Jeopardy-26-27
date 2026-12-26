/**
 * Undo. Pure data — no React, no DOM.
 *
 * The rule is narrow on purpose: an action is recorded only if it could move
 * a score, change who holds what, or change what the board says has been
 * played. Opening a view, revealing an answer, stepping to the next lot or
 * turning over the next Dessert count are NAVIGATION — undoing them would
 * only make the button lie about what it does.
 *
 * Each entry keeps the whole state as it was before the action, so undoing is
 * exact however many effects stacked up. History is never persisted: a
 * refresh starts the host with a clean slate rather than a stale one.
 */
import type { DessertStage } from './dessert';
import type { Action, GameState } from './types';

/** The Dessert steps in the words the step bar prints. */
const STEP_WORDS: Record<DessertStage, string> = {
  wager: 'the bets',
  offer: 'the Offer',
  clue: 'the clue',
  jester: 'the jester\u2019s hand',
  counts: 'the counts',
  results: 'the reveal',
};

/** How many steps back the host can go. */
export const HISTORY_LIMIT = 30;

export interface HistoryEntry {
  /** Plain words for what pressing Undo will take back. */
  label: string;
  /** The state as it was BEFORE the action. Never carries a history itself. */
  state: GameState;
  /**
   * Actions sharing a key collapse into one entry — a team name typed letter
   * by letter is one rename, not twelve, so a long name cannot push the rest
   * of the history off the end.
   */
  key?: string;
}

function nameOf(state: GameState, teamId: string): string {
  return state.teams.find((t) => t.id === teamId)?.name ?? 'a team';
}

function withSign(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

/** A curio's name as it was recorded at the sale, or its id in plain words. */
function curioName(state: GameState, curioId: string): string {
  return state.holdings[curioId]?.name ?? curioId.split('-').join(' ');
}

/**
 * The curio's name with its article, never doubled. "The Last Dance" already
 * carries its "the"; the Jester's Mask does not.
 */
function withArticle(name: string): string {
  return /^the\s/i.test(name) ? name : `the ${name}`;
}

function theCurio(state: GameState, curioId: string): string {
  return withArticle(curioName(state, curioId));
}

/** Which teams the action actually moved, and by how much. */
function moved(prev: GameState, next: GameState): Array<{ teamId: string; amount: number }> {
  const before = new Map(prev.teams.map((t) => [t.id, t.score]));
  const changes: Array<{ teamId: string; amount: number }> = [];
  for (const team of next.teams) {
    const was = before.get(team.id);
    if (was !== undefined && was !== team.score) {
      changes.push({ teamId: team.id, amount: team.score - was });
    }
  }
  return changes;
}

/** "Team 3 +600 and Team 5 −600", shortened once more than two teams moved. */
function describeMoves(state: GameState, changes: ReturnType<typeof moved>): string {
  const words = changes.map((c) => `${nameOf(state, c.teamId)} ${withSign(c.amount)}`);
  if (words.length <= 2) return words.join(' and ');
  return `${words[0]}, ${words[1]} and ${words.length - 2} more`;
}

/**
 * What undoing this action would be called, or null if it is navigation and
 * so is never recorded. Takes both states because what an action DID is often
 * clearer than what it asked for: a score is described by what actually moved
 * once the contracts and curios had their say.
 */
export function undoEntry(
  prev: GameState,
  action: Action,
  next: GameState,
): { label: string; key?: string } | null {
  const changes = moved(prev, next);
  const paid = describeMoves(prev, changes);

  switch (action.type) {
    case 'AWARD_POINTS':
      return { label: changes.length ? `Scored ${paid}` : 'Cleared that question’s score' };

    case 'AWARD_DANCE_STEP': {
      // Which step it was, counted the way the host sees it: 1 of 4.
      const step = (prev.dance?.step ?? 0) + 1;
      const total = prev.dance?.questionIds.length ?? 0;
      const where = total > 0 ? `question ${step} of ${total}` : 'a question';
      return { label: changes.length ? `The Last Dance, ${where}: ${paid}` : `The Last Dance, ${where}` };
    }

    case 'TOGGLE_SIGNATURE': {
      const name = nameOf(prev, action.teamId);
      const signsNow = Object.values(next.signatures).some((s) => s.includes(action.teamId));
      const signedBefore = Object.values(prev.signatures).some((s) => s.includes(action.teamId));
      return {
        label:
          signsNow && !signedBefore
            ? `${name} signed a contract`
            : signedBefore && !signsNow
              ? `${name} took back a contract`
              : `${name} changed a signature`,
      };
    }

    case 'SELL_CURIO':
      return {
        label: `Sold ${withArticle(action.curio.name)} to ${nameOf(prev, action.teamId)} for ${action.price}`,
      };

    case 'UNSELL_CURIO':
      return { label: `Took back the sale of ${theCurio(prev, action.curioId)}` };

    case 'USE_CURIO': {
      const holder = prev.holdings[action.curioId]?.teamId;
      const on = action.targetTeamId ? ` on ${nameOf(prev, action.targetTeamId)}` : '';
      const who = holder ? nameOf(prev, holder) : 'A team';
      return { label: `${who} used ${theCurio(prev, action.curioId)}${on}` };
    }

    case 'UNUSE_CURIO':
      return { label: `Took back ${theCurio(prev, action.curioId)}` };

    // Not collapsed: the adjuster is a dialog the host opens and submits, so
    // two adjusts in a row are two decisions, not one typed in stages.
    case 'ADJUST_SCORE':
      return { label: `Adjusted ${nameOf(prev, action.teamId)} by ${withSign(action.amount)}` };

    case 'SET_TEAM_NAME':
      return {
        label: `Renamed ${nameOf(prev, action.teamId)} to ${action.name}`,
        key: `name:${action.teamId}`,
      };

    case 'MARK_USED':
    case 'CLOSE_VIEW_AND_MARK_USED':
      return { label: 'Marked that question used' };

    case 'UNMARK_USED':
      return { label: 'Put that question back on the board' };

    case 'SET_WAGERS':
      return { label: 'Entered the Dessert bets' };

    case 'TOGGLE_FOLD':
      return {
        label: next.folded.includes(action.teamId)
          ? `${nameOf(prev, action.teamId)} folded`
          : `${nameOf(prev, action.teamId)} is back in`,
      };

    case 'SET_COUNTS':
      return { label: 'Entered the Dessert counts' };

    case 'APPLY_DESSERT':
      return { label: changes.length ? `Paid out the pot: ${paid}` : 'Paid out the pot' };

    /* Dessert is the one place the host walks a SEQUENCE rather than opening
       and closing a single sheet, and the step bar only goes backwards. So
       here, and nowhere else, a move between steps is a step the host took
       and Undo has to be able to take it back — otherwise one press would
       jump past the whole reveal to the last thing that moved a score. */
    case 'CLOSE_OFFER':
      return { label: 'Closed the jester\u2019s Offer' };

    case 'SHOW_JESTER_HAND':
      return { label: 'Opened the jester\u2019s sealed list' };

    case 'SHOW_COUNTS':
      return { label: 'Went to the counts' };

    case 'SHOW_REVEAL':
      return { label: 'Turned to the reveal' };

    case 'REVEAL_NEXT':
      return { label: 'Turned over a card' };

    case 'EDIT_WAGERS':
      return { label: 'Went back to the bets' };

    case 'GO_TO_DESSERT_STEP':
      return { label: `Stepped back to ${STEP_WORDS[action.step]}` };

    case 'CLOSE_AUCTION':
      return { label: 'Closed the Midnight Auction' };

    // Navigation and nothing else: opening and closing views, revealing an
    // answer, moving through the lots. Reset and loading a save are not
    // undone either — both clear the history outright.
    default:
      return null;
  }
}

/** Push an entry, keeping the most recent HISTORY_LIMIT. */
export function pushHistory(
  history: readonly HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  const next = [...history, entry];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

/** What the Undo button should say, or null when there is nothing to undo. */
export function undoableLabel(state: GameState): string | null {
  return state.history.length > 0 ? state.history[state.history.length - 1].label : null;
}
