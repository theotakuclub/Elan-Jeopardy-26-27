/** The eight team cards. Names are editable; scores are never changed here. */
import type { Team } from '../engine';
import { formatScore } from '../engine';

interface TeamBarProps {
  teams: Team[];
  onRename: (teamId: string, name: string) => void;
}

export function TeamBar({ teams, onRename }: TeamBarProps) {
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
          <span className="team-card__score" data-negative={team.score < 0 ? 'true' : undefined}>
            {formatScore(team.score)}
          </span>
        </div>
      ))}
    </section>
  );
}
