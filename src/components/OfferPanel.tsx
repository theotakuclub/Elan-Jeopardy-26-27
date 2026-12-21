/**
 * The jester's Offer: the teams at the bottom of the board may fold.
 *
 * A folded team gets its bet back and cannot win — it loses nothing and
 * gains nothing. Only the bottom few are offered it, and the engine decides
 * which those are, so this sheet cannot offer it to anyone who is not owed it.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { Team } from '../engine';

interface OfferPanelProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  /** Team ids the Offer is open to. */
  eligible: readonly string[];
  folded: readonly string[];
  onToggle: (teamId: string) => void;
  onClose: () => void;
}

export function OfferPanel({ teams, bets, eligible, folded, onToggle, onClose }: OfferPanelProps) {
  return (
    <div className="offer">
      <p className="offer__lead">
        The jester makes his Offer to the bottom of the room. Fold, and your bet comes back: you
        cannot lose, and you cannot win.
      </p>

      <div className="offer__teams">
        {teams.map((team) => {
          const canFold = eligible.includes(team.id);
          const hasFolded = folded.includes(team.id);
          return (
            <button
              type="button"
              className="offer__team"
              key={team.id}
              data-offer-eligible={canFold ? 'true' : 'false'}
              data-folded={hasFolded ? 'true' : undefined}
              disabled={!canFold}
              aria-pressed={hasFolded}
              onClick={() => onToggle(team.id)}
            >
              <span className="offer__name">{team.name}</span>
              <span className="offer__score" data-negative={team.score < 0 ? 'true' : undefined}>
                {formatScore(team.score)}
              </span>
              <span className="offer__bet">bet {bets[team.id] ?? 0}</span>
              <span className="offer__state">
                {hasFolded ? 'folded' : canFold ? 'may fold' : 'in the round'}
              </span>
            </button>
          );
        })}
      </div>

      <footer className="offer__footer">
        <span className="offer__summary">
          {folded.length === 0
            ? 'Nobody has folded.'
            : `${folded.length} ${folded.length === 1 ? 'team has' : 'teams have'} folded.`}
        </span>
        <button type="button" className="offer__close" onClick={onClose}>
          Show the prompt
        </button>
      </footer>
    </div>
  );
}
