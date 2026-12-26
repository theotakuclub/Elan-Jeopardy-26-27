/**
 * What a question actually pays, once the curios have had their say.
 * Pure data — no React, no DOM.
 *
 * There is ONE function here, and every payout goes through it: the reducer
 * runs it to settle a cell, and the scoring sheet runs it to preview the same
 * cell. Two code paths would eventually disagree, and the host would be told
 * one number while the board moved by another.
 *
 * The pipeline, per team, on one cell:
 *
 *   1. the host's base award
 *   2. contract — a team that signed scores double
 *   3. Life Orb boost — a positive award x1.5, but not on a signed cell
 *   4. Poisoned Chalice — the target's positive award is halved, and the
 *      chalice is spent
 *   5. Life Orb recoil — answering at all costs 200
 *   6. Saturn — the holder also takes everything the other teams lost
 *
 * Order matters and is not arbitrary: the contract doubles the host's verdict,
 * so the Orb and the Chalice both work on the already-doubled figure, and
 * Saturn feeds on what the others finally lost rather than on raw verdicts.
 */
import { signaturesFor } from './contracts';
import { curiosLocked } from './curios';
import { CURIO_LIFE_ORB, CURIO_SATURN, LIFE_ORB_BOOST, LIFE_ORB_COST } from './constants';
import type { Award, Verdict } from './scoring';
import type { GameState } from './types';

/** Which curios touched one team's award on one cell. */
export type EffectName = 'contract' | 'life-orb' | 'chalice' | 'saturn';

/**
 * Which curios were in play when a cell was settled.
 *
 * It is recorded WITH the cell, because a cell must always settle the way it
 * settled the first time. Without it, re-scoring an appetizer tile to fix a
 * verdict would pay it under whatever curios have been bought since: a tile
 * played before the auction would suddenly earn the Life Orb's 1.5x, and the
 * Poisoned Chalice would reach back and halve a gain from an hour ago.
 */
export interface SettleContext {
  /** Who held the Life Orb when this cell was settled, if anyone. */
  orbTeamId: string | null;
  /** Who the Poisoned Chalice was aimed at then, if anyone. */
  chaliceTargetId: string | null;
  /** Who Saturn was feeding on this cell, if anyone. */
  saturnTeamId: string | null;
}

export interface Settlement {
  /** What is actually paid. This is what gets stored against the cell. */
  awards: Award[];
  /** The curios this settlement ran under, to be stored with the cell. */
  context: SettleContext;
  /** Which effects applied, by team id. For the sheet to show its working. */
  effects: Record<string, EffectName[]>;
  /** Did the Poisoned Chalice fire on this cell? */
  chaliceFired: boolean;
}

/** The team holding a curio, or null if nobody bought it. */
export function holderOf(state: GameState, curioId: string): string | null {
  return state.holdings[curioId]?.teamId ?? null;
}

/** Is the Poisoned Chalice waiting to catch its target? */
export function chaliceArmed(state: GameState): boolean {
  return state.chalice !== null && state.chalice.firedOn === null;
}

/** Is Saturn bound to this cell? */
export function saturnBoundTo(state: GameState, key: string | null): boolean {
  return key !== null && state.saturnCell === key;
}

/** Is the chalice still available to catch someone on this cell? */
function chaliceFree(state: GameState, key: string | null): boolean {
  const chalice = state.chalice;
  return chalice !== null && (chalice.firedOn === null || chalice.firedOn === key);
}

/** The curios in play RIGHT NOW for this cell. Used the first time it settles. */
export function settleContext(state: GameState, key: string | null): SettleContext {
  return {
    // Dessert ends every curio, the Life Orb included: it simply stops applying.
    orbTeamId: curiosLocked(state) ? null : holderOf(state, CURIO_LIFE_ORB),
    chaliceTargetId: chaliceFree(state, key) ? (state.chalice?.targetTeamId ?? null) : null,
    saturnTeamId: saturnBoundTo(state, key) ? holderOf(state, CURIO_SATURN) : null,
  };
}

export function settleAwards(
  state: GameState,
  key: string | null,
  base: readonly Award[],
  verdicts: Readonly<Record<string, Verdict | undefined>> = {},
): Settlement {
  const amounts = new Map<string, number>();
  for (const award of base) {
    amounts.set(award.teamId, (amounts.get(award.teamId) ?? 0) + award.amount);
  }

  const effects: Record<string, EffectName[]> = {};
  const mark = (teamId: string, name: EffectName) => {
    const list = effects[teamId] ?? (effects[teamId] = []);
    if (!list.includes(name)) list.push(name);
  };

  const signed = signaturesFor(state, key);
  /**
   * A cell that has been scored before settles under the curios it settled
   * under the first time; a fresh one settles under the curios in play now.
   */
  const context =
    (key !== null ? state.results[key]?.context : undefined) ?? settleContext(state, key);

  const orbTeam = context.orbTeamId;
  /**
   * The chalice catches its target here if it was aimed when this cell was
   * settled AND it has not since been spent elsewhere. A chalice that fired
   * on THIS cell still counts as armed, because the cell is being settled
   * again from scratch: that is what lets it go back to waiting when a
   * re-score takes the target's gain away.
   */
  const armedHere = context.chaliceTargetId !== null && chaliceFree(state, key);
  const chaliceTarget = context.chaliceTargetId;
  const saturnTeam = context.saturnTeamId;
  let chaliceFired = false;

  for (const team of state.teams) {
    let amount = amounts.get(team.id) ?? 0;
    // "Answered" means the host gave a verdict, not that points changed: a
    // team that got none of seven matches still answered, and still recoils.
    const answered = Boolean(verdicts[team.id]);
    const isSigned = signed.includes(team.id);

    if (isSigned && amount !== 0) {
      amount *= 2;
      mark(team.id, 'contract');
    }

    if (orbTeam === team.id && amount > 0 && !isSigned) {
      amount = Math.round(amount * LIFE_ORB_BOOST);
      mark(team.id, 'life-orb');
    }

    if (armedHere && chaliceTarget === team.id && amount > 0) {
      amount = Math.round(amount / 2);
      chaliceFired = true;
      mark(team.id, 'chalice');
    }

    if (orbTeam === team.id && answered) {
      amount -= LIFE_ORB_COST;
      mark(team.id, 'life-orb');
    }

    amounts.set(team.id, amount);
  }

  if (saturnTeam !== null) {
    // Everything the OTHER teams lost on this cell, the holder takes. They
    // still lose it — Saturn does not spare them, it feeds on them.
    let pot = 0;
    const fed: string[] = [];
    for (const [teamId, amount] of amounts) {
      if (teamId !== saturnTeam && amount < 0) {
        pot += -amount;
        fed.push(teamId);
      }
    }
    if (pot > 0) {
      amounts.set(saturnTeam, (amounts.get(saturnTeam) ?? 0) + pot);
      mark(saturnTeam, 'saturn');
      // The teams that filled the pot are marked as well. Without this the
      // sheet can say where the points arrived but not where they came from,
      // and a team that lost 600 has no way to tell an ordinary wrong answer
      // from one that was handed to the holder.
      for (const teamId of fed) mark(teamId, 'saturn');
    }
  }

  const awards: Award[] = [];
  for (const [teamId, amount] of amounts) {
    if (amount !== 0) awards.push({ teamId, amount: Math.round(amount) });
  }
  return { awards, context, effects, chaliceFired };
}
