/**
 * The signing stage: who is taking a Deal with the Devil on this question.
 *
 * The clue is NOT rendered while this is up — the teams must bet blind, on
 * nothing but the category and the value. A signature doubles whatever that
 * team then wins or loses, and is spent the moment it is made.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';
import type { Team } from '../engine';

interface SigningPanelProps {
  teams: Team[];
  /** Team ids that have signed on this question. */
  signed: readonly string[];
  /** Contracts each team has left, by team id. */
  left: Readonly<Record<string, number>>;
  value: number;
  onToggle: (teamId: string) => void;
  onShowClue: () => void;
}

export function SigningPanel({ teams, signed, left, value, onToggle, onShowClue }: SigningPanelProps) {
  return (
    <div className="signing">
      <p className="signing__lead">
        Deal with the Devil — sign before the question is shown. A contract doubles what you win
        <em> or lose</em> on it, and is spent either way.
      </p>

      <div className="signing__teams">
        {teams.map((team) => {
          const isSigned = signed.includes(team.id);
          const remaining = left[team.id] ?? 0;
          // Out of contracts, and not already signed here: nothing left to sign with.
          const blocked = !isSigned && remaining === 0;
          return (
            <button
              type="button"
              className="signing__team"
              key={team.id}
              data-signed={isSigned ? 'true' : undefined}
              data-contracts-left={remaining}
              disabled={blocked}
              aria-pressed={isSigned}
              onClick={() => onToggle(team.id)}
            >
              <span className="signing__name">{team.name}</span>
              <span className="signing__score" data-negative={team.score < 0 ? 'true' : undefined}>
                {formatScore(team.score)}
              </span>
              <span className="signing__state">
                {isSigned ? `signed · ±${value * 2}` : blocked ? 'no contracts left' : `${remaining} of ${CONTRACTS_PER_TEAM} left`}
              </span>
            </button>
          );
        })}
      </div>

      <footer className="signing__footer">
        <span className="signing__summary">
          {signed.length === 0
            ? 'Nobody has signed.'
            : `${signed.length} ${signed.length === 1 ? 'team has' : 'teams have'} signed.`}
        </span>
        <button type="button" className="signing__show" onClick={onShowClue}>
          Show question
        </button>
      </footer>
    </div>
  );
}
