/**
 * The eight team cards. Names are editable, and a score is the way in to
 * adjusting that team by hand — the escape hatch for anything the question
 * sheets do not cover.
 *
 * A name reads as plain text until it is clicked: typing over a team's name
 * by accident, mid-game, would be worse than one extra click.
 */
import { useEffect, useRef, useState } from 'react';
import type { Team } from '../engine';
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';
import { mediaUrl } from './paths';

/** The curio a team holds, ready to display. */
export interface HeldCurio {
  id: string;
  name: string;
  /** The curio's picture, if the data names one. */
  image?: string;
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
      {teams.map((team, index) => (
        <TeamCard
          key={team.id}
          team={team}
          index={index}
          left={contractsLeft[team.id] ?? 0}
          curio={curios[team.id]}
          chaliced={chaliceTarget === team.id}
          dancing={dancePartner === team.id}
          onRename={onRename}
          onAdjust={onAdjust}
          onUseCurio={onUseCurio}
          onUnuseCurio={onUnuseCurio}
        />
      ))}
    </section>
  );
}

interface TeamCardProps {
  team: Team;
  index: number;
  left: number;
  curio: HeldCurio | undefined;
  chaliced: boolean;
  dancing: boolean;
  onRename: (teamId: string, name: string) => void;
  onAdjust: (teamId: string) => void;
  onUseCurio: (curioId: string) => void;
  onUnuseCurio: (curioId: string) => void;
}

function TeamCard({
  team,
  index,
  left,
  curio,
  chaliced,
  dancing,
  onRename,
  onAdjust,
  onUseCurio,
  onUnuseCurio,
}: TeamCardProps) {
  // While a name is being typed it lives here, so Esc can put the old one
  // back without the rest of the game ever having seen the new one.
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const editing = draft !== null;

  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const commit = () => {
    if (draft === null) return;
    const name = draft.trim();
    if (name && name !== team.name) onRename(team.id, name);
    setDraft(null);
  };

  const spent = CONTRACTS_PER_TEAM - left;

  return (
    <div
      className="team-card"
      data-contracts-left={left}
      data-curio={curio?.id}
      data-curio-used={curio ? String(curio.used) : undefined}
      data-curio-lost={curio?.lost ? 'true' : undefined}
      data-chalice-target={chaliced ? 'true' : undefined}
      data-dance-partner={dancing ? 'true' : undefined}
      data-editing={editing ? 'true' : undefined}
    >
      <div className="team-card__top">
        {draft === null ? (
          <button
            type="button"
            className="team-card__name"
            title={`Rename ${team.name}`}
            aria-label={`Team ${index + 1} name: ${team.name}. Press to rename.`}
            onClick={() => setDraft(team.name)}
          >
            {team.name}
          </button>
        ) : (
          <>
            <input
              ref={input}
              type="text"
              className="team-card__name-input"
              id={`${team.id}-name`}
              value={draft}
              maxLength={24}
              aria-label={`Team ${index + 1} name`}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit();
                } else if (e.key === 'Escape') {
                  // Stop the app shell from reading this as "close the screen".
                  e.preventDefault();
                  e.stopPropagation();
                  setDraft(null);
                }
              }}
            />
            <span className="team-card__name-hint" role="tooltip">
              Enter to save · Esc to cancel
            </span>
          </>
        )}
        <span
          className="team-card__contracts"
          role="img"
          aria-label={`${left} of ${CONTRACTS_PER_TEAM} contracts left, ${spent} burned`}
          title={`${left} of ${CONTRACTS_PER_TEAM} contracts left`}
        >
          {Array.from({ length: CONTRACTS_PER_TEAM }, (_, i) => (
            <span key={i} className="team-card__contract" data-spent={i >= left ? 'true' : undefined} />
          ))}
        </span>
      </div>

      <div className="team-card__row">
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

        {curio ? (
          <span className="team-card__curio">
            <button
              type="button"
              className="team-card__curio-use"
              disabled={!curio.usable || curio.lost || curio.used || !curio.canUse}
              title={
                curio.lost
                  ? `${curio.name} — lost at Dessert`
                  : !curio.used && curio.canUse
                    ? `Use the ${curio.name}`
                    : `${curio.name} — ${curio.note}`
              }
              aria-label={`Curio: ${curio.name}. ${curio.note}`}
              onClick={() => onUseCurio(curio.id)}
            >
              {curio.image ? (
                <img className="team-card__curio-image" src={mediaUrl(curio.image)} alt="" />
              ) : (
                <span className="team-card__curio-name">{curio.name}</span>
              )}
            </button>
            {curio.canUnuse && curio.used ? (
              <button
                type="button"
                className="team-card__curio-unuse"
                title={`Call the ${curio.name} back`}
                aria-label={`Call the ${curio.name} back`}
                onClick={() => onUnuseCurio(curio.id)}
              >
                ↺
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
    </div>
  );
}
