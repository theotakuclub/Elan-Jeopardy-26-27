/**
 * The eight team cards. Names are editable, and a score is the way in to
 * adjusting that team by hand — the escape hatch for anything the question
 * sheets do not cover.
 */
import type { Team } from '../engine';
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';

interface TeamBarProps {
  teams: Team[];
  /** Deal with the Devil contracts each team has left, by team id. */
  contractsLeft: Readonly<Record<string, number>>;
  onRename: (teamId: string, name: string) => void;
  onAdjust: (teamId: string) => void;
}

export function TeamBar({ teams, contractsLeft, onRename, onAdjust }: TeamBarProps) {
  return (
    <section className="team-bar" aria-label="Teams">
      {teams.map((team, index) => (
        <div className="team-card" key={team.id} data-contracts-left={contractsLeft[team.id] ?? 0}>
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
        </div>
      ))}
    </section>
  );
}
