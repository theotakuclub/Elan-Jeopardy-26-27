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

export interface Settlement {
  /** What is actually paid. This is what gets stored against the cell. */
  awards: Award[];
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
  // Dessert ends every curio, the Life Orb included: it simply stops applying.
  const orbTeam = curiosLocked(state) ? null : holderOf(state, CURIO_LIFE_ORB);
  const chalice = state.chalice;
  /**
   * The chalice counts as armed if it has never fired, OR if it fired on THIS
   * cell — because this cell is being settled again from scratch, so its
   * previous firing is being undone along with everything else. That is what
   * lets the chalice go back to armed when a re-score takes the target's gain
   * away.
   */
  const armedHere = chalice !== null && (chalice.firedOn === null || chalice.firedOn === key);
  const saturnTeam = saturnBoundTo(state, key) ? holderOf(state, CURIO_SATURN) : null;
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

    if (armedHere && chalice !== null && chalice.targetTeamId === team.id && amount > 0) {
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
    for (const [teamId, amount] of amounts) {
      if (teamId !== saturnTeam && amount < 0) pot += -amount;
    }
    if (pot > 0) {
      amounts.set(saturnTeam, (amounts.get(saturnTeam) ?? 0) + pot);
      mark(saturnTeam, 'saturn');
    }
  }

  const awards: Award[] = [];
  for (const [teamId, amount] of amounts) {
    if (amount !== 0) awards.push({ teamId, amount: Math.round(amount) });
  }
  return { awards, effects, chaliceFired };
}
