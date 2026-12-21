/**
 * The eight team cards. Names are editable, and a score is the way in to
 * adjusting that team by hand — the escape hatch for anything the question
 * sheets do not cover.
 */
import type { Team } from '../engine';
import { formatScore } from '../engine';

interface TeamBarProps {
  teams: Team[];
  onRename: (teamId: string, name: string) => void;
  onAdjust: (teamId: string) => void;
}

export function TeamBar({ teams, onRename, onAdjust }: TeamBarProps) {
  return (
    <section className="team-bar" aria-label="Teams">
      {teams.map((team, index) => (
        <div className="team-card" key={team.id}>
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
        </div>
      ))}
    </section>
  );
}
