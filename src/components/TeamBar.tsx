/**
 * The eight team cards. Names are editable, and a score is the way in to
 * adjusting that team by hand — the escape hatch for anything the question
 * sheets do not cover.
 */
import type { Team } from '../engine';
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';

/** The curio a team holds, ready to display. */
export interface HeldCurio {
  id: string;
  name: string;
  used: boolean;
  /** Does this curio have a Use button at all? The Life Orb never does. */
  usable: boolean;
  /** May it be used right now? Saturn only binds during a signing stage. */
  canUse: boolean;
  /**
   * Can this kind of curio EVER be called back? The Soul Chain cannot: it
   * levels two scores and is spent, so there is no Undo button at all —
   * different from one that is merely too late to undo.
   */
  reversible: boolean;
  /** May a mis-aimed curio still be called back right now? */
  canUnuse: boolean;
  /** Dessert came and it was never used: it is gone. */
  lost: boolean;
  /** Why the Use button is off, for the tooltip. */
  note: string;
}

interface TeamBarProps {
  teams: Team[];
  /** Deal with the Devil contracts each team has left, by team id. */
  contractsLeft: Readonly<Record<string, number>>;
  /** The curio each team bought at the auction, by team id. */
  curios: Readonly<Record<string, HeldCurio | undefined>>;
  onRename: (teamId: string, name: string) => void;
  /** The team the Poisoned Chalice is aimed at, if any. */
  chaliceTarget: string | null;
  /** The team dragged onto the floor by the Last Dance, if any. */
  dancePartner: string | null;
  onAdjust: (teamId: string) => void;
  onUseCurio: (curioId: string) => void;
  onUnuseCurio: (curioId: string) => void;
}

export function TeamBar({
  teams,
  contractsLeft,
  curios,
  chaliceTarget,
  dancePartner,
  onRename,
  onAdjust,
  onUseCurio,
  onUnuseCurio,
}: TeamBarProps) {
  return (
    <section className="team-bar" aria-label="Teams">
      {teams.map((team, index) => {
        const curio = curios[team.id];
        return (
        <div
          className="team-card"
          key={team.id}
          data-contracts-left={contractsLeft[team.id] ?? 0}
          data-curio={curio?.id}
          data-curio-used={curio ? String(curio.used) : undefined}
          data-curio-lost={curio?.lost ? 'true' : undefined}
          data-chalice-target={chaliceTarget === team.id ? 'true' : undefined}
          data-dance-partner={dancePartner === team.id ? 'true' : undefined}
        >
          <input
            className="team-card__name"
            id={`${team.id}-name`}
            value={team.name}
            aria-label={`Team ${index + 1} name`}
            onChange={(e) => onRename(team.id, e.target.value)}
          />
          <button
            type="button"
            className="team-card__score"
            data-negative={team.score < 0 ? 'true' : undefined}
            title={`Adjust ${team.name}'s score`}
            aria-label={`${team.name} has ${formatScore(team.score)} points. Adjust.`}
            onClick={() => onAdjust(team.id)}
          >
            {formatScore(team.score)}
          </button>
          <span className="team-card__contracts">
            {contractsLeft[team.id] ?? 0} of {CONTRACTS_PER_TEAM} contracts
          </span>
          {curio ? (
            <span className="team-card__curio">
              <span className="team-card__curio-name">{curio.name}</span>
              {curio.lost ? <span className="team-card__curio-lost">Lost at Dessert</span> : null}
              {!curio.lost && curio.usable && !curio.used ? (
                <button
                  type="button"
                  className="team-card__curio-use"
                  disabled={!curio.canUse}
                  title={curio.canUse ? `Use the ${curio.name}` : curio.note}
                  onClick={() => onUseCurio(curio.id)}
                >
                  Use
                </button>
              ) : null}
              {!curio.lost && curio.usable && curio.used && curio.reversible ? (
                <button
                  type="button"
                  className="team-card__curio-unuse"
                  disabled={!curio.canUnuse}
                  title={curio.canUnuse ? `Call the ${curio.name} back` : curio.note}
                  onClick={() => onUnuseCurio(curio.id)}
                >
                  Undo use
                </button>
              ) : null}
              <span className="team-card__curio-note">{curio.note}</span>
            </span>
          ) : null}
        </div>
        );
      })}
    </section>
  );
}
