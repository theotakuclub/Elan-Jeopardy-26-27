/**
 * The jester's Offer: the teams at the bottom of the board may fold.
 *
 * A folded team gets its bet back and cannot win — it loses nothing and
 * gains nothing. Only the bottom few are offered it, and the engine decides
 * which those are, so this sheet cannot offer it to anyone who is not owed it.
 *
 * The teams being offered the way out are dealt first, lowest score first, as
 * the design draws them; the corner pip keeps each team's own seat number, so a team is still
 * recognisable wherever its card has landed.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { Team } from '../engine';
import { numberWord } from './words';

interface OfferPanelProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  /** Team ids the Offer is open to. */
  eligible: readonly string[];
  folded: readonly string[];
  onToggle: (teamId: string) => void;
  onClose: () => void;
}

/** "Team 4 and Team 8", "Team 4, Team 8 and Team 5", "Nobody". */
function nameList(names: string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function OfferPanel({ teams, bets, eligible, folded, onToggle, onClose }: OfferPanelProps) {
  // The offered teams come first, in the order the engine named them (lowest
  // score first, as the design deals them); everyone else keeps the board's
  // own order, so nothing jumps about as folds are toggled.
  const seats = new Map(teams.map((team, i) => [team.id, i + 1]));
  const byId = new Map(teams.map((team) => [team.id, team]));
  const offered = eligible.map((id) => byId.get(id)).filter((t): t is Team => t !== undefined);
  const rest = teams.filter((t) => !eligible.includes(t.id));
  const dealt = [...offered, ...rest];

  const foldedNames = teams.filter((t) => folded.includes(t.id)).map((t) => t.name);
  const standing = teams.length - folded.length;

  return (
    <section className="offer" aria-labelledby="offer-heading">
      <div className="offer__head">
        <span className="offer__eyebrow">Dessert · the jester&rsquo;s table</span>
        <h3 className="offer__title" id="offer-heading">
          The Jester&rsquo;s Offer
        </h3>
        <p className="offer__lead">
          The jester makes his Offer to the bottom of the room. Fold, and your bet comes back: you
          cannot lose, and you cannot win.
        </p>
      </div>

      <div className="offer__teams">
        {dealt.map((team) => {
          const canFold = eligible.includes(team.id);
          const hasFolded = folded.includes(team.id);
          const bet = bets[team.id] ?? 0;
          return (
            <div
              className="offer__team"
              key={team.id}
              data-seat={seats.get(team.id)}
              data-offer-eligible={canFold ? 'true' : 'false'}
              data-folded={hasFolded ? 'true' : undefined}
            >
              <div className="offer__line">
                <span className="offer__name">{team.name}</span>
                <span className="offer__score" data-negative={team.score < 0 ? 'true' : undefined}>
                  {formatScore(team.score)}
                </span>
              </div>

              {canFold ? (
                <>
                  <div className="offer__choice" role="group" aria-label={`${team.name}: fold or stay in`}>
                    <button
                      type="button"
                      className="offer__fold"
                      data-selected={hasFolded ? 'true' : undefined}
                      aria-pressed={hasFolded}
                      onClick={() => {
                        if (!hasFolded) onToggle(team.id);
                      }}
                    >
                      Fold · {formatScore(bet)} back
                    </button>
                    <button
                      type="button"
                      className="offer__stay"
                      data-selected={hasFolded ? undefined : 'true'}
                      aria-pressed={!hasFolded}
                      onClick={() => {
                        if (hasFolded) onToggle(team.id);
                      }}
                    >
                      Stay in
                    </button>
                  </div>
                  <span className="offer__state">
                    {hasFolded ? 'Folds: out of the pot, bet returned' : 'Stays: the bet rides'}
                  </span>
                </>
              ) : (
                <span className="offer__state">Not offered · bet stands</span>
              )}
            </div>
          );
        })}
      </div>

      <footer className="offer__footer">
        <div className="offer__note">
          <span className="offer__eyebrow">After the Offer</span>
          <span className="offer__summary">
            {foldedNames.length === 0
              ? `Nobody has folded · ${numberWord(standing)} ${standing === 1 ? 'team' : 'teams'} in the pot`
              : `${nameList(foldedNames)} ${foldedNames.length === 1 ? 'folds' : 'fold'} · ${numberWord(standing)} ${
                  standing === 1 ? 'team' : 'teams'
                } in the pot`}
          </span>
        </div>
        <button type="button" className="offer__close" onClick={onClose}>
          Deal the clue →
        </button>
      </footer>
    </section>
  );
}
