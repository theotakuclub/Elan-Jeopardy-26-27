/**
 * Dessert's reveal: the counts come out lowest first, so the room climbs
 * towards the winner, and the settlement follows.
 *
 * Everything shown here has ALREADY been applied — the host settled the pot —
 * so this is theatre over a settled result, not a step that can change it.
 *
 * A card that has not been turned shows NOTHING but its place in the queue.
 * `revealOrder()` sorts by count, so printing the name on a face-down card
 * would hand the room the whole ranking before the first card turned.
 * (`Dessert-Reveal.jpg` draws the names; docs/THEMING.md does not, and the
 * reveal is the reason the step exists.)
 *
 * The payout — crowns, pedestal, final standings — is the same step seen
 * from the other side, once the house has paid. Which of the two is showing
 * IS game state: the pot is paid by `APPLY_DESSERT` at the end of the
 * reveal, so `awards` being there is what turns the page, Undo turns it
 * back, and a reload lands wherever the host actually is.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { Award, Team } from '../engine';
import { DessertWinner } from './DessertWinner';

interface DessertResultsProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  counts: Readonly<Record<string, number>>;
  folded: readonly string[];
  /** Team ids, lowest count first. */
  order: readonly string[];
  /** Every team on the top count: who took the pot. */
  winners: readonly string[];
  /** Every team on the highest final score: who wins the Gala. */
  galaWinners: readonly string[];
  /** How many of the order have been shown. */
  revealed: number;
  /** What the settlement paid, once applied. */
  awards: readonly Award[] | null;
  /** Every standing team's bet added up: what is on the table. */
  pot: number;
  onRevealNext: () => void;
  /** The house pays out, once every card is face up. */
  onPayout: () => void;
  /** Back to the cards: one Undo, which takes the payout back. */
  onBackToReveal: () => void;
  /** The Gala is over: mark Dessert played and drop the curtain. */
  onEndGala: () => void;
}

export function DessertResults({
  teams,
  bets,
  counts,
  folded,
  order,
  winners,
  galaWinners,
  revealed,
  awards,
  pot,
  onRevealNext,
  onPayout,
  onBackToReveal,
  onEndGala,
}: DessertResultsProps) {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const seats = new Map(teams.map((team, i) => [team.id, i + 1]));
  const allOut = revealed >= order.length && order.length > 0;

  // The highest count among the cards already face up, and who holds it.
  const shown = order.slice(0, revealed);
  const leaderId = shown.reduce<string | null>(
    (best, id) => (best === null || (counts[id] ?? 0) > (counts[best] ?? 0) ? id : best),
    null,
  );

  if (awards !== null) {
    return (
      <DessertWinner
        teams={teams}
        bets={bets}
        counts={counts}
        folded={folded}
        potWinners={winners}
        galaWinners={galaWinners}
        awards={awards}
        onBack={onBackToReveal}
        onEndGala={onEndGala}
      />
    );
  }

  return (
    <section
      className="dessert-results"
      data-revealed={allOut ? 'all' : String(revealed)}
      aria-labelledby="reveal-heading"
    >
      <div className="dessert-results__head">
        <span className="dessert-results__eyebrow">Dessert · the jester&rsquo;s table</span>
        <h3 className="dessert-results__title" id="reveal-heading">
          The reveal
        </h3>
        <p className="dessert-results__lead">
          Cards turn from the fewest anime to the most. The last card standing takes the pot.
        </p>
      </div>

      <p className="dessert-results__pot">
        <span className="dessert-results__pot-chips" aria-hidden="true" />
        <span className="dessert-results__pot-label">In the pot</span>
        <span className="dessert-results__pot-amount">{formatScore(pot)}</span>
      </p>

      <ol className="dessert-results__list" data-count={order.length}>
        {order.map((teamId, index) => {
          const team = byId.get(teamId);
          const faceUp = index < revealed;
          const isWinner = winners.includes(teamId);
          const queue = index === revealed ? 'next' : index === order.length - 1 ? 'last' : undefined;
          return (
            <li
              className="dessert-results__row"
              key={teamId}
              data-seat={seats.get(teamId)}
              data-revealed={faceUp ? 'true' : 'false'}
              data-queue={faceUp ? undefined : queue}
              data-winner={faceUp && isWinner ? 'true' : undefined}
              data-leader={faceUp && teamId === leaderId ? 'true' : undefined}
            >
              <span className="dessert-results__turn">
                <span className="dessert-results__face" data-face="back" aria-hidden={faceUp}>
                  <span className="dessert-results__queue">
                    {queue === 'next' ? 'Next' : queue === 'last' ? 'Last' : ''}
                  </span>
                </span>
                {/* The seat is on the FACE as well as the row: the corner pips are
                    drawn from it, and they have to be children of the face so
                    they turn with the card instead of floating over it. */}
                <span
                  className="dessert-results__face"
                  data-face="front"
                  data-seat={seats.get(teamId)}
                  aria-hidden={!faceUp}
                >
                  <span className="dessert-results__name">{faceUp ? team?.name : '—'}</span>
                  {/* How many digits the figure has, so the theme can keep
                      "anime" inside the card: at 76px a three-digit count
                      pushes the unit off the right edge. Capped at 4 so the
                      theme needs only four rules. */}
                  <span
                    className="dessert-results__count"
                    data-digits={faceUp ? Math.min(String(counts[teamId] ?? 0).length, 4) : 1}
                  >
                    <span className="dessert-results__count-value">
                      {faceUp ? counts[teamId] : '?'}
                    </span>
                    <span className="dessert-results__count-unit">anime</span>
                  </span>
                  <span className="dessert-results__bet">Bet {formatScore(bets[teamId] ?? 0)}</span>
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      <footer className="dessert-results__footer">
        <div className="dessert-results__note">
          <span className="dessert-results__eyebrow">Lowest first</span>
          {allOut ? (
            <span className="dessert-results__verdict">
              {winners.length === 0
                ? 'Nobody was left standing.'
                : winners.length === 1
                  ? `Every count is out · ${byId.get(winners[0])?.name ?? 'one team'} takes it`
                  : `Every count is out · ${winners
                      .map((id) => byId.get(id)?.name ?? id)
                      .join(' and ')} share it`}
            </span>
          ) : (
            <span className="dessert-results__summary">
              {revealed} of {order.length} revealed
              {leaderId
                ? ` · ${byId.get(leaderId)?.name ?? 'one team'} leads with ${counts[leaderId]} so far`
                : ' · nothing turned yet'}
            </span>
          )}
        </div>

        {allOut ? (
          <button type="button" className="dessert-results__payout" onClick={onPayout}>
            The house pays out →
          </button>
        ) : (
          <button type="button" className="dessert-results__next" onClick={onRevealNext}>
            <span className="dessert-results__pip-mark" aria-hidden="true">
              ♦
            </span>{' '}
            Reveal next
          </button>
        )}
      </footer>
    </section>
  );
}
